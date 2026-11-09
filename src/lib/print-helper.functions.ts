import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type PrintAdvice = { service: string; options: string[]; reason: string; questions: string[] };

const Input = z.object({
  need: z.string().trim().min(5).max(800),
  quantity: z.string().trim().max(60).optional(),
  colour: z.enum(["Not sure", "Black & white", "Colour"]).optional(),
});

const PRICE = /(ksh|kes|shillings?|\/=|\bprice\b.*\d|\d+\s*(bob|sh)\b)|\b(same[- ]day|within \d+|in \d+ (hours?|minutes?|days?)|\d+\s*(hrs?|hours?|minutes?|mins?|days?))\b/i;

export const recommendPrinting = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }): Promise<{ advice: PrintAdvice | null; error: string | null }> => {
    const { PRINTING, CAMPAIGN } = await import("./services");
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const names = [...PRINTING, ...CAMPAIGN].map((s) => s.name);
    const catalog = [...PRINTING, ...CAMPAIGN].map((s) => `- ${s.name}: ${s.desc}`).join("\n");
    const OPTIONS = ["Black & white", "Colour", "Standard printing paper", "Quality card stock", "Sticker / label material", "Water-resistant label material", "Single-sided or double-sided (to confirm)"];
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: `You help customers of Ngara Tech Hub, a print shop in Ngara, Nairobi, pick a service.
Choose exactly ONE service from this list (use the exact name):
${catalog}
Choose 1-3 options ONLY from: ${OPTIONS.join("; ")}.
NEVER mention prices, costs, discounts, turnaround times, delivery or any service not listed. If nothing fits, choose the closest service and ask a question.
Return "reason" (one short friendly sentence) and up to 2 short "questions" the shop may need answered (e.g. size, sides, deadline the customer has).`,
        input: `Customer need: ${data.need}\nQuantity: ${data.quantity || "not given"}\nColour: ${data.colour || "not given"}`,
        text: { format: { type: "json_schema", name: "advice", strict: true, schema: {
          type: "object", additionalProperties: false, required: ["service", "options", "reason", "questions"],
          properties: {
            service: { type: "string", enum: names },
            options: { type: "array", items: { type: "string", enum: OPTIONS } },
            reason: { type: "string" },
            questions: { type: "array", items: { type: "string" } },
          },
        } } },
      });
      let text = "";
      for (const item of (res as { output?: Array<{ type: string; content?: Array<{ type: string; text?: string }> }> }).output ?? []) {
        if (item.type === "message") for (const c of item.content ?? []) if (c.type === "output_text") text += c.text ?? "";
      }
      const parsed = JSON.parse(text) as PrintAdvice;
      if (!names.includes(parsed.service)) return { advice: null, error: "Couldn't match a service. Please describe your job a little more." };
      parsed.options = parsed.options.filter((o) => OPTIONS.includes(o)).slice(0, 3);
      parsed.questions = parsed.questions.filter((q) => !PRICE.test(q)).slice(0, 2);
      if (PRICE.test(parsed.reason)) parsed.reason = "This service is the best match for what you described.";
      return { advice: parsed, error: null };
    } catch (e) {
      if (e instanceof GatewayError) console.error("print helper gateway error", e.code, e.ids);
      else console.error("print helper error", e);
      return { advice: null, error: "The helper is unavailable right now. Please message us on WhatsApp directly." };
    }
  });
