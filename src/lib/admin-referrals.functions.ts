import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getAdminReferralSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Not authorized to view referrals.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("customer_referrals")
      .select("id,referrer_email,referrer_phone,referred_email,referred_phone,status,created_at")
      .order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error("Referral report unavailable.");
    return data ?? [];
  });
