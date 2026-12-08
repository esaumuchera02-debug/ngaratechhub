import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createHash, randomBytes } from "node:crypto";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { BUSINESS } from "@/lib/business";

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
});
const TRACKING_ORIGIN = "https://www.ngaratech.co.ke";
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export const submitPrintOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => printOrderInput.parse(input))
  .handler(async ({ data }) => {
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
      if (data.attachments.some((file) => {
        const storedFile = storedByName.get(file.path.split("/").pop()!);
        const metadata = storedFile?.metadata as { size?: number } | undefined;
        return !storedFile || (typeof metadata?.size === "number" && metadata.size !== file.size);
      })) {
        throw new Error("An uploaded file could not be verified. Please upload it again.");
      }
    }

    const rateKey = hash(data.phone.replace(/\D/g, "").slice(-12));
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("consume_public_rate_limit", {
      p_scope: "print-order-submit", p_key_hash: rateKey, p_limit: 5, p_window_seconds: 3600,
    });
    if (rateError || !allowed) throw new Error("Too many print requests from this phone number. Please try again later.");

    const trackingToken = randomBytes(32).toString("base64url");
    const reference = `NTH-${randomBytes(8).toString("hex").toUpperCase()}`;
    const attachments = data.attachments.map(({ path, name, size, type }) => ({ path, name, size, type }));
    const { data: order, error } = await supabaseAdmin.from("enquiries").insert({
      kind: "print_order",
      name: data.name,
      phone: data.phone,
      email: data.email,
      service: data.service,
      message: data.details,
      status: "new",
      attachments,
      print_reference: reference,
      tracking_token_hash: hash(trackingToken),
      print_status: "received",
      deposit_kes: 0,
      print_updated_at: new Date().toISOString(),
    }).select("id").single();
    if (error || !order) {
      console.error("[PRINT ORDER] Save failed", { code: error?.code ?? null, message: error?.message ?? null });
      throw new Error("We couldn't submit your print order. Please try again.");
    }

    const trackingUrl = `${TRACKING_ORIGIN}/print/track/${trackingToken}`;
    const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"] || BUSINESS.email;
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      if (adminEmail) await sendTemplateEmail("admin_print_order", adminEmail, {
        templateData: { name: data.name, phone: data.phone, email: data.email, service: data.service, reference, details: data.details, attachmentCount: attachments.length },
        idempotencyKey: `admin-print-order:${order.id}`,
      });
      await sendTemplateEmail("print_order_received", data.email, {
        templateData: { name: data.name, reference, service: data.service, trackingUrl },
        idempotencyKey: `print-order-received:${order.id}`,
      });
    } catch (emailError) {
      console.error("[PRINT ORDER] Notification email failed", { orderId: order.id, message: emailError instanceof Error ? emailError.message : "Unknown error" });
    }
    return { success: true, reference, trackingUrl };
  });

export const getPrintOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ token: z.string().min(32).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const tokenHash = hash(data.token);
    const { data: order, error } = await supabaseAdmin.from("enquiries")
      .select("print_reference,service,print_status,quote_kes,deposit_kes,created_at,print_updated_at")
      .eq("kind", "print_order").eq("tracking_token_hash", tokenHash).maybeSingle();
    if (error || !order) return null;
    return order;
  });

const printStatusSchema = z.enum([
  "received","reviewing","quoted","awaiting_deposit","approved",
  "in_production","ready_for_collection","completed","cancelled",
]);
export const updatePrintOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    id: z.string().uuid(),
    status: printStatusSchema,
    quoteKes: z.number().int().nonnegative().max(100000000).nullable(),
    depositKes: z.number().int().nonnegative().max(100000000),
  }).refine((v) => v.quoteKes === null || v.depositKes <= v.quoteKes, {
    message: "Deposit cannot exceed the quoted total.", path: ["depositKes"],
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("You don't have permission to update print orders.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("enquiries")
      .update({
        print_status: data.status,
        quote_kes: data.quoteKes,
        deposit_kes: data.depositKes,
        print_updated_at: new Date().toISOString(),
      })
      .eq("id", data.id).eq("kind", "print_order")
      .select("id,name,phone,email,service,print_reference,print_status,quote_kes,deposit_kes")
      .single();
    if (error || !order) throw new Error("We couldn't update this print order. Please refresh and try again.");
    if (order.email) {
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("print_order_status", order.email, {
          templateData: {
            name: order.name, reference: order.print_reference, service: order.service,
            status: data.status, quoteKes: data.quoteKes, depositKes: data.depositKes,
            balanceKes: data.quoteKes === null ? null : data.quoteKes - data.depositKes,
          },
          idempotencyKey: `print-order-status:${order.id}:${data.status}:${data.quoteKes ?? "pending"}:${data.depositKes}`,
        });
      } catch (emailError) {
        console.error("[PRINT ORDER] Status email failed", { orderId: order.id, message: emailError instanceof Error ? emailError.message : "Unknown error" });
      }
    }
    return { success: true, order };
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
