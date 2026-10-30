import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name").max(100),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20).regex(/^[+\d\s()-]+$/, "Enter a valid phone number"),
  email: z.string().trim().email("Invalid email").max(255).optional().or(z.literal("")),
  service: z.string().trim().max(100).optional(),
  message: z.string().trim().min(1, "Please add a message").max(2000),
});

export function EnquiryForm({
  kind = "enquiry",
  services,
  defaultService,
}: {
  kind?: "enquiry" | "quote";
  services?: string[];
  defaultService?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<"name"|"phone"|"email"|"message", string>>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      const errs: Record<string, string> = {} as Record<string, string>;
      parsed.error.issues.forEach((i) => (errs[String(i.path[0])] = i.message));
      setErrors(errs as typeof errors);
      return;
    }
    setErrors({});
    setLoading(true);
    const d = parsed.data;
    const { error } = await supabase.from("enquiries").insert({
      kind,
      name: d.name,
      phone: d.phone,
      email: d.email || null,
      service: d.service || null,
      message: d.message,
    });
    setLoading(false);
    if (error) {
      toast.error("Could not send your message. Please try WhatsApp instead.");
      return;
    }
    setDone(true);
    toast.success("Thank you! We'll get back to you shortly.");
  }

  if (done)
    return (
      <div className="rounded-md border bg-surface p-8 text-center">
        <p className="text-lg font-bold">Message received.</p>
        <p className="mt-2 text-sm text-muted-foreground">We'll reach out on the phone number you shared.</p>
        <Button variant="outline" className="mt-5" onClick={() => setDone(false)}>Send another</Button>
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
            {services.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="message">{kind === "quote" ? "Project details (quantity, size, deadline)" : "Message"}</Label>
        <Textarea id="message" name="message" rows={5} maxLength={2000} />
        {errors.message && <p className="text-xs text-destructive">{errors.message}</p>}
      </div>
      <Button type="submit" size="lg" disabled={loading}>
        {loading ? "Sending…" : kind === "quote" ? "Request quote" : "Send enquiry"}
      </Button>
    </form>
  );
}

function Field({ label, name, type = "text", error }: { label: string; name: string; type?: string; error?: string | undefined }) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} maxLength={255} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
