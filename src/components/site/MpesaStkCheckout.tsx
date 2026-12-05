import { useState } from "react";
import { Loader2, Smartphone, CircleCheck, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initiateMpesaCheckout, getMpesaOrderStatus } from "@/lib/mpesa.functions";
import type { CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { useCart } from "@/lib/cart";

type CheckoutState = { orderId: string; amountKes: number } | null;

export function MpesaStkCheckout({ items }: { items: CartItem[] }) {
  const { clear } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [order, setOrder] = useState<CheckoutState>(null);
  const [message, setMessage] = useState("");

  const eligible = items.length > 0 && items.every((item) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.id)
    && item.price != null && !item.pending?.length
  );

  if (!eligible) return null;

  const startPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result = await initiateMpesaCheckout({
        data: {
          customerName: name,
          customerEmail: email,
          phone,
          items: items.map(({ id, qty }) => ({ id, qty })),
        },
      });
      setOrder({ orderId: result.orderId, amountKes: result.amountKes });
      setMessage("STK Push sent. Check your phone and enter your M-PESA PIN to approve the payment.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't start the payment. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async () => {
    if (!order) return;
    setChecking(true);
    setMessage("");
    try {
      const result = await getMpesaOrderStatus({ data: { orderId: order.orderId } });
      if (result.status === "paid") {
        setMessage("Payment confirmed. Thank you! Your order is paid.");
        clear();
      } else if (result.status === "payment_failed") {
        setMessage("The payment was not completed. You can try again or contact us on WhatsApp.");
        setOrder(null);
      } else {
        setMessage("We haven't received payment confirmation yet. Approve the STK prompt, then check again.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to check payment status.");
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Pay with M-PESA STK Push">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Pay by M-PESA STK Push</h3>
      </div>
      {order ? (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-muted-foreground">Order amount: <strong className="text-foreground">{formatKES(order.amountKes)}</strong></p>
          <p className="text-sm" aria-live="polite">{message}</p>
          <Button type="button" onClick={() => void checkStatus()} disabled={checking} className="w-full">
            {checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CircleCheck className="mr-2 h-4 w-4" />}
            Check payment status
          </Button>
          <p className="text-xs text-muted-foreground">Do not pay again while this request is pending.</p>
        </div>
      ) : (
        <form onSubmit={startPayment} className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="mpesa-customer-name">Your name</Label>
            <Input id="mpesa-customer-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mpesa-customer-email">Email (optional)</Label>
            <Input id="mpesa-customer-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mpesa-customer-phone">M-PESA phone number</Label>
            <Input id="mpesa-customer-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="07XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
            {busy ? "Sending STK Push…" : "Request M-PESA payment"}
          </Button>
          <p className="text-xs text-muted-foreground">Your payment is confirmed only after Safaricom sends a successful callback. Product prices are rechecked before payment.</p>
        </form>
      )}
    </section>
  );
}
