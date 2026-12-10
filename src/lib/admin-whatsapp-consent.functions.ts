import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getAdminWhatsAppOptIns = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Not authorized to view marketing contacts.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as any).from("customer_whatsapp_consents")
      .select("email,phone,consented_at").eq("opted_in", true).not("phone", "is", null)
      .order("consented_at", { ascending: false }).limit(1000);
    if (error) throw new Error("Marketing contacts are temporarily unavailable.");
    return data ?? [];
  });
