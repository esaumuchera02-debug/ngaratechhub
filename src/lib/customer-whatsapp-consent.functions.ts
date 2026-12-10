import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const EMPTY = z.object({});
const INPUT = z.object({ optedIn: z.boolean(), phone: z.string().trim().max(24).optional().default("") });

function normalizeKenyanMobile(raw: string) {
  const digits = raw.replace(/[^0-9]/g, "");
  if (/^(?:07|01)\d{8}$/.test(digits)) return "254" + digits.slice(1);
  if (/^(?:7|1)\d{8}$/.test(digits)) return "254" + digits;
  if (/^254(?:7|1)\d{8}$/.test(digits)) return digits;
  return null;
}

export const getMyWhatsAppConsent = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    const { data: auth, error } = await context.supabase.auth.getUser();
    if (error || !auth.user?.email || !auth.user.email_confirmed_at) throw new Error("Verify your email to manage preferences.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error: lookupError } = await (supabaseAdmin as any).from("customer_whatsapp_consents")
      .select("phone,opted_in").eq("user_id", auth.user.id).maybeSingle();
    if (lookupError) throw new Error("WhatsApp preferences are temporarily unavailable.");
    return { optedIn: Boolean(data?.opted_in), phone: data?.phone ?? "" };
  });

export const saveMyWhatsAppConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => INPUT.parse(input))
  .handler(async ({ context, data }) => {
    const { data: auth, error } = await context.supabase.auth.getUser();
    const user = auth.user;
    if (error || !user?.email || !user.email_confirmed_at) throw new Error("Verify your email to manage preferences.");
    const phone = data.optedIn ? normalizeKenyanMobile(data.phone) : null;
    if (data.optedIn && !phone) throw new Error("Enter a valid Kenyan mobile number, such as 0712 345 678.");
    const now = new Date().toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await (supabaseAdmin as any).from("customer_whatsapp_consents").upsert({
      user_id: user.id,
      email: user.email.trim().toLowerCase(),
      phone,
      opted_in: data.optedIn,
      consented_at: data.optedIn ? now : null,
      revoked_at: data.optedIn ? null : now,
      updated_at: now,
    }, { onConflict: "user_id" });
    if (saveError) throw new Error("We couldn't save your WhatsApp preference. Please try again.");
    return { optedIn: data.optedIn, phone: phone ?? "" };
  });
