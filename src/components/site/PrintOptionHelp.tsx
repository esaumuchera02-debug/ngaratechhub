import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const EXPLANATIONS: Record<string, string> = {
  Paper: "Standard printing paper suits everyday documents. Card stock is thicker and firmer for cards and certificates. Ask us to confirm the exact paper weight before printing.",
  Finish: "Matte has a low-shine surface. Gloss has a shiny surface that makes colours stand out.",
  Finishing: "Matte has less shine; gloss is shiny. Water-resistant labels suit bottles. Tell us how you will use the label so we can advise.",
  "Print sides": "Single-sided prints on one side of each sheet. Double-sided prints on both sides. Your page count is the number of printed pages, not sheets.",
};

export function PrintOptionHelp({ label }: { label: string }) {
  const text = EXPLANATIONS[label];
  if (!text) return null;
  return <Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`About ${label.toLowerCase()}`} title={`About ${label.toLowerCase()}`}><CircleHelp className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="max-w-[calc(100vw-2rem)] text-sm leading-relaxed">{text}</PopoverContent></Popover>;
}