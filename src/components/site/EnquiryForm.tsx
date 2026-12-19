import { useState } from "react";
import { z } from "zod";
import { waLink } from "@/lib/business";
import { submitEnquiry } from "@/lib/enquiries.functions";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "./WhatsAppIcon";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20).regex(/^[+\d\s()-]+$/, "Enter a valid phone number"),
  email: z.string().trim().email("Invalid email").max(255).optional().or(z.literal("")),
  service: z.string().trim().max(100).optional(),
  message: z.string().trim().min(1, "Please add a message").max(2000),
});

type Errors = Partial<Record<"name" | "phone" | "email" | "message", string>>;

export function EnquiryForm({
  kind = "enquiry",
  services,
  defaultService,
}: {
  kind?: "enquiry" | "quote";
  services?: string[];
  defaultService?: string;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const [etimsRequested, setEtimsRequested] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget;
    if (!ageGuardianConfirmed) { setSubmitError("Please confirm the adult or parent/guardian declaration."); return; }
    const parsed = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => (errs[String(issue.path[0])] = issue.message));
      setErrors(errs as Errors);
      return;
    }
    setErrors({});
    setSubmitError("");
    setSubmitting(true);
    try {
      const companyName = String(new FormData(form).get("companyName") ?? "").trim();
      const kraPin = String(new FormData(form).get("kraPin") ?? "").trim().toUpperCase();
      if (etimsRequested && (!companyName || !/^[A-Z]\\d{9}[A-Z]$/.test(kraPin))) {
        setSubmitError("Enter the company name and a valid KRA PIN to request an eTIMS invoice.");
        return;
      }
      await submitEnquiry({ data: { ...parsed.data, kind, ageGuardianConfirmed: true, etimsRequested, companyName: etimsRequested ? companyName : "", kraPin: etimsRequested ? kraPin : "" } });
      setSubmitted(true);
      form.reset();
      setAgeGuardianConfirmed(false);
      setEtimsRequested(false);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "We couldn't submit your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-md border bg-surface p-8 text-center">
        <p className="text-lg font-bold">Thank you — we've received your {kind === "quote" ? "quote request" : "enquiry"}.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          { "If you provided an email address, we'll send you an acknowledgement. Our team will get back to you." }
        </p>
        <a href={waLink()} target="_blank" rel="noreferrer" className="btn-lift mt-5 inline-flex items-center gap-2 rounded-md bg-whatsapp px-5 py-3 font-semibold text-whatsapp-foreground hover:opacity-95">
          <WhatsAppIcon className="h-5 w-5" /> Contact us on WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="name" error={errors.name} />
        <Field label="Phone / WhatsApp" name="phone" type="tel" error={errors.phone} />
      </div>
      <Field label="Email (for acknowledgement)" name="email" type="email" error={errors.email} />
      {services && (
        <div className="grid gap-1.5">
          <Label htmlFor="service">Service</Label>
          <select id="service" name="service" defaultValue={defaultService ?? ""} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
            <option value="">Select a service</option>
            {services.map((service) => <option key={service} value={service}>{service}</option>)}
          </select>
        </div>
      )}
      <section className="grid gap-3 rounded-lg border p-4">
        <div>
          <p className="text-sm font-semibold">Need a tax invoice? <span className="font-normal text-muted-foreground">(optional)</span></p>
          <p className="mt-1 text-xs text-muted-foreground">Request an eTIMS invoice with your company details. We’ll confirm availability before processing.</p>
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="checkbox" checked={etimsRequested} onChange={(event) => setEtimsRequested(event.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" />
          <span className="font-semibold">I need an eTIMS receipt / tax invoice</span>
        </label>
        {etimsRequested && <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="enquiry-company-name">Company name</Label><Input id="enquiry-company-name" name="companyName" required maxLength={160} placeholder="Enter the company name for the eTIMS invoice" /></div>
          <div className="grid gap-1.5"><Label htmlFor="enquiry-kra-pin">KRA PIN</Label><Input id="enquiry-kra-pin" name="kraPin" required maxLength={11} placeholder="Enter the KRA PIN for the eTIMS invoice" onChange={(event) => { event.target.value = event.target.value.toUpperCase().replace(/\\s/g, ""); }} /><p className="text-xs text-muted-foreground">Format: A123456789Z</p></div>
        </div>}
      </section>
      <div className="grid gap-1.5">
        <Label htmlFor="message">{kind === "quote" ? "Project details (quantity, size, deadline)" : "Message"}</Label>
        <Textarea id="message" name="message" rows={5} maxLength={2000} />
        {errors.message && <p className="text-xs text-destructive">{errors.message}</p>}
      </div>
      <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" required checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian submitting this enquiry and consenting to the processing needed to respond.</span></label>
      {submitError && <p role="alert" className="text-sm text-destructive">{submitError}</p>}
      <Button type="submit" size="lg" disabled={submitting} className="btn-lift w-full">
        {submitting ? "Submitting…" : kind === "quote" ? "Submit Quote Request" : "Submit Enquiry"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Your enquiry is saved securely so our team can respond. WhatsApp is available for support, not order placement.
      </p>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  error,
}: {
  label: string;
  name: string;
  type?: string;
  error?: string | undefined;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} maxLength={255} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
