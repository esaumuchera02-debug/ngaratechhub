import { PRINTING } from "@/lib/services";

/** Printing enquiries are the ones tied to one of our listed printing services. */
export function isPrintingEnquiry(service: string | null | undefined) {
  return !!service && PRINTING.some((s) => s.name === service);
}

/** True when text quotes a money amount (we never let AI drafts invent prices). */
export function containsPrice(text: string) {
  return /\b(KES|KSh|Kshs?|Sh)\.?\s*\d|\d[\d,]*\s*(\/=|bob\b|shillings?\b|KES\b)/i.test(text);
}
