import { useState } from "react";
import { Check, Copy, Smartphone } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function MpesaPayment({ compact = false }: { compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(BUSINESS.mpesaTill); setCopied(true); setError(false); window.setTimeout(() => setCopied(false), 1800); toast.success("M-PESA Till number copied", { description: BUSINESS.mpesaTill }); }
    catch { setError(true); toast.error("Could not copy Till number", { description: "Select the number and copy it manually." }); }
  };
  return <Dialog onOpenChange={() => { setCopied(false); setError(false); }}><DialogTrigger asChild><Button variant="outline" aria-label="Open M-PESA Till payment details" className={compact ? "h-11 gap-1.5 px-3 text-xs" : "gap-2"}><Smartphone />{compact ? "Till" : "M-PESA Till details"}</Button></DialogTrigger>
    <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
      <DialogTitle>M-PESA Buy Goods</DialogTitle>
      <DialogDescription>Confirm your final order price with Ngara Tech Hub before paying.</DialogDescription>
      <div className="flex items-center justify-between gap-4 border-y py-5"><div><p className="text-xs text-muted-foreground">Till number</p><p className="mt-1 select-all text-3xl font-bold">{BUSINESS.mpesaTill}</p></div><Button size="icon" variant="outline" aria-label={copied ? "Till number copied" : "Copy Till number"} title={copied ? "Copied" : "Copy Till number"} onClick={() => { void copy(); }}>{copied ? <Check /> : <Copy />}</Button></div>
      <p aria-live="polite" className="text-sm text-muted-foreground">{error ? "Copying is unavailable. Select the Till number above to copy it manually." : copied ? "Till number copied" : "M-PESA → Lipa na M-PESA → Buy Goods and Services"}</p>
      <p className="text-xs text-muted-foreground">Check the recipient details before confirming. Send your payment confirmation in your order’s WhatsApp chat.</p>
    </DialogContent>
  </Dialog>;
}