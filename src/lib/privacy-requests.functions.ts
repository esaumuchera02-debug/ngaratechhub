import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type MyPrivacyRequestRow = {
  id: string;
  request_type: string;
  status: string;
  details: string;
  created_at: string;
  updated_at: string | null;
  completed_at: string | null;
  admin_notes: string | null;
};

export type AdminPrivacyRequestRow = MyPrivacyRequestRow & {
  user_id: string;
  email: string;
  admin_notes: string | null;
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
    return request;
  });

export const getMyPrivacyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("privacy_requests")
      .select("id,request_type,status,details,admin_notes,created_at,updated_at,completed_at")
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
      .select("id,user_id,email,request_type,details,status,admin_notes,created_at,updated_at,completed_at")
      .order("created_at", { ascending: false }).limit(250);
    if (error) throw new Error("We couldn't load privacy requests.");
    return (data ?? []) as AdminPrivacyRequestRow[];
  });

export const updateAdminPrivacyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => updateInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await assertAdmin(context.userId, supabaseAdmin);
    const now = new Date().toISOString();
    const { data: updated, error } = await (supabaseAdmin as any).from("privacy_requests").update({
      status: data.status,
      admin_notes: data.adminNotes || null,
      updated_at: now,
      completed_at: data.status === "completed" || data.status === "declined" ? now : null,
    }).eq("id", data.requestId).select("id,status,updated_at,completed_at").single();
    if (error || !updated) throw new Error("We couldn't update this privacy request.");
    return updated;
  });
