import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type PrintAdvice = { service: string; options: string[]; reason: string; questions: string[] };

const Input = z.object({
  need: z.string().trim().min(5).max(800),
  quantity: z.string().trim().max(60).optional(),
  colour: z.enum(["Not sure", "Black & white", "Colour"]).optional(),
});

// Rule-based matcher: public, no paid AI calls, never mentions prices or turnaround.
const RULES: Array<{ service: string; words: RegExp; options: string[]; reason: string; questions: string[] }> = [
  { service: "Campaign Posters", words: /campaign|election|candidate|party|vote|politic/i, options: ["Colour", "Standard printing paper"], reason: "Campaign printing covers posters, flyers and stickers for candidates and teams.", questions: ["What sizes and items do you need?"] },
  { service: "Water Bottle Labels", words: /bottle|water[- ]?resist|waterproof/i, options: ["Water-resistant label material", "Colour"], reason: "Water-resistant labels hold up on bottled products.", questions: ["What size should each label be?"] },
  { service: "Stickers & Labels", words: /sticker|label/i, options: ["Sticker / label material", "Colour"], reason: "Custom stickers and labels can be cut to any shape and size.", questions: ["What size and shape do you need?"] },
  { service: "Business Cards", words: /business card|\bcards?\b/i, options: ["Quality card stock", "Single-sided or double-sided (to confirm)"], reason: "Business cards are printed on quality card stock.", questions: ["Do you already have a design?"] },
  { service: "Posters & Flyers", words: /poster|flyer|leaflet|event|promo|brochure/i, options: ["Colour", "Standard printing paper"], reason: "Posters and flyers suit events, promotions and announcements.", questions: ["What size do you need?"] },
  { service: "Graphic Design", words: /logo|design|artwork/i, options: ["Colour"], reason: "Our design help can prepare print-ready artwork for you.", questions: ["What should the design include?"] },
  { service: "Custom Branding", words: /brand|company|corporate|letterhead|envelope/i, options: ["Colour", "Standard printing paper"], reason: "Branded materials keep your business consistent.", questions: ["Which items do you need branded?"] },
  { service: "Photocopying", words: /photocop|copy|copies/i, options: ["Black & white"], reason: "Photocopying handles single or bulk copies.", questions: ["How many pages and copies?"] },
  { service: "Bulk Printing & Photocopying", words: /bulk|notes|assignment|report|manual|past paper|handout|\b\d{3,}\b/i, options: ["Black & white", "Standard printing paper", "Single-sided or double-sided (to confirm)"], reason: "Bulk printing suits large runs of documents.", questions: ["How many pages and copies?"] },
];

export const recommendPrinting = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<{ advice: PrintAdvice | null; error: string | null }> => {
    const text = `${data.need} ${data.quantity ?? ""}`;
    const rule = RULES.find((r) => r.words.test(text));
    const advice: PrintAdvice = rule
      ? { service: rule.service, options: [...rule.options], reason: rule.reason, questions: [...rule.questions] }
      : { service: "Document Printing", options: ["Standard printing paper"], reason: "Document printing is the closest match for what you described.", questions: ["Could you tell us the size and number of pages?"] };
    if (data.colour === "Colour" || data.colour === "Black & white") {
      advice.options = [data.colour, ...advice.options.filter((o) => o !== "Colour" && o !== "Black & white")].slice(0, 3);
    }
    return { advice, error: null };
  });
