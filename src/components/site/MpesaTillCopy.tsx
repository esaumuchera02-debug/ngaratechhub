import { useState } from "react";
import { Check, Copy, Smartphone } from "lucide-react";
import { BUSINESS } from "@/lib/business";
import { toast } from "sonner";

/** A small, reusable Till action shown beside product payment methods. */
export function MpesaTillCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BUSINESS.mpesaTill);
      setCopied(true);
      toast.success("M-PESA Till number copied", { description: BUSINESS.mpesaTill });
    } catch {
      setCopied(false);
      toast.error("Could not copy Till number", { description: "Tap and hold the Till number to copy it manually." });
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? "M-PESA Till number copied" : `Copy M-PESA Till number ${BUSINESS.mpesaTill}`}
      title="Copy M-PESA Till number"
      className="inline-flex items-center gap-1 rounded-md border px-2 py-1 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-whatsapp" /> : <Smartphone className="h-3.5 w-3.5" />}
      M-PESA Till {BUSINESS.mpesaTill}
      <Copy className="h-3 w-3 opacity-60" />
    </button>
  );
}
