import { createServerFn } from "@tanstack/react-start";
import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PRINTING } from "@/lib/services";
import { BUSINESS } from "@/lib/business";
import { containsPrice, isPrintingEnquiry } from "@/lib/enquiry-reply";

export const draftEnquiryReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (typeof input?.id !== "string" || input.id.length > 64) throw new Error("Invalid enquiry");
    return input;
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");

    const { data: q, error } = await context.supabase
      .from("enquiries").select("name,service,message,kind").eq("id", data.id).single();
    if (error || !q) throw new Error("Enquiry not found");
    if (!isPrintingEnquiry(q.service)) throw new Error("Drafts are only for printing enquiries");

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { draft: "", error: "AI is not configured." };

    const services = PRINTING.map((s) => `- ${s.name}: ${s.desc}`).join("\n");
    const instructions = `You write short, warm, professional WhatsApp/email replies for ${BUSINESS.name}, a print and phone-accessories shop in ${BUSINESS.location}.
Only mention services from this list:
${services}
Rules:
- NEVER state, estimate or guess any price, amount, discount or currency figure. If the customer asks about cost, say we'll confirm the exact price once we know the details.
- Never promise turnaround times or stock you were not told about.
- Ask for any missing details needed to quote (quantity, size, paper/material, colour, artwork/design files, deadline).
- Invite them to reply or visit us in Ngara. Sign off as "${BUSINESS.name}".
- Under 120 words, plain text, no markdown.`;

    try {
      const provider = createOpenAI({
        baseURL: "https://ai.gateway.lovable.dev/v1",
        apiKey,
        headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
      });
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        instructions,
        messages: [{ role: "user", content: `Customer name: ${q.name}\nService: ${q.service}\nTheir message:\n${q.message}` }],
        maxRetries: 0,
        providerOptions: {
          openai: { store: false, forceReasoning: true, reasoningEffort: "low", include: ["reasoning.encrypted_content"] },
        },
      });
      const draft = (await result.text).trim();
      if (!draft) return { draft: "", error: "The AI returned no draft. Try again later." };
      return { draft, error: containsPrice(draft) ? "This draft mentions a price — please remove it before sending." : null };
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      console.error("draftEnquiryReply failed", status, e);
      const msg = status === 402 ? "AI credits have run out." : status === 429 ? "Too many requests — try again in a minute." : "Couldn't create a draft right now.";
      return { draft: "", error: msg };
    }
  });
