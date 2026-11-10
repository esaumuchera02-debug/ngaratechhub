import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type CartLine = { label: string; amount?: number | undefined };

export type CartItem = {
  id: string;
  name: string;
  price: number | null;
  qty: number;
  /** Configured printing order: chosen options shown in the cart and WhatsApp message. */
  details?: string[] | undefined;
  /** Parts of the price still to be confirmed on WhatsApp. */
  pending?: string[] | undefined;
  /** Price breakdown of one configured order (from quoteOrder), shown on the cart page. */
  lines?: CartLine[] | undefined;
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
        // Merge with anything added before storage finished loading.
        setItems((prev) => [...saved.filter((s) => !prev.some((p) => p.id === s.id)), ...prev]);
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
    setLastAddedId(item.id);
    setItems((prev) => {
      const ex = prev.find((p) => p.id === item.id);
      if (ex) return prev.map((p) => (p.id === item.id ? { ...p, qty: p.qty + qty } : p));
      return [...prev, { ...item, qty }];
    });
  };
  const setQty = (id: string, qty: number) =>
    setItems((prev) => (qty <= 0 ? prev.filter((p) => p.id !== id) : prev.map((p) => (p.id === id ? { ...p, qty } : p))));
  const remove = (id: string) => setItems((prev) => prev.filter((p) => p.id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = cartTotal(items);

  return (
    <Ctx.Provider value={{ items, add, setQty, remove, clear, count, total, open, setOpen, lastAddedId, ready: loaded }}>{children}</Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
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
  return `Hello Ngara Tech Hub, I'd like to order:\n${lines.join("\n")}\n\nEstimated total: KES ${total.toLocaleString("en-KE")}${pending ? "\nPlease confirm the final price." : ""}`;
}
