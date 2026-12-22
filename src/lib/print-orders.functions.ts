import { createServerFn } from "@tanstack/react-start";
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { BUSINESS } from "@/lib/business";
import { createPrintTrackingUrl, createOrderTrackingToken } from "@/lib/order-tracking";

const attachmentSchema = z.object({
  path: z.string().min(1).max(500),
  name: z.string().trim().min(1).max(180),
  size: z.number().int().positive().max(50 * 1024 * 1024),
  type: z.string().max(120),
});
const printOrderInput = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20).regex(/^[+\d\s()-]+$/),
  email: z.string().trim().email().max(255),
  service: z.string().trim().min(1).max(100),
  details: z.string().trim().min(1).max(3000),
  attachments: z.array(attachmentSchema).max(5).default([]),
  uploadFolder: z.string().uuid(),
  uploadToken: z.string().min(40).max(200),
  ageGuardianConfirmed: z.literal(true),
});

const TRACKING_ORIGIN = "https://www.ngaratech.co.ke";
const uploadSessionSecret = () => process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";

function signPrintUploadToken(folder: string, expiresAt: number) {
  const secret = uploadSessionSecret();
  if (!secret) throw new Error("Secure print uploads are not configured.");
  const payload = Buffer.from(JSON.stringify({ folder, exp: expiresAt })).toString("base64url");
  const signature = createHmac("sha256", secret).update("print-upload:").update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyPrintUploadToken(token: string, folder: string) {
  const secret = uploadSessionSecret();
  const [payload, signature] = token.split(".");
  if (!secret || !payload || !signature) return false;
  const expected = createHmac("sha256", secret).update("print-upload:").update(payload).digest();
  const supplied = Buffer.from(signature, "base64url");
  if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { folder?: unknown; exp?: unknown };
    return claims.folder === folder && typeof claims.exp === "number" &&
      Number.isSafeInteger(claims.exp) && claims.exp > Date.now() &&
      claims.exp <= Date.now() + 8 * 24 * 60 * 60 * 1000;
  } catch { return false; }
}

export const createPrintUploadSession = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({}).parse(input))
  .handler(async () => {
    const folder = randomUUID();
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    return { uploadFolder: folder, uploadToken: signPrintUploadToken(folder, expiresAt), expiresAt };
  });


export const submitPrintOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => printOrderInput.parse(input))
  .handler(async ({ data }) => {
    if (!verifyPrintUploadToken(data.uploadToken, data.uploadFolder)) {
      throw new Error("This upload session is invalid or expired. Please upload your artwork again.");
    }
    const hash = (value: string) => createHash("sha256").update(value).digest("hex");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const folder = `incoming/${data.uploadFolder}`;
    const seen = new Set<string>();
    for (const file of data.attachments) {
      if (!file.path.startsWith(folder + "/") || file.path.split("/").length !== 3 || seen.has(file.path)) {
        throw new Error("One or more uploaded files are invalid. Please upload them again.");
      }
      seen.add(file.path);
    }

    // Confirm every declared upload exists in the private bucket before saving its reference.
    if (data.attachments.length) {
      const { data: stored, error: storageError } = await supabaseAdmin.storage
        .from("print-order-files").list(folder, { limit: 20 });
      if (storageError) throw new Error("We couldn't verify your uploaded files. Please try again.");
      const storedByName = new Map((stored ?? []).map((item) => [item.name, item]));
      // Only fresh uploads count, so an old or someone else's file can't be claimed or probed.
      const freshAfter = Date.now() - 2 * 60 * 60 * 1000;
      if (data.attachments.some((file) => {
        const storedFile = storedByName.get(file.path.split("/").pop()!);
        const metadata = storedFile?.metadata as { size?: number } | undefined;
        const createdAt = storedFile?.created_at ? Date.parse(storedFile.created_at) : NaN;
        return !storedFile || !(createdAt >= freshAfter) || metadata?.size !== file.size;
      })) {
        throw new Error("An uploaded file could not be verified. Please upload it again.");
      }
      // A folder belongs to the first print order that used it.
      const claimChecks = await Promise.all(data.attachments.map((file) => supabaseAdmin.from("enquiries")
        .select("id").eq("kind", "print_order").contains("attachments" as never, JSON.stringify([{ path: file.path }]) as never).limit(1)));
      if (claimChecks.some((r) => r.error || (r.data ?? []).length)) {
        throw new Error("An uploaded file could not be verified. Please upload it again.");
      }
    }

    const rateKey = hash(data.phone.replace(/\D/g, "").slice(-12));
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("consume_public_rate_limit", {
      p_scope: "print-order-submit", p_key_hash: rateKey, p_limit: 5, p_window_seconds: 3600,
    });
    if (rateError || !allowed) throw new Error("Too many print requests from this phone number. Please try again later.");

    const orderId = randomUUID();
    const trackingToken = createOrderTrackingToken(orderId, "print");
    const reference = `NTH-${randomBytes(8).toString("hex").toUpperCase()}`;
    const attachments = data.attachments.map(({ path, name, size, type }) => ({ path, name, size, type }));
    const { data: order, error } = await (supabaseAdmin as any).from("enquiries").insert({
      id: orderId,
      kind: "print_order",
      age_guardian_confirmed_at: new Date().toISOString(),
      name: data.name,
      phone: data.phone,
      email: data.email,
      service: data.service,
      message: data.details,
      status: "new",
      // Generated types predate this optional JSON field; runtime validation is above.
      attachments: attachments as never,
      print_reference: reference,
      tracking_token_hash: hash(trackingToken),
      print_status: "received",
      // The current schema uses null to distinguish no deposit from a recorded zero.
      deposit_kes: 0,
      print_updated_at: new Date().toISOString(),
    }).select("id").single();
    if (error || !order) {
      console.error("[PRINT ORDER] Save failed", { code: error?.code ?? null, message: error?.message ?? null });
      throw new Error("We couldn't submit your print order. Please try again.");
    }

    const trackingUrl = createPrintTrackingUrl(order.id);
    const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"] || BUSINESS.email;
    if (adminEmail) {
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("admin_print_order", adminEmail, {
          templateData: { name: data.name, phone: data.phone, email: data.email, service: data.service, reference, details: data.details, attachmentCount: attachments.length },
          idempotencyKey: `admin-print-order:${order.id}`,
        });
      } catch (emailError) {
        console.error("[PRINT ORDER] Admin notification failed", { orderId: order.id, message: emailError instanceof Error ? emailError.message : "Unknown error" });
      }
    }
    // The customer's email is unverified. Do not use this public endpoint as an email relay.
    // The private tracking link is returned to the customer in the successful submission response.
    return { success: true, reference, trackingUrl };
  });

export const getPrintOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ token: z.string().min(32).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const { createHash } = await import("node:crypto");
    const tokenHash = createHash("sha256").update(data.token).digest("hex");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("enquiries")
      .select("print_reference,service,print_status,quote_kes,deposit_kes,created_at,print_updated_at")
      .eq("kind", "print_order").eq("tracking_token_hash", tokenHash).maybeSingle();
    if (error || !order) return null;
    return order;
  });

const printStatusSchema = z.enum([
  "received","reviewing","quoted","awaiting_deposit","approved",
  "in_production","tape_binding","ready_for_collection","completed","cancelled",
]);
export const updatePrintOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    id: z.string().uuid(),
    status: printStatusSchema,
    quoteKes: z.number().int().nonnegative().max(100000000).nullable(),
    depositKes: z.number().int().nonnegative().max(100000000),
    email: z.string().trim().email().max(255).nullable(),
  }).refine((v) => v.quoteKes === null ? v.depositKes === 0 : v.depositKes <= v.quoteKes, {
    message: "Enter a quotation before recording a deposit, and do not exceed the quoted total.", path: ["depositKes"],
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("You don't have permission to update print orders.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: previousOrder, error: previousError } = await supabaseAdmin.from("enquiries")
      .select("print_status,ready_for_collection_at,email,tracking_token_hash").eq("id", data.id).eq("kind", "print_order").maybeSingle();
    if (previousError || !previousOrder) throw new Error("We couldn't find this print order. Please refresh and try again.");
    if ((data.email?.trim().toLowerCase() ?? null) !== (previousOrder.email?.trim().toLowerCase() ?? null)) {
      throw new Error("A print order's customer email cannot be changed during a status or quotation update. Contact the customer and use the verified reassignment process.");
    }
    // Admins can't price or approve their own print jobs.
    const { data: adminUser } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const adminEmail = adminUser?.user?.email?.trim().toLowerCase();
    const jobEmails = [previousOrder.email, data.email].map((e) => e?.trim().toLowerCase()).filter(Boolean);
    if (!adminEmail || jobEmails.includes(adminEmail)) {
      throw new Error("You can't update a print order placed with your own email. Ask another admin.");
    }
    const { data: order, error } = await supabaseAdmin.from("enquiries")
      .update({
        print_status: data.status,
        ...(data.status === "ready_for_collection" && previousOrder.print_status !== "ready_for_collection" ? { ready_for_collection_at: new Date().toISOString(), collection_reminder_sent_at: null, collection_reminder_48h_sent_at: null } : {}),
        quote_kes: data.quoteKes,
        deposit_kes: data.depositKes,
        email: data.email,
        print_updated_at: new Date().toISOString(),
      } as never)
      .eq("id", data.id).eq("kind", "print_order")
      .select("id,name,phone,email,service,print_reference,print_status,quote_kes,deposit_kes,tracking_token_hash")
      .single();
    if (error || !order) throw new Error("We couldn't update this print order. Please refresh and try again.");
    let customerEmailSent = false;
    if (data.status === "ready_for_collection" && previousOrder.print_status !== "ready_for_collection" && order.email) {
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const result = await sendTemplateEmail("print_order_ready", order.email, {
          templateData: {
            name: order.name,
            reference: order.print_reference,
            service: order.service,
            quoteKes: order.quote_kes,
            depositKes: order.deposit_kes,
            balanceKes: order.quote_kes == null ? null : Math.max(0, Number(order.quote_kes) - Number(order.deposit_kes ?? 0)),
            trackingUrl: order.tracking_token_hash === createHash("sha256").update(createOrderTrackingToken(order.id, "print")).digest("hex") ? createPrintTrackingUrl(order.id) : null,
          },
          idempotencyKey: `print-order-ready:${order.id}`,
        });
        customerEmailSent = result.sent;
      } catch (emailError) {
        console.error("[PRINT ORDER] Ready notification failed", { orderId: order.id, message: emailError instanceof Error ? emailError.message : "Unknown error" });
      }
    }
    return { success: true, order, customerEmailSent };
  });

export const getAdminPrintOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("You don't have permission to view print orders.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("enquiries").select("*")
      .eq("kind", "print_order").order("created_at", { ascending: false }).limit(300);
    if (error) throw new Error("We couldn't load print orders. Please refresh and try again.");
    return data ?? [];
  });


export const sendPrintCollectionReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !isAdmin) throw new Error("You don't have permission to send collection reminders.");
    const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
      import("@/integrations/supabase/client.server"), import("@/lib/email-templates/send-email"),
    ]);
    const { data: order, error } = await supabaseAdmin.from("enquiries")
      .select("id,name,email,phone,service,print_reference,print_status,tracking_token_hash,ready_for_collection_at,collection_reminder_sent_at")
      .eq("id", data.id).eq("kind", "print_order").maybeSingle();
    if (error || !order) throw new Error("Print order not found.");
    if (order.print_status !== "ready_for_collection") throw new Error("This print job is not awaiting collection.");
    if (!order.email) throw new Error("This customer has no email address. Use WhatsApp instead.");
    if (order.collection_reminder_sent_at) throw new Error("A collection reminder has already been sent for this ready status.");
    const sent = await sendTemplateEmail("collection_reminder", order.email, {
      templateData: { name: order.name, reference: order.print_reference || order.id.slice(0, 8).toUpperCase(), kind: "print job", service: order.service, trackingUrl: order.tracking_token_hash === createHash("sha256").update(createOrderTrackingToken(order.id, "print")).digest("hex") ? createPrintTrackingUrl(order.id) : null },
      idempotencyKey: `collection-reminder:print:${order.id}:${order.ready_for_collection_at || "legacy"}`,
    });
    if (sent.sent) {
      const { error: saveError } = await supabaseAdmin.from("enquiries")
        .update({ collection_reminder_sent_at: new Date().toISOString() }).eq("id", order.id).eq("print_status", "ready_for_collection").is("collection_reminder_sent_at", null);
      if (saveError) throw new Error("Email sent, but the reminder record could not be saved. Please contact support before retrying.");
    }
    return { sent: sent.sent };
  });
