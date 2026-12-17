import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const signupInput = z.object({
  firstName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(20).optional().default(""),
  marketingOptIn: z.boolean().default(false),
  ageGuardianConfirmed: z.literal(true),
});

/** Normalize and validate optional Kenyan mobile numbers before storing a signup. */
export function normalizeWelcomeOfferPhone(value: string): string {
  const phone = value.replace(/[\s()-]/g, "");
  if (phone && !/^(?:\+254|254|0)?7\d{8}$/.test(phone)) {
    throw new Error("Enter a valid Kenyan mobile number, or leave it blank.");
  }
  return phone;
}

export const submitWelcomeOfferSignup = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => signupInput.parse(input))
  .handler(async ({ data }) => {
    const firstName = data.firstName.trim();
    const email = data.email.trim().toLowerCase();
    const phone = normalizeWelcomeOfferPhone(data.phone);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;

    // Treat an existing signup as success without granting browser clients
    // direct read, insert, or update access to the protected signup table.
    const { data: existing, error: lookupError } = await db
      .from("welcome_offer_signups")
      .select("id")
      .eq("email", email)
      .limit(1)
      .maybeSingle();
    if (lookupError) {
      console.error("[WELCOME_OFFER] Existing signup lookup failed", lookupError.message);
      throw new Error("The welcome offer is temporarily unavailable. Please try again shortly.");
    }
    if (existing) return { success: true, alreadyRegistered: true };

    const { error } = await db.from("welcome_offer_signups").insert({
      first_name: firstName,
      email,
      phone: phone || null,
      whatsapp_marketing_opt_in: data.marketingOptIn,
      age_guardian_confirmed_at: new Date().toISOString(),
      source: "shop_welcome_popup",
    });
    // A concurrent request may win the unique-email constraint after lookup.
    if (error?.code === "23505") return { success: true, alreadyRegistered: true };
    if (error) {
      console.error("[WELCOME_OFFER] Signup insert failed", error.message);
      throw new Error("The welcome offer is temporarily unavailable. Please try again shortly.");
    }
    return { success: true, alreadyRegistered: false };
  });
