import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, Send, Sparkles, X, Loader2, Headphones } from "lucide-react";
import { BUSINESS, waLink } from "@/lib/business";
import { Button } from "@/components/ui/button";

type ChatMessage = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "What are your printing prices?",
  "Do you deliver around Nairobi?",
  "Help me choose a phone accessory",
];

export function AiCustomerSupportChat() {
  const [open, setOpen] = useState(false);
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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  async function sendMessage(value: string) {
    const content = value.trim();
    if (!content || loading) return;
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
              <Sparkles className="h-5 w-5" />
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
              <span>Ask about printing, accessories, delivery or checkout. For order-specific help, contact our team directly.</span>
            </div>
            {messages.map((message, index) => (
              <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border bg-card text-card-foreground"}`}>
                  {message.content}
                </div>
              </div>
            ))}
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
          <div className="border-t bg-card px-4 pb-2 text-center text-[10px] text-muted-foreground">
            AI can make mistakes. Need a person? <a href={waLink("Hello, I need help from Ngara Tech Hub.")} target="_blank" rel="noreferrer" className="font-semibold underline">{BUSINESS.phoneDisplay}</a>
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
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span className="hidden md:inline">{open ? "Close" : "Ask us"}</span>
      </Button>
    </div>
  );
}
