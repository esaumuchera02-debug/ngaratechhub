import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bot, Send, X, Loader2, Headphones } from "lucide-react";
import { waLink } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { productsQuery, productSlug, type Product } from "@/lib/products";
import { cleanProductName } from "@/lib/shop-catalogue";
import { serviceBySlug } from "@/lib/services";
import { SERVICE_DETAILS, cardPrice } from "@/lib/service-details";
import { formatKES } from "@/lib/business";
import { getGuestShopOrderStatus } from "@/lib/order-tracking.functions";
import { getPrintOrderStatus } from "@/lib/print-orders.functions";

type ChatMessage = { role: "user" | "assistant"; content: string };

type Recommendation =
  | { kind: "product"; product: Product }
  | { kind: "service"; name: string; description: string; image: string; alt: string; slug: string; price?: number | undefined };

function recommendationFromReply(content: string, products: Product[]): Recommendation | null {
  const links = [...content.matchAll(/https?:\/\/[^\s<>()]+|\/(?:shop|services\/printing)\/[^\s<>()]+/gi)]
    .map((match) => match[0].replace(/[.,!?;:]+$/, ""));
  for (const raw of links) {
    try {
      const url = new URL(raw, "https://www.ngaratech.co.ke");
      if (url.origin !== "https://www.ngaratech.co.ke") continue;
      if (url.pathname.startsWith("/shop/")) {
        const slug = decodeURIComponent(url.pathname.slice(6).replace(/\/$/, ""));
        const product = products.find((item) => item.active && (productSlug(item) === slug || item.id === slug));
        if (product) return { kind: "product", product };
      }
      if (url.pathname.startsWith("/services/printing/")) {
        const slug = decodeURIComponent(url.pathname.slice(19).replace(/\/$/, ""));
        const service = serviceBySlug(slug);
        const detail = service ? SERVICE_DETAILS[service.name] : undefined;
        if (service) return {
          kind: "service", name: service.name, description: service.desc,
          image: service.img, alt: service.alt, slug,
          price: detail ? cardPrice(detail) : undefined,
        };
      }
    } catch { /* Ignore malformed or unrelated links. */ }
  }
  return null;
}

const SUGGESTIONS = [
  "Where is my order?",
  "What are your printing prices?",
  "Do you deliver around Nairobi?",
  "Help me choose a phone accessory",
];

export function AiCustomerSupportChat() {
  const [open, setOpen] = useState(false);
  const { data: products = [] } = useQuery(productsQuery);
  const path = useRouterState({ select: (s) => s.location.pathname });
  // On phones, sit above the floating WhatsApp button (see MobileActionBar),
  // which is higher on product pages and absent on cart, checkout and order pages.
  const hasWhatsApp = !(path.startsWith("/admin") || path === "/auth" || path === "/cart" || path.startsWith("/checkout") || path.startsWith("/services/printing/"));
  const mobileBottom = !hasWhatsApp ? "6rem" : path.startsWith("/shop/") ? "14rem" : "8.75rem";
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Hi! 👋 I’m Lulu, your Ngara Tech Hub assistant. I can help with printing, phone accessories, delivery and checkout. What can I help you with today?",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const unresolvedAttemptsRef = useRef(0);
  const humanHandoverHref = waLink(`Hello Ngara Tech Hub, I need help from a person. Please review this conversation so I do not have to repeat myself:\n\n${messages.slice(-8).map((message) => `${message.role === "user" ? "Customer" : "Lulu"}: ${message.content}`).join("\n\n")}`);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(value: string) {
    const content = value.trim();
    if (!content) return;
    const wantsHuman = /\b(human|person|agent|real person|talk to someone|speak to someone|customer service|call me)\b/i.test(content);
    const unresolved = /\b(not solved|not resolved|didn.t help|still stuck|same problem|not helpful|you are not helping)\b/i.test(content);
    if (wantsHuman) {
      const next = [...messages, { role: "user" as const, content }, { role: "assistant" as const, content: "Absolutely. You can speak to our team directly. I’ll include the recent chat so you don’t have to explain everything again." }];
      setMessages(next);
      setInput("");
      setError("");
      setLoading(false);
      window.open(waLink(`Hello Ngara Tech Hub, I need help from a person. Please review this conversation:\n\n${next.slice(-10).map((message) => `${message.role === "user" ? "Customer" : "Lulu"}: ${message.content}`).join("\n\n")}`), "_blank", "noopener,noreferrer");
      return;
    }
    if (loading) return;
    unresolvedAttemptsRef.current = unresolved ? unresolvedAttemptsRef.current + 1 : 0;
    if (unresolvedAttemptsRef.current >= 2) {
      const next = [...messages, { role: "user" as const, content }, { role: "assistant" as const, content: "I’m sorry this is taking too much effort. Let’s get a person to help, and I’ll pass along this conversation." }];
      setMessages(next);
      setInput("");
      setError("");
      window.open(waLink(`Hello Ngara Tech Hub, Lulu could not resolve my issue. Please review this conversation:\n\n${next.slice(-10).map((message) => `${message.role === "user" ? "Customer" : "Lulu"}: ${message.content}`).join("\n\n")}`), "_blank", "noopener,noreferrer");
      return;
    }
    const orderQuestion = /\b(where is my order|track my order|order status|check my order|my order status|has my order|is my order ready|ready for collection|has it been dispatched|order payment status)\b/i.test(content);
    const trackingUrlText = content.match(/https?:\/\/[^\s]+/i)?.[0]?.replace(/[),.!?]+$/, "");
    if (orderQuestion || trackingUrlText) {
      if (loading) return;
      setMessages((current) => [...current, { role: "user", content }]);
      setInput("");
      setError("");
      setLoading(true);
      void (async () => {
        try {
          if (!trackingUrlText) {
            setMessages((current) => [...current, { role: "assistant", content: "Absolutely — I can check that for you. For your privacy, please paste the secure tracking link from your Ngara Tech Hub order confirmation email. An order number, name or phone number alone isn't enough to access an order." }]);
            return;
          }
          const url = new URL(trackingUrlText);
          if (url.hostname !== "ngaratech.co.ke" && url.hostname !== "www.ngaratech.co.ke") throw new Error("Please use the secure tracking link from your Ngara Tech Hub confirmation email.");
          const printMatch = url.pathname.match(/^\/print\/track\/([^/]+)/);
          const shopMatch = url.pathname.match(/^\/track\/([^/]+)/);
          if (printMatch?.[1]) {
            const order = await getPrintOrderStatus({ data: { token: decodeURIComponent(printMatch[1]) } });
            if (!order) throw new Error("I couldn't verify that tracking link. Please use the original link from your confirmation email.");
            const status = (order.print_status ?? "pending").replace(/_/g, " ");
            const quote = order.quote_kes === null ? "" : "\nQuoted amount: KES " + Number(order.quote_kes).toLocaleString("en-KE");
            const deposit = Number(order.deposit_kes) > 0 ? "\nDeposit recorded: KES " + Number(order.deposit_kes).toLocaleString("en-KE") : "";
            setMessages((current) => [...current, { role: "assistant", content: "Here’s the latest update for print order " + order.print_reference + ":\n\n• Service: " + order.service + "\n• Status: " + status + quote + deposit + "\n\nThis is the latest status recorded in our order system." }]);
          } else if (shopMatch?.[1]) {
            const order = await getGuestShopOrderStatus({ data: { token: decodeURIComponent(shopMatch[1]) } });
            if (!order) throw new Error("I couldn't verify that tracking link. Please use the original link from your confirmation email.");
            const payment = order.paymentStatus === "success" ? "confirmed" : order.paymentStatus === "failed" ? "not completed" : "awaiting confirmation";
            const fulfilment = order.fulfilmentMethod === "delivery" ? "delivery" : "collection";
            const receipt = order.receiptNumber ? "\nM-PESA receipt: " + order.receiptNumber : "";
            setMessages((current) => [...current, { role: "assistant", content: "Here’s the latest update for order " + order.reference + ":\n\n• Order status: " + order.status.replace(/_/g, " ") + "\n• Payment: " + payment + "\n• Total: KES " + Number(order.amountKes).toLocaleString("en-KE") + "\n• Fulfilment: " + fulfilment + receipt + "\n\nThis is the latest status recorded in our order system." }]);
          } else {
            throw new Error("That doesn't look like a Ngara Tech Hub tracking link. Please paste the full link from your order confirmation email.");
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : "I couldn't retrieve that order right now.";
          setMessages((current) => [...current, { role: "assistant", content: message + " If you need help, tap Talk to a human and our team will assist." }]);
        } finally {
          setLoading(false);
        }
      })();
      return;
    }
    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/public/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const data = await response.json() as { reply?: string; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error || "Please try again.");
      setMessages((current) => [...current, { role: "assistant", content: data.reply! }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <div
      style={{ "--chat-bottom": `calc(${mobileBottom} + env(safe-area-inset-bottom))` } as CSSProperties}
      className={`fixed bottom-[var(--chat-bottom)] right-4 flex flex-col items-end gap-3 md:bottom-24 md:right-6 ${open ? "z-[61]" : "z-40"}`}
    >
      {open && (
        <section
          aria-label="Lulu, Ngara Tech Hub customer support"
          className="flex h-[min(620px,calc(100dvh-var(--chat-bottom)-4.5rem))] md:h-[min(620px,calc(100dvh-11.5rem))] w-[min(390px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-2xl"
        >
          <header className="flex items-center gap-3 border-b bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-foreground/15">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Lulu</p>
              <p className="text-xs text-primary-foreground/80">AI support · Usually replies instantly</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close Lulu chat" className="rounded-full p-2 transition hover:bg-primary-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-background p-4" aria-live="polite">
            <div className="mb-2 flex items-start gap-2 text-xs text-muted-foreground">
              <Headphones className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Ask about printing, accessories, delivery or checkout. To check an order, paste the private tracking link from your confirmation email.</span>
            </div>
            {messages.map((message, index) => {
              const recommendation = message.role === "assistant" ? recommendationFromReply(message.content, products) : null;
              return (
                <div key={index} className={`flex flex-col ${message.role === "user" ? "items-end" : "items-start"}`}>
                  <div className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border bg-card text-card-foreground"}`}>
                    {message.content}
                  </div>
                  {recommendation?.kind === "product" && (
                    <article className="mt-2 flex w-full max-w-[330px] gap-3 rounded-xl border bg-card p-2.5 shadow-sm">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                        {recommendation.product.image_url ? <img src={recommendation.product.image_url} alt={cleanProductName(recommendation.product.name)} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-[10px] text-muted-foreground">Product photo</div>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-semibold">{cleanProductName(recommendation.product.name)}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{recommendation.product.compatible_models?.length ? "For " + recommendation.product.compatible_models.slice(0, 2).join(", ") : "Check phone compatibility"}</p>
                        {recommendation.product.price !== null && recommendation.product.price > 0 && <span className="mt-1 inline-flex rounded-full bg-whatsapp/10 px-2 py-0.5 text-[11px] font-bold text-whatsapp">KES {recommendation.product.price.toLocaleString("en-KE")}</span>}
                        <Link to="/shop/$productId" params={{ productId: productSlug(recommendation.product) }} onClick={() => setOpen(false)} className="mt-2 flex min-h-8 items-center justify-center rounded-lg bg-primary px-2 text-center text-[11px] font-semibold text-primary-foreground hover:opacity-90">View &amp; Order Online</Link>
                      </div>
                    </article>
                  )}
                  {recommendation?.kind === "service" && (
                    <article className="mt-2 flex w-full max-w-[330px] gap-3 rounded-xl border bg-card p-2.5 shadow-sm">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted"><img src={recommendation.image} alt={recommendation.alt} loading="lazy" className="h-full w-full object-cover" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-semibold">{recommendation.name}</p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{recommendation.description}</p>
                        {recommendation.price !== undefined && <span className="mt-1 inline-flex rounded-full bg-whatsapp/10 px-2 py-0.5 text-[11px] font-bold text-whatsapp">From {formatKES(recommendation.price)}</span>}
                        <Link to="/services/printing/$slug" params={{ slug: recommendation.slug }} onClick={() => setOpen(false)} className="mt-2 flex min-h-8 items-center justify-center rounded-lg bg-primary px-2 text-center text-[11px] font-semibold text-primary-foreground hover:opacity-90">Calculate Price &amp; Order</Link>
                      </div>
                    </article>
                  )}
                </div>
              );
            })}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border bg-card px-3.5 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
                </div>
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                {error} <a className="font-semibold underline" href={waLink("Hello, I need help from Ngara Tech Hub.")} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
              </div>
            )}
            {messages.length === 1 && !loading && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((suggestion) => (
                  <button key={suggestion} type="button" onClick={() => void sendMessage(suggestion)} className="rounded-full border bg-card px-3 py-2 text-left text-xs font-medium transition hover:border-primary hover:bg-accent">
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t bg-card p-3">
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your message…"
              aria-label="Your message"
              maxLength={1200}
              disabled={loading}
              className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />
            <Button type="submit" size="icon" className="h-11 w-11 shrink-0 rounded-full" disabled={!input.trim() || loading} aria-label="Send message">
              <Send className="h-4 w-4" />
            </Button>
          </form>
          <div className="border-t bg-card p-3">
            <a href={humanHandoverHref} target="_blank" rel="noreferrer" className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 text-sm font-semibold text-foreground transition hover:bg-primary/10">
              <Headphones className="h-4 w-4" /> Talk to a human
            </a>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">AI can make mistakes. A person can help with order-specific or unresolved issues.</p>
          </div>
        </section>
      )}

      <Button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close Lulu chat" : "Chat with Lulu"}
        aria-expanded={open}
        className="h-11 w-11 rounded-full p-0 shadow-xl md:h-14 md:w-auto md:px-5"
      >
        {open ? <X className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
        <span className="hidden md:inline">{open ? "Close" : "Ask us"}</span>
      </Button>
    </div>
  );
}
