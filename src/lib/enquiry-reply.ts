import { PRINTING } from "@/lib/services";

/** Printing enquiries are the ones tied to one of our listed printing services. */
export function isPrintingEnquiry(service: string | null | undefined) {
  return !!service && PRINTING.some((s) => s.name === service);
}

/** True when text quotes a money amount (we never let AI drafts invent prices). */
export function containsPrice(text: string) {
  return /\b(KES|KSh|Kshs?|Sh)\.?\s*\d|\d[\d,]*\s*(\/=|bob\b|shillings?\b|KES\b)/i.test(text);
}

export function customerWaLink(phone: string, text?: string): string | null {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "254" + d.slice(1);
  else if (d.length === 9 && /^[17]/.test(d)) d = "254" + d;
  if (d.length < 10) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

