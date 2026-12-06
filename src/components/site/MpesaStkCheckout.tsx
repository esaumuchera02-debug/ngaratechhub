import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2, Smartphone, CircleCheck, CircleX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initiateMpesaCheckout, getMpesaOrderStatus } from "@/lib/mpesa.functions";
import type { CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { useCart } from "@/lib/cart";

type CheckoutState = { orderId: string; checkoutRequestId: string; amountKes: number } | null;
type PaymentState = "idle" | "pending" | "paid" | "failed" | "cancelled";

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;

export function MpesaStkCheckout({ items }: { items: CartItem[] }) {
  const { clear } = useCart();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [order, setOrder] = useState<CheckoutState>(null);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [message, setMessage] = useState("");

  const applyOrderStatus = useCallback((status: string) => {
    if (status === "paid") {
      setPaymentState("paid");
      setMessage("Payment confirmed by Safaricom. Thank you — your order is paid.");
    } else if (status === "cancelled") {
      setPaymentState("cancelled");
      setMessage("You cancelled the M-PESA request. No payment was confirmed; you can start again.");
    } else if (status === "payment_failed") {
      setPaymentState("failed");
      setMessage("The payment was not completed. You can try again or contact us on WhatsApp.");
    } else {
      setMessage("We haven't received payment confirmation yet. Keep this page open while we check automatically.");
    }
  }, []);

  useEffect(() => {
    if (!order || paymentState !== "pending") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let polls = 0;

    const poll = async () => {
      if (!active) return;
      setChecking(true);
      try {
        const result = await getMpesaOrderStatus({
          data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId },
        });
        if (!active) return;
        if (result.status !== "pending_payment") {
          applyOrderStatus(result.status);
          return;
        }
        polls += 1;
        if (polls >= MAX_POLLS) {
          setMessage("Safaricom has not confirmed the payment yet. Do not pay again; use Check payment status later or contact us on WhatsApp.");
          return;
        }
        timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } catch {
        if (!active) return;
        polls += 1;
        if (polls >= MAX_POLLS) {
          setMessage("Automatic status checks have stopped. Use Check payment status or contact us on WhatsApp before trying another payment.");
        } else {
          timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
        }
      } finally {
        if (active) setChecking(false);
      }
    };

    timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [applyOrderStatus, order, paymentState]);

  const eligible = items.length > 0 && items.every((item) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.id)
    && item.price != null && !item.pending?.length
  );

  if (!eligible) return null;

  const startPayment = async (event: FormEvent<HTMLFormElement>) => {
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
      setOrder({ orderId: result.orderId, checkoutRequestId: result.checkoutRequestId, amountKes: result.amountKes });
      setPaymentState("pending");
      setMessage("STK Push sent. Check your phone and enter your M-PESA PIN to approve the payment.");
    } catch (error) {
      setPaymentState("idle");
      setMessage(error instanceof Error ? error.message : "We couldn't start the payment. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const checkStatus = async () => {
    if (!order) return;
    setChecking(true);
    try {
      const result = await getMpesaOrderStatus({
        data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId },
      });
      applyOrderStatus(result.status);
    } catch {
      setMessage("Unable to check payment status right now. Please try again shortly; do not start another payment yet.");
    } finally {
      setChecking(false);
    }
  };

  const resetPayment = () => {
    setOrder(null);
    setPaymentState("idle");
    setMessage("");
  };

  return (
    <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Pay with M-PESA STK Push">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Pay by M-PESA STK Push</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Sandbox checkout — no live payment is enabled.</p>
      {order ? (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-muted-foreground">Order amount: <strong className="text-foreground">{formatKES(order.amountKes)}</strong></p>
          <p className="text-sm" aria-live="polite">{message}</p>
          {paymentState === "pending" && (
            <>
              <Button type="button" onClick={() => void checkStatus()} disabled={checking} className="w-full">
                {checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CircleCheck className="mr-2 h-4 w-4" />}
                {checking ? "Checking payment…" : "Check payment status"}
              </Button>
              <p className="text-xs text-muted-foreground">Checking automatically every few seconds for up to 60 seconds. Do not pay again while this request is pending.</p>
            </>
          )}
          {paymentState === "paid" && (
            <Button type="button" onClick={clear} className="w-full"><CircleCheck className="mr-2 h-4 w-4" /> Clear paid cart</Button>
          )}
          {(paymentState === "failed" || paymentState === "cancelled") && (
            <Button type="button" variant="outline" onClick={resetPayment} className="w-full"><CircleX className="mr-2 h-4 w-4" /> Start a new payment</Button>
          )}
        </div>
      ) : (
        <form onSubmit={startPayment} className="mt-3 space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="mpesa-customer-name">Your name</Label>
            <Input id="mpesa-customer-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mpesa-customer-email">Email (optional)</Label>
            <Input id="mpesa-customer-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={255} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mpesa-customer-phone">M-PESA phone number</Label>
            <Input id="mpesa-customer-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="07XX XXX XXX" value={phone} onChange={(event) => setPhone(event.target.value)} required />
          </div>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
            {busy ? "Sending STK Push…" : "Request sandbox payment"}
          </Button>
          <p className="text-xs text-muted-foreground">Your order is marked paid only after Safaricom confirms a successful payment. Product prices are rechecked before payment.</p>
        </form>
      )}
    </section>
  );
}
