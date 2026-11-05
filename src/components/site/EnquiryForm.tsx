import { useState } from "react";
import { z } from "zod";
import { waLink } from "@/lib/business";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "./WhatsAppIcon";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20)
    .regex(/^[+\d\s()-]+$/, "Enter a valid phone number"),
  email: z.string().trim().email("Invalid email").max(255).optional().or(z.literal("")),
  service: z.string().trim().max(100).optional(),
  message: z.string().trim().min(1, "Please add a message").max(2000),
});

type Errors = Partial<Record<"name" | "phone" | "email" | "message", string>>;

type EnquiryValues = {
  name: string;
  phone: string;
  email?: string | undefined;
  service?: string | undefined;
  message: string;
};

export function buildWhatsAppMessage(d: EnquiryValues, kind: "enquiry" | "quote") {
  const lines = [
    kind === "quote" ? "Quote request — Ngara Tech Hub" : "Enquiry — Ngara Tech Hub",
    "",
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
  ];
  if (d.email) lines.push(`Email: ${d.email}`);
  if (d.service) lines.push(`Service: ${d.service}`);
  lines.push(`Message: ${d.message}`);
  return lines.join("\n");
}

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
  const [sentLink, setSentLink] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
      setErrors(errs as Errors);
      return;
    }
    setErrors({});
    const url = waLink(buildWhatsAppMessage(parsed.data, kind));
    setSentLink(url);
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = url;
  }

  if (sentLink)
    return (
      <div className="rounded-md border bg-surface p-8 text-center">
        <p className="text-lg font-bold">WhatsApp is opening…</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your details are typed into the chat — just press send. If nothing opened, use the button below.
        </p>
        <a
          href={sentLink}
          target="_blank"
          rel="noreferrer"
          className="btn-lift mt-5 inline-flex items-center gap-2 rounded-md bg-whatsapp px-5 py-3 font-semibold text-whatsapp-foreground hover:opacity-95"
        >
          <WhatsAppIcon className="h-5 w-5" /> Open WhatsApp
        </a>
        <div>
          <button className="mt-4 text-sm font-semibold text-brand hover:underline" onClick={() => setSentLink(null)}>
            Edit my enquiry
          </button>
        </div>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" name="name" error={errors.name} />
        <Field label="Phone / WhatsApp" name="phone" type="tel" error={errors.phone} />
      </div>
      <Field label="Email (optional)" name="email" type="email" error={errors.email} />
      {services && (
        <div className="grid gap-1.5">
          <Label htmlFor="service">Service</Label>
          <select
            id="service"
            name="service"
            defaultValue={defaultService ?? ""}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Select a service</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="message">{kind === "quote" ? "Project details (quantity, size, deadline)" : "Message"}</Label>
        <Textarea id="message" name="message" rows={5} maxLength={2000} />
        {errors.message && <p className="text-xs text-destructive">{errors.message}</p>}
      </div>
      <Button type="submit" size="lg" className="btn-lift w-full gap-2 bg-whatsapp text-whatsapp-foreground hover:opacity-95">
        <WhatsAppIcon className="h-5 w-5" />
        {kind === "quote" ? "Send Quote Request via WhatsApp" : "Send Enquiry via WhatsApp"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Opens WhatsApp with your details ready to send. Nothing is saved on our website.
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
