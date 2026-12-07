import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { BUSINESS } from "@/lib/business";

const enquiryInput = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20).regex(/^[+\d\s()-]+$/),
  email: z.string().trim().email().max(255).optional().or(z.literal("")),
  service: z.string().trim().max(100).optional(),
  message: z.string().trim().min(1).max(2000),
  kind: z.enum(["enquiry", "quote"]).default("enquiry"),
});

export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => enquiryInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: enquiry, error } = await supabaseAdmin.from("enquiries").insert({
      name: data.name,
      phone: data.phone,
      email: data.email || null,
      service: data.service || null,
      message: data.message,
      kind: data.kind,
      status: "new",
    }).select("id").single();
    if (error || !enquiry) {
      console.error("[ENQUIRY] Could not save enquiry", { code: error?.code ?? null, message: error?.message ?? null });
      throw new Error("We couldn't submit your enquiry. Please try again.");
    }

    if (data.email) {
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("enquiry_received", data.email, {
          templateData: { name: data.name, enquiryId: enquiry.id, kind: data.kind, service: data.service, message: data.message },
          idempotencyKey: `enquiry-received:${enquiry.id}`,
        });
      } catch (error) {
        console.error("[EMAIL] Enquiry acknowledgement failed", { enquiryId: enquiry.id, message: error instanceof Error ? error.message : "Unknown error" });
      }
    }

    const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"] || BUSINESS.email;
    if (adminEmail) {
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("admin_enquiry_notification", adminEmail, {
          templateData: { customerName: data.name, phone: data.phone, customerEmail: data.email || null, enquiryId: enquiry.id, kind: data.kind, service: data.service || null, message: data.message },
          idempotencyKey: `admin-enquiry:${enquiry.id}`,
        });
      } catch (error) {
        console.error("[EMAIL] Admin enquiry notification failed", { enquiryId: enquiry.id, message: error instanceof Error ? error.message : "Unknown error" });
      }
    }
    return { success: true, enquiryId: enquiry.id };
  });
