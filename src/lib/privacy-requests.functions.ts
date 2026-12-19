import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";

export type MyPrivacyRequestRow = {
  id: string;
  request_type: string;
  status: string;
  details: string;
  created_at: string;
  updated_at: string | null;
  completed_at: string | null;
  admin_notes: string | null;
  export_generated_at: string | null;
};

export type AdminPrivacyRequestRow = MyPrivacyRequestRow & {
  user_id: string;
  email: string;
};

const requestInput = z.object({
  requestType: z.enum(["access","correction","deletion","restriction","objection","portability","consent_withdrawal","other"]),
  details: z.string().trim().min(10).max(2000),
});
const updateInput = z.object({
  requestId: z.string().uuid(),
  status: z.enum(["received","identity_verification_required","in_progress","completed","declined"]),
  adminNotes: z.string().trim().max(2000).optional().default(""),
});
const exportInput = z.object({ requestId: z.string().uuid() });

const PRIVACY_ACCOUNT_URL = "https://www.ngaratech.co.ke/account";
const PRIVACY_ADMIN_EMAIL = "NGARATECHHUB18@GMAIL.COM";

function maskEmailAddress(value: string) {
  const [local, domain] = value.trim().split("@");
  if (!local || !domain) return "[redacted]";
  return `${local.slice(0, 1)}***@${domain}`;
}

async function sendPrivacyCustomerEmail(to: string, templateData: Record<string, unknown>, idempotencyKey: string) {
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const result = await sendTemplateEmail("privacy_request_customer", to, { templateData, idempotencyKey });
    if (result.sent === false) {
      console.warn("[PRIVACY_EMAIL] Customer notification suppressed by email provider", {
        recipient: maskEmailAddress(to), reference: templateData["reference"], status: templateData["status"],
      });
    }
  } catch (error) {
    console.error("[PRIVACY_EMAIL] Customer notification failed", {
      reference: templateData["reference"],
      status: templateData["status"],
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

async function sendPrivacyAdminEmail(templateData: Record<string, unknown>, idempotencyKey: string) {
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const recipient = process.env["ADMIN_NOTIFICATION_EMAIL"] || PRIVACY_ADMIN_EMAIL;
    await sendTemplateEmail("admin_privacy_request", recipient, { templateData, idempotencyKey });
  } catch (error) {
    console.error("[PRIVACY_EMAIL] Admin notification failed", {
      reference: templateData["reference"],
      status: templateData["status"],
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

async function assertAdmin(userId: string, supabase: typeof import("@/integrations/supabase/client.server").supabaseAdmin) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("You don't have permission to manage privacy requests.");
}

export const submitPrivacyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => requestInput.parse(input))
  .handler(async ({ data, context }) => {
    const email = typeof context.claims.email === "string" ? context.claims.email.trim().toLowerCase() : "";
    if (!email) throw new Error("Your account needs a verified email address before submitting a privacy request.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: existingError } = await (supabaseAdmin as any)
      .from("privacy_requests").select("id").eq("user_id", context.userId)
      .in("status", ["received","identity_verification_required","in_progress"]).limit(1);
    if (existingError) throw new Error("We couldn't check your existing privacy request. Please try again.");
    if (existing?.length) throw new Error("You already have an open privacy request. Please contact us if you need to add information.");
    const { data: request, error } = await (supabaseAdmin as any).from("privacy_requests").insert({
      user_id: context.userId, email, request_type: data.requestType, details: data.details,
    }).select("id,request_type,status,created_at").single();
    if (error || !request) throw new Error("We couldn't submit your privacy request. Please try again.");
    const { data: authResult } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    const reference = request.id.slice(0, 8).toUpperCase();
    const templateData = {
      name: typeof authResult?.user?.user_metadata?.["full_name"] === "string" ? authResult.user.user_metadata["full_name"] : "Customer",
      reference, requestType: data.requestType, status: "received", adminNotes: null,
      accountUrl: PRIVACY_ACCOUNT_URL, responseWindow: "30 days",
    };
    // context.claims.email is the authenticated email claim already required above.
    // Use the submitted verified address directly rather than silently skipping
    // the notification when the admin-user lookup returns incomplete metadata.
    await sendPrivacyCustomerEmail(email, templateData, `privacy-customer-received:${request.id}`);
    await sendPrivacyAdminEmail({
      customerEmail: email, reference, requestType: data.requestType, status: "received",
      details: data.details, accountUrl: PRIVACY_ACCOUNT_URL,
    }, `privacy-admin-received:${request.id}`);
    return request;
  });

export const getMyPrivacyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("privacy_requests")
      .select("id,request_type,status,details,admin_notes,created_at,updated_at,completed_at,export_generated_at")
      .eq("user_id", context.userId).order("created_at", { ascending: false }).limit(10);
    if (error) throw new Error("We couldn't load your privacy requests.");
    return (data ?? []) as MyPrivacyRequestRow[];
  });

export const getAdminPrivacyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertAdmin(context.userId, supabaseAdmin);
    const { data, error } = await (supabaseAdmin as any).from("privacy_requests")
      .select("id,user_id,email,request_type,details,status,admin_notes,created_at,updated_at,completed_at,export_generated_at")
      .order("created_at", { ascending: false }).limit(250);
    if (error) throw new Error("We couldn't load privacy requests.");
    return (data ?? []) as AdminPrivacyRequestRow[];
  });

export const generatePrivacyDataExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => exportInput.parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertAdmin(context.userId, supabaseAdmin);
    const db = supabaseAdmin as any;
    const { data: request, error: requestError } = await db.from("privacy_requests")
      .select("id,user_id,email,request_type,status")
      .eq("id", data.requestId).maybeSingle();
    if (requestError || !request) throw new Error("We couldn't find this privacy request.");
    if (!["access", "portability"].includes(request.request_type)) {
      throw new Error("Data packages can only be generated for access or portability requests.");
    }
    if (!["in_progress", "completed"].includes(request.status)) {
      throw new Error("Verify the customer's identity and move the request to In progress before generating a data package.");
    }
    if (!request.user_id) throw new Error("This request is not linked to a customer account and needs manual identity review.");

    const { data: authResult, error: authError } = await supabaseAdmin.auth.admin.getUserById(request.user_id);
    const user = authResult?.user;
    if (authError || !user) throw new Error("The customer account could not be verified. No export was generated.");
    const email = user.email && user.email_confirmed_at ? user.email.trim().toLowerCase() : null;
    let phone: string | null = null;
    if (user.phone && user.phone_confirmed_at) { try { phone = normalizeKenyanPhone(user.phone); } catch { phone = null; } }
    if (!email && !phone) throw new Error("The customer must have a verified email address or phone number before export.");
    if (email && email !== request.email.toLowerCase()) throw new Error("The verified account email does not match this privacy request. Resolve the identity mismatch before exporting.");

    const byEmail = async (table: string, columns: string, field = "email") => {
      if (!email) return [];
      const result = await db.from(table).select(columns).eq(field, email).limit(1000);
      if (result.error) throw new Error(`The ${table} records could not be included. No partial export was created.`);
      return result.data ?? [];
    };
    const byPhone = async (table: string, columns: string, field: string) => {
      if (!phone) return [];
      const result = await db.from(table).select(columns).eq(field, phone).limit(1000);
      if (result.error) throw new Error(`The ${table} records could not be included. No partial export was created.`);
      return result.data ?? [];
    };

    const [emailOrders, phoneOrders, printJobsByEmail, printJobsByPhone, emailLedger, phoneLedger, whatsappConsent, referralsByEmail, referralsByPhone, welcomeSignups, cartsByEmail, cartsByPhone, preferencesByEmail, preferencesByPhone] = await Promise.all([
      byEmail("orders", "id,customer_name,customer_email,customer_phone,items,amount_kes,status,created_at,paid_at,fulfilment_method,delivery_address,delivery_distance_km,delivery_fee_kes,delivery_zone,discount_kes", "customer_email"),
      byPhone("orders", "id,customer_name,customer_email,customer_phone,items,amount_kes,status,created_at,paid_at,fulfilment_method,delivery_address,delivery_distance_km,delivery_fee_kes,delivery_zone,discount_kes", "customer_phone"),
      email ? (async () => { const r = await db.from("enquiries").select("id,name,email,phone,kind,service,message,created_at,print_reference,print_status,quote_kes,deposit_kes,print_updated_at,attachments").in("email", [email, email.toUpperCase()]).limit(1000); if (r.error) throw new Error("Print and enquiry records could not be included. No partial export was created."); return r.data ?? []; })() : Promise.resolve([]),
      byPhone("enquiries", "id,name,email,phone,kind,service,message,created_at,print_reference,print_status,quote_kes,deposit_kes,print_updated_at,attachments", "phone"),
      byEmail("loyalty_points_ledger", "id,customer_email,customer_phone,order_id,points,reason,created_at", "customer_email"),
      byPhone("loyalty_points_ledger", "id,customer_email,customer_phone,order_id,points,reason,created_at", "customer_phone"),
      (async () => { const r = await db.from("customer_whatsapp_consents").select("email,phone,opted_in,consented_at,revoked_at,updated_at").eq("user_id", request.user_id).maybeSingle(); if (r.error) throw new Error("WhatsApp consent records could not be included. No partial export was created."); return r.data ? [r.data] : []; })(),
      email ? (async () => { const r = await db.from("customer_referrals").select("id,referrer_email,referrer_phone,referral_code,referred_email,referred_phone,status,qualifying_order_id,created_at,attributed_at,rewarded_at").or(`referrer_email.eq.${email},referred_email.eq.${email}`).limit(1000); if (r.error) throw new Error("Referral records could not be included. No partial export was created."); return r.data ?? []; })() : Promise.resolve([]),
      phone ? (async () => { const r = await db.from("customer_referrals").select("id,referrer_email,referrer_phone,referral_code,referred_email,referred_phone,status,qualifying_order_id,created_at,attributed_at,rewarded_at").or(`referrer_phone.eq.${phone},referred_phone.eq.${phone}`).limit(1000); if (r.error) throw new Error("Phone-linked referral records could not be included. No partial export was created."); return r.data ?? []; })() : Promise.resolve([]),
      byEmail("welcome_offer_signups", "first_name,email,phone,whatsapp_marketing_opt_in,source,created_at"),
      byEmail("abandoned_carts", "id,customer_email,customer_phone,customer_name,cart_items,subtotal_kes,consented_at,last_reminder_at,recovered_order_id,status,created_at,updated_at"),
      byPhone("abandoned_carts", "id,customer_email,customer_phone,customer_name,cart_items,subtotal_kes,consented_at,last_reminder_at,recovered_order_id,status,created_at,updated_at", "customer_phone"),
      byEmail("customer_preferences", "id,email,phone,marketing_opt_in,abandoned_cart_opt_in,updated_at"),
      byPhone("customer_preferences", "id,email,phone,marketing_opt_in,abandoned_cart_opt_in,updated_at", "phone"),
    ]);

    const printJobs = [...new Map([...printJobsByEmail, ...printJobsByPhone].map((row: any) => [row.id, row])).values()];
    const orders = [...new Map([...emailOrders, ...phoneOrders].map((row: any) => [row.id, row])).values()];
    const abandonedCartRecords = [...new Map([...cartsByEmail, ...cartsByPhone].map((row: any) => [row.id, row])).values()];
    const customerPreferences = [...new Map([...preferencesByEmail, ...preferencesByPhone].map((row: any) => [row.id, row])).values()];
    const orderIds = orders.map((row: any) => row.id);
    let payments: any[] = [];
    if (orderIds.length) {
      const result = await db.from("mpesa_payments")
        .select("id,order_id,mpesa_receipt_number,transaction_date,phone_number,amount_kes,status,created_at,updated_at")
        .in("order_id", orderIds).limit(2000);
      if (result.error) throw new Error("M-PESA payment records could not be included. No partial export was created.");
      payments = result.data ?? [];
    }
    const referrals = [...new Map([...referralsByEmail, ...referralsByPhone].map((row: any) => [row.id, row])).values()];
    const ledger = [...new Map([...emailLedger, ...phoneLedger].map((row: any) => [row.id, row])).values()];
    const payload = {
      report: { title: "Ngara Tech Hub — Personal Data Export", generatedAt: new Date().toISOString(), requestId: request.id, formatVersion: 1 },
      customer: {
        name: typeof user.user_metadata?.["full_name"] === "string" ? user.user_metadata["full_name"] : typeof user.user_metadata?.["name"] === "string" ? user.user_metadata["name"] : null,
        registeredEmail: user.email ?? null,
        emailVerifiedAt: user.email_confirmed_at ?? null,
        verifiedPhone: user.phone_confirmed_at ? user.phone : null,
        phoneVerifiedAt: user.phone_confirmed_at ?? null,
        accountCreatedAt: user.created_at,
        lastSignInAt: user.last_sign_in_at ?? null,
      },
      data: {
        shopOrders: orders,
        mpesaPayments: payments,
        printEnquiriesAndJobs: printJobs,
        loyaltyPointsLedger: ledger,
        referralRecords: referrals,
        whatsappMarketingConsent: whatsappConsent,
        welcomeOfferSignups: welcomeSignups,
        abandonedCartRecords,
        customerPreferences,
      },
      notes: [
        "This export contains records linked to the verified email address and/or verified phone number on the signed-in account.",
        "Payment callback payloads, authentication secrets, passwords, access tokens, and private file contents are not included.",
        "Artwork and order attachments are represented by stored metadata only; original file contents are not embedded in this JSON report.",
        "Abandoned-cart recovery tokens and other security secrets are not included; cart contents, consent and customer preference records are included.",
      ],
    };
    const generatedAt = new Date().toISOString();
    const storagePath = `${request.id}/${Date.now()}.json`;
    const upload = await supabaseAdmin.storage.from("privacy-data-exports")
      .upload(storagePath, JSON.stringify({ ...payload, report: { ...payload.report, generatedAt } }, null, 2), {
        contentType: "application/json", upsert: false,
      });
    if (upload.error) throw new Error("The data package could not be stored securely. Please retry.");
    const { error: saveError } = await db.from("privacy_requests").update({
      export_storage_path: storagePath,
      export_generated_at: generatedAt,
      updated_at: generatedAt,
    }).eq("id", request.id);
    if (saveError) {
      await supabaseAdmin.storage.from("privacy-data-exports").remove([storagePath]);
      throw new Error("The data package was generated but could not be attached to the request. Please retry.");
    }
    await sendPrivacyAdminEmail({
      customerEmail: request.email, reference: request.id.slice(0, 8).toUpperCase(),
      requestType: request.request_type, status: "export_generated",
      accountUrl: PRIVACY_ACCOUNT_URL,
    }, `privacy-admin-export-generated:${request.id}:${generatedAt}`);
    return { generatedAt };
  });

export const updateAdminPrivacyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => updateInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertAdmin(context.userId, supabaseAdmin);
    const now = new Date().toISOString();
    if (data.status === "completed") {
      const { data: existing, error: exportError } = await (supabaseAdmin as any).from("privacy_requests")
        .select("request_type,export_storage_path")
        .eq("id", data.requestId).maybeSingle();
      if (exportError || !existing) throw new Error("We couldn't verify the privacy request before completing it.");
      if (["access", "portability"].includes(existing.request_type) && !existing.export_storage_path) {
        throw new Error("Generate and attach the customer's data package before marking this access request completed.");
      }
      if (existing.request_type === "deletion") {
        const { data: action, error: actionError } = await (supabaseAdmin as any).from("privacy_request_actions")
          .select("id").eq("request_id", data.requestId).eq("action_type", "anonymisation_completed").maybeSingle();
        if (actionError || !action) {
          throw new Error("Complete the verified anonymisation action and save its audit record before marking this deletion request completed.");
        }
      }
    }
    const { data: previous, error: previousError } = await (supabaseAdmin as any).from("privacy_requests")
      .select("id,user_id,email,request_type,details,status")
      .eq("id", data.requestId).maybeSingle();
    if (previousError || !previous) throw new Error("We couldn't find this privacy request.");
    const { data: updated, error } = await (supabaseAdmin as any).from("privacy_requests").update({
      status: data.status,
      admin_notes: data.adminNotes || null,
      updated_at: now,
      completed_at: data.status === "completed" || data.status === "declined" ? now : null,
    }).eq("id", data.requestId).select("id,status,updated_at,completed_at").single();
    if (error || !updated) throw new Error("We couldn't update this privacy request.");
    if (previous.status !== data.status) {
      const { data: authResult } = previous.user_id
        ? await supabaseAdmin.auth.admin.getUserById(previous.user_id)
        : { data: null };
      // The request email was captured from the authenticated email claim when
      // the customer submitted it. Send to that stored address; do not silently
      // suppress lifecycle updates because auth-admin metadata is incomplete.
      await sendPrivacyCustomerEmail(previous.email.trim().toLowerCase(), {
        name: typeof authResult?.user?.user_metadata?.["full_name"] === "string" ? authResult.user.user_metadata["full_name"] : "Customer",
        reference: previous.id.slice(0, 8).toUpperCase(),
        requestType: previous.request_type,
        status: data.status,
        adminNotes: data.adminNotes || null,
        accountUrl: PRIVACY_ACCOUNT_URL,
      }, `privacy-customer-${data.status}:${previous.id}`);
    }
    return updated;
  });

/**
 * Non-destructive deletion preview. This deliberately returns counts only:
 * no customer rows or file names are exposed to the browser.
 */
export const previewPrivacyDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => exportInput.parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertAdmin(context.userId, supabaseAdmin);
    const db = supabaseAdmin as any;
    const { data: request, error } = await db.from("privacy_requests")
      .select("id,user_id,email,request_type,status")
      .eq("id", data.requestId).maybeSingle();
    if (error || !request) throw new Error("We couldn't find this privacy request.");
    if (request.request_type !== "deletion") throw new Error("A deletion preview is only available for deletion requests.");
    if (request.status !== "in_progress") throw new Error("Verify the customer's identity and move the deletion request to In progress before previewing records.");
    if (!request.user_id) throw new Error("This request is not linked to a customer account and needs manual identity review.");

    const { data: authResult, error: authError } = await supabaseAdmin.auth.admin.getUserById(request.user_id);
    const user = authResult?.user;
    const email = user?.email && user.email_confirmed_at ? user.email.trim().toLowerCase() : null;
    if (authError || !user || !email || email !== request.email.trim().toLowerCase()) {
      throw new Error("The customer's verified account email does not match this request. Resolve identity verification before previewing records.");
    }
    let phone: string | null = null;
    if (user.phone && user.phone_confirmed_at) {
      try { phone = normalizeKenyanPhone(user.phone); } catch { phone = null; }
    }

    const count = async (table: string, field: string, value: string | null) => {
      if (!value) return 0;
      const result = await db.from(table).select("id", { count: "exact", head: true }).eq(field, value);
      if (result.error) throw new Error(`The ${table} records could not be checked. No deletion preview was produced.`);
      return result.count ?? 0;
    };
    const [ordersByEmail, ordersByPhoneOnly, enquiries, enquiriesByPhoneOnly, reviews, ledgerByEmail, ledgerByPhoneOnly,
      referralsAsReferrer, referralsAsReferred, referralsByReferrerPhone, referralsByReferredPhone, consent, welcomeSignups, cartsByEmail, cartsByPhoneOnly,
      preferencesByEmail, preferencesByPhone] = await Promise.all([
      count("orders", "customer_email", email),
      phone ? (async () => { const r = await db.from("orders").select("id", { count: "exact", head: true }).eq("customer_phone", phone).is("customer_email", null); if (r.error) throw new Error("Order records could not be checked."); return r.count ?? 0; })() : 0,
      count("enquiries", "email", email),
      phone ? (async () => { const r = await db.from("enquiries").select("id", { count: "exact", head: true }).eq("phone", phone).is("email", null); if (r.error) throw new Error("Phone-only print enquiry records could not be checked."); return r.count ?? 0; })() : 0,
      count("product_reviews", "customer_email", email),
      count("loyalty_points_ledger", "customer_email", email),
      phone ? (async () => { const r = await db.from("loyalty_points_ledger").select("id", { count: "exact", head: true }).eq("customer_phone", phone).is("customer_email", null); if (r.error) throw new Error("Loyalty records could not be checked."); return r.count ?? 0; })() : 0,
      count("customer_referrals", "referrer_email", email),
      count("customer_referrals", "referred_email", email),
      phone ? (async () => { const r = await db.from("customer_referrals").select("id", { count: "exact", head: true }).eq("referrer_phone", phone).is("referrer_email", null); if (r.error) throw new Error("Phone-only referral records could not be checked."); return r.count ?? 0; })() : 0,
      phone ? (async () => { const r = await db.from("customer_referrals").select("id", { count: "exact", head: true }).eq("referred_phone", phone).is("referred_email", null); if (r.error) throw new Error("Phone-only referral records could not be checked."); return r.count ?? 0; })() : 0,
      (async () => { const r = await db.from("customer_whatsapp_consents").select("user_id", { count: "exact", head: true }).eq("user_id", request.user_id); if (r.error) throw new Error("Marketing consent records could not be checked."); return r.count ?? 0; })(),
      count("welcome_offer_signups", "email", email),
      count("abandoned_carts", "customer_email", email),
      phone ? (async () => { const r = await db.from("abandoned_carts").select("id", { count: "exact", head: true }).eq("customer_phone", phone).is("customer_email", null); if (r.error) throw new Error("Cart records could not be checked."); return r.count ?? 0; })() : 0,
      count("customer_preferences", "email", email),
      phone ? (async () => { const r = await db.from("customer_preferences").select("id", { count: "exact", head: true }).eq("phone", phone).is("email", null); if (r.error) throw new Error("Phone-only preference records could not be checked."); return r.count ?? 0; })() : 0,
    ]);

    return {
      requestId: request.id,
      generatedAt: new Date().toISOString(),
      verifiedEmail: email,
      verifiedPhoneAvailable: Boolean(phone),
      counts: {
        orders: ordersByEmail + ordersByPhoneOnly,
        printEnquiries: enquiries + enquiriesByPhoneOnly,
        phoneOnlyPrintEnquiries: enquiriesByPhoneOnly,
        productReviews: reviews,
        loyaltyLedger: ledgerByEmail + ledgerByPhoneOnly,
        referralRecords: referralsAsReferrer + referralsAsReferred + referralsByReferrerPhone + referralsByReferredPhone,
        phoneOnlyReferralRecords: referralsByReferrerPhone + referralsByReferredPhone,
        whatsappConsent: consent,
        welcomeOfferSignups: welcomeSignups,
        abandonedCarts: cartsByEmail + cartsByPhoneOnly,
        customerPreferences: preferencesByEmail + preferencesByPhone,
        phoneOnlyOrders: ordersByPhoneOnly,
        phoneOnlyLoyaltyLedger: ledgerByPhoneOnly,
        phoneOnlyAbandonedCarts: cartsByPhoneOnly,
        phoneOnlyCustomerPreferences: preferencesByPhone,
      },
      exclusions: [
        "Paid orders, invoices, receipts, M-PESA transaction references and tax evidence must be reviewed for statutory retention; this preview does not authorise deleting them.",
        "Print enquiries (including phone-only enquiries) and artwork files are retained for a separate operational/legal review; this anonymisation action does not modify them.",
        "Phone-only loyalty, abandoned-cart and preference records are shown separately and must be manually identity-reviewed before anonymisation can proceed; the current automated action will stop rather than silently leave them behind. Phone-linked referral attribution is included in the anonymisation action when a verified phone is available.",
        "Counts are record matches, not a deletion action. No data has been changed.",
      ],
    };
  });

const anonymiseInput = z.object({
  requestId: z.string().uuid(),
  confirmation: z.literal("ANONYMISE CUSTOMER DATA"),
});

/**
 * Executes the limited, audited anonymisation scope defined in migration 0047.
 * Orders/payment evidence, print jobs/files, and auth account closure are deliberately excluded.
 */
export const executePrivacyRequestAnonymisation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => anonymiseInput.parse(input))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertAdmin(context.userId, supabaseAdmin);
    const db = supabaseAdmin as any;
    const { data: request, error } = await db.from("privacy_requests")
      .select("id,user_id,email,request_type,status")
      .eq("id", data.requestId).maybeSingle();
    if (error || !request) throw new Error("We couldn't find this privacy request.");
    if (request.request_type !== "deletion" || request.status !== "in_progress" || !request.user_id) {
      throw new Error("Only an identity-verified, in-progress deletion request linked to an account can be processed.");
    }
    const { data: authResult, error: authError } = await supabaseAdmin.auth.admin.getUserById(request.user_id);
    const user = authResult?.user;
    const verifiedEmail = user?.email && user.email_confirmed_at ? user.email.trim().toLowerCase() : "";
    if (authError || !user || !verifiedEmail || verifiedEmail !== request.email.trim().toLowerCase()) {
      throw new Error("The customer's verified account email does not match this request. No data was changed.");
    }
    let verifiedPhone: string | null = null;
    if (user.phone && user.phone_confirmed_at) {
      try { verifiedPhone = normalizeKenyanPhone(user.phone); } catch { verifiedPhone = null; }
    }
    // Phone-only loyalty, cart and preference records remain fail-closed until manually resolved.
    // Referral attribution is separately anonymised using the verified phone in the SQL action.
    if (verifiedPhone) {
      const phoneOnlyChecks = await Promise.all([
        db.from("loyalty_points_ledger").select("id", { count: "exact", head: true }).eq("customer_phone", verifiedPhone).is("customer_email", null),
        db.from("abandoned_carts").select("id", { count: "exact", head: true }).eq("customer_phone", verifiedPhone).is("customer_email", null),
        db.from("customer_preferences").select("id", { count: "exact", head: true }).eq("phone", verifiedPhone).is("email", null),
      ]);
      if (phoneOnlyChecks.some((result: any) => result.error)) {
        throw new Error("Phone-only records could not be checked. No anonymisation was performed.");
      }
      const phoneOnlyTotal = phoneOnlyChecks.reduce((sum: number, result: any) => sum + (result.count ?? 0), 0);
      if (phoneOnlyTotal > 0) {
        throw new Error("Deletion is paused: phone-only loyalty, abandoned-cart or preference records still need manual identity review. Check the deletion preview, resolve those records, then retry. No anonymisation was performed.");
      }
    }
    const { data: counts, error: actionError } = await db.rpc("execute_privacy_request_anonymisation", {
      p_request_id: request.id,
      p_actor_user_id: context.userId,
      p_verified_email: verifiedEmail,
      p_verified_phone: verifiedPhone,
      p_confirmation: data.confirmation,
    });
    if (actionError || !counts) {
      console.error("[PRIVACY_ANONYMISATION] Action failed", { requestId: request.id, message: actionError?.message });
      throw new Error(actionError?.message || "Anonymisation failed. No completion notification was sent.");
    }
    await sendPrivacyCustomerEmail(verifiedEmail, {
      name: "Customer",
      reference: request.id.slice(0, 8).toUpperCase(),
      requestType: "deletion",
      status: "completed",
      adminNotes: "Eligible marketing and profile-linked records were anonymised. Payment/accounting records and print job records were retained for separate legal and operational review.",
      accountUrl: PRIVACY_ACCOUNT_URL,
    }, `privacy-customer-anonymisation-completed:${request.id}`);
    await sendPrivacyAdminEmail({
      customerEmail: verifiedEmail,
      reference: request.id.slice(0, 8).toUpperCase(),
      requestType: "deletion",
      status: "anonymisation_completed",
      accountUrl: PRIVACY_ACCOUNT_URL,
    }, `privacy-admin-anonymisation-completed:${request.id}`);
    return { counts };
  });
