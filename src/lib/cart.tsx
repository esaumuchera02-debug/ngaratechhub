import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { triggerHaptic } from "@/lib/haptics";
import { orderDetails, quoteOrder, SERVICE_DETAILS, type OrderState } from "@/lib/service-details";

export type CartLine = { label: string; amount?: number | undefined };
export type CartPrintAttachment = { path: string; name: string; size: number; type: string };

export type CartItem = {
  id: string;
  /** Stable database product ID used for online checkout, even when a configured variant has a custom cart-line ID. */
  productId?: string | undefined;
  name: string;
  price: number | null;
  qty: number;
  /** Configured printing order: chosen options shown in the cart and WhatsApp message. */
  details?: string[] | undefined;
  /** Parts of the price still to be confirmed on WhatsApp. */
  pending?: string[] | undefined;
  /** Price breakdown of one configured order (from quoteOrder), shown on the cart page. */
  lines?: CartLine[] | undefined;
  /** Structured printing selections; server recalculates the quote before accepting payment. */
  printOrder?: {
    serviceKey: string;
    state: OrderState;
    attachments?: CartPrintAttachment[];
    uploadFolder?: string;
    uploadToken?: string;
    bulkJob?: { documents: { pages: number; copies: number }[]; colour: "bw" | "colour"; paper: "white80" | "cream80" | "white100" | "glossy150"; binding: "none" | "tape" | "thread" | "spiral"; sides: "single" | "double" };
  } | undefined;
};

type CartCtx = {
  items: CartItem[];
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  count: number;
  total: number;
  open: boolean;
  setOpen: (o: boolean) => void;
  /** Id of the item most recently added (highlighted on the cart page). */
  lastAddedId: string | null;
  /** True once the saved cart has been read from this browser. */
  ready: boolean;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "nth-cart";

/**
 * Rebuild saved configured-print quotes from the current canonical service pricing.
 * This prevents an older browser cart snapshot from keeping an obsolete "price to
 * confirm" flag after a service's price/specification has since been configured.
 * BulkCalculator lines carry their own structured bulkJob quote and are left intact.
 */
export function refreshConfiguredPrintItem(item: CartItem): CartItem {
  const configured = item.printOrder;
  if (!configured || configured.bulkJob) return item;
  const detail = SERVICE_DETAILS[configured.serviceKey];
  if (!detail) return item;

  const quote = quoteOrder(detail, configured.state);
  return {
    ...item,
    price: quote.pending.length ? null : quote.total,
    pending: quote.pending.length ? quote.pending : undefined,
    lines: quote.lines,
    details: orderDetails(detail, configured.state),
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as CartItem[];
        const refreshed = Array.isArray(saved) ? saved.map(refreshConfiguredPrintItem) : [];
        // Merge with anything added before storage finished loading.
        setItems((prev) => [...refreshed.filter((s) => !prev.some((p) => p.id === s.id)), ...prev]);
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const add: CartCtx["add"] = (item, qty = 1) => {
    triggerHaptic("success");
    setLastAddedId(item.id);
    setOpen(true);
    setItems((prev) => {
      const ex = prev.find((p) => p.id === item.id);
      if (ex) return prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + qty } : p));
      return [...prev, { ...item, qty }];
    });
  };
  const setQty = (id: string, qty: number) => {
    triggerHaptic(qty <= 0 ? "warning" : "tap");
    setItems((prev) => (qty <= 0 ? prev.filter((p) => p.id !== id) : prev.map((p) => (p.id === id ? { ...p, qty } : p))));
  };
  const remove = (id: string) => {
    triggerHaptic("tap");
    setItems((prev) => prev.filter((p) => p.id !== id));
  };
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = cartTotal(items);

  return (
    <Ctx.Provider value={{ items, add, setQty, remove, clear, count, total, open, setOpen, lastAddedId, ready: loaded }}>{children}</Ctx.Provider>
  );
}

const EMPTY_CART_CONTEXT: CartCtx = {
  items: [],
  add: () => {
    if (import.meta.env.DEV) console.warn("[cart] add() was called outside CartProvider; this update was ignored.");
  },
  setQty: () => {
    if (import.meta.env.DEV) console.warn("[cart] setQty() was called outside CartProvider; this update was ignored.");
  },
  remove: () => {
    if (import.meta.env.DEV) console.warn("[cart] remove() was called outside CartProvider; this update was ignored.");
  },
  clear: () => {
    if (import.meta.env.DEV) console.warn("[cart] clear() was called outside CartProvider; this update was ignored.");
  },
  count: 0,
  total: 0,
  open: false,
  setOpen: () => {
    if (import.meta.env.DEV) console.warn("[cart] setOpen() was called outside CartProvider; this update was ignored.");
  },
  lastAddedId: null,
  ready: true,
};

export function useCart() {
  const c = useContext(Ctx);
  if (c) return c;

  // Keep navigation and other non-critical UI alive if a provider boundary is
  // briefly unavailable during development hot replacement or an unexpected
  // render path. The fallback intentionally cannot mutate or persist a cart.
  if (import.meta.env.DEV) {
    console.warn("[cart] CartProvider is unavailable; rendering with an empty read-only cart fallback.");
  }
  return EMPTY_CART_CONTEXT;
}

export const cartTotal = (items: CartItem[]) => items.reduce((s, i) => s + (i.price ?? 0) * i.qty, 0);

export function cartWhatsAppMessage(items: CartItem[]) {
  const lines = items.map((i) =>
    [
      `• ${i.name} x${i.qty}${i.price != null ? ` — KES ${(i.price * i.qty).toLocaleString("en-KE")}` : ""}`,
      ...(i.details ?? []).map((d) => `   - ${d}`),
      i.pending?.length ? `   - To confirm: ${i.pending.join(", ")}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  );
  const total = cartTotal(items);
  const pending = items.some((i) => i.price == null || i.pending?.length);
  const totalLabel = pending
    ? "Estimated priced subtotal (items awaiting confirmation are excluded)"
    : "Estimated total";
  return `Hello Ngara Tech Hub, I'd like to order:\n${lines.join("\n")}\n\n${totalLabel}: KES ${total.toLocaleString("en-KE")}${pending ? "\nSome item prices or specifications still need confirmation. Please confirm the final order total before payment." : ""}`;
}

/* ---------------- Order again ---------------- */

export type PastOrder = { at: number; items: CartItem[] };
export const HISTORY_KEY = "nth-order-history";
const HISTORY_MAX = 5;

/** Orders this visitor sent on WhatsApp from this browser, newest first. */
export function readOrderHistory(): PastOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const list = raw ? (JSON.parse(raw) as PastOrder[]) : [];
    return Array.isArray(list) ? list.filter((o) => Array.isArray(o.items) && o.items.length) : [];
  } catch {
    return [];
  }
}

/** Remember a sent order (last 5) in this browser — skipped when the visitor declined cookies. */
export function saveOrderToHistory(items: CartItem[], declined: boolean) {
  if (typeof window === "undefined" || declined || !items.length) return;
  try {
    const next = [{ at: Date.now(), items }, ...readOrderHistory()].slice(0, HISTORY_MAX);
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
}

/** Fresh cart copies of a past order's items (new ids, same kind prefix). */
export const reorderItems = (o: PastOrder, now = Date.now()) =>
  o.items.map((i, n) => ({ ...i, id: `${i.id}-again-${now}-${n}` }));
