import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Smartphone, CircleCheck, Store, Truck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initiateMpesaCheckout, retryMpesaOrderPayment, getMpesaOrderStatus, sendCheckoutEmailCode, verifyCheckoutEmailCode, authorizeLoyaltyRedemption } from "@/lib/mpesa.functions";
import type { CartItem } from "@/lib/cart";
import { cartWhatsAppMessage } from "@/lib/cart";
import { formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import { DELIVERY_AREAS, calculateDeliveryFee, getDeliveryArea } from "@/lib/delivery-rates";
import { supabase } from "@/integrations/supabase/client";

type CheckoutState = { orderId: string; checkoutRequestId: string; retryToken: string; amountKes: number; deliveryFeeKes: number; deliveryFeeWaived: boolean; discountKes: number; loyaltyPointsRedeemed: number; distanceKm: number | null; phone: string } | null;
type PaymentState = "idle" | "pending" | "paid" | "failed" | "cancelled";
type Fulfilment = "pickup" | "delivery";

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;
const PRODUCT_UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;
const cartProductId = (item: CartItem) => item.productId ?? item.id.match(PRODUCT_UUID)?.[0] ?? null;

export function MpesaStkCheckout({ items }: { items: CartItem[] }) {
  const { clear } = useCart();
  const sendEmailCode = useServerFn(sendCheckoutEmailCode);
  const verifyEmailCode = useServerFn(verifyCheckoutEmailCode);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [checkoutSessionId, setCheckoutSessionId] = useState("");
  const [requestFirstOrderDiscount, setRequestFirstOrderDiscount] = useState(false);
  const [firstOrderDiscountUnavailable, setFirstOrderDiscountUnavailable] = useState(false);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState("0");
  const [emailCode, setEmailCode] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const initialPrintDelivery = items.find((item) => item.printOrder?.state.zone);
  const [fulfilment, setFulfilment] = useState<Fulfilment>(() => initialPrintDelivery ? "delivery" : "pickup");
  const [deliveryStreet, setDeliveryStreet] = useState("");
  const [deliveryDirections, setDeliveryDirections] = useState("");
  const [deliveryZone, setDeliveryZone] = useState(() => initialPrintDelivery?.printOrder?.state.zone ?? "");
  const [deliveryTown, setDeliveryTown] = useState(() => initialPrintDelivery?.printOrder?.state.deliveryTown ?? "");
  const [deliveryCourier, setDeliveryCourier] = useState(() => initialPrintDelivery?.printOrder?.state.deliveryCourier ?? "");
  const [etimsRequested, setEtimsRequested] = useState(false);
  const [etimsCompanyName, setEtimsCompanyName] = useState("");
  const [etimsKraPin, setEtimsKraPin] = useState("");
  const deliveryAddress = deliveryStreet.trim()
    ? `Specific place: ${deliveryStreet.trim()}${deliveryDirections.trim() ? `; Extra directions: ${deliveryDirections.trim()}` : ""}`
    : "";
  const isUpcountryDelivery = deliveryZone === "outside-nairobi";
  const deliveryComplete = fulfilment !== "delivery" || (!!deliveryZone && (isUpcountryDelivery ? deliveryTown.trim().length >= 2 && deliveryCourier.trim().length >= 2 : deliveryAddress.length >= 5));
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [order, setOrder] = useState<CheckoutState>(null);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [message, setMessage] = useState("");
  // State disables controls for feedback; refs close the same-tick double-click race.
  const emailRequestInFlight = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ngara_welcome_contact_v1");
      if (!saved) return;
      const contact = JSON.parse(saved) as { firstName?: string; email?: string; phone?: string };
      if (contact.firstName) setName((current) => current || contact.firstName!.slice(0, 100));
      if (contact.email) setEmail((current) => current || contact.email!.slice(0, 255));
      if (contact.phone) setPhone((current) => current || contact.phone!.slice(0, 20));
    } catch {
      // Ignore malformed or unavailable browser storage; customers can enter details manually.
    }
  }, []);

  useEffect(() => {
    try {
      let sessionId = window.sessionStorage.getItem("nth-checkout-session");
      if (!sessionId || !/^[0-9a-f-]{36}$/i.test(sessionId)) {
        sessionId = window.crypto.randomUUID();
        window.sessionStorage.setItem("nth-checkout-session", sessionId);
      }
      setCheckoutSessionId(sessionId);
    } catch {
      setCheckoutSessionId(window.crypto.randomUUID());
    }
  }, []);

  const applyOrderStatus = useCallback((status: string, resultCode?: number | string | null, resultDescription?: string | null) => {
    if (status === "paid") {
      setPaymentState("paid");
      setMessage("Payment confirmed by Safaricom. Thank you — your order is paid.");
    } else if (status === "cancelled") {
      setPaymentState("cancelled");
      setMessage("M-PESA prompt was cancelled on your phone. No funds were deducted.");
    } else if (status === "payment_failed") {
      setPaymentState("failed");
      setMessage(Number(resultCode) === 1037 || Number(resultCode) === 2001 ? "The prompt timed out before your PIN was entered. Make sure your phone screen is unlocked, then send a fresh prompt." : resultDescription || "The payment was not completed. You can send a fresh M-PESA prompt.");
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
        const result = await getMpesaOrderStatus({ data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId, retryToken: order.retryToken } });
        if (!active) return;
        if (result.status !== "pending_payment") { applyOrderStatus(result.status, result.resultCode, result.resultDescription); return; }
        polls += 1;
        if (polls >= MAX_POLLS) {
          setMessage("Safaricom has not confirmed the payment yet. Do not pay again; use Check payment status later or contact us on WhatsApp.");
          return;
        }
        timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } catch {
        if (!active) return;
        polls += 1;
        if (polls >= MAX_POLLS) setMessage("Automatic status checks have stopped. Use Check payment status or contact us on WhatsApp before trying another payment.");
        else timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } finally { if (active) setChecking(false); }
    };
    timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [applyOrderStatus, order, paymentState]);

  const merchandiseSubtotal = items.reduce((sum, item) => sum + (item.price ?? 0) * item.qty, 0);
  const estimatedFirstOrderDiscountKes =
    requestFirstOrderDiscount && emailVerified && !firstOrderDiscountUnavailable
      ? Math.round(Math.round(merchandiseSubtotal) * 0.05)
      : 0;
  const amountNeedsServerValidation =
    redeemLoyalty || (requestFirstOrderDiscount && !emailVerified);
  const hasPrinting = items.some((item) => !!item.printOrder || item.id.startsWith("svc-"));
  const qualifiesForFreeNairobiDelivery = !hasPrinting && merchandiseSubtotal >= 10_000 && getDeliveryArea(deliveryZone)?.nairobi === true;
  const selectedDeliveryRate = calculateDeliveryFee(deliveryZone);
  const selectedDeliveryArea = getDeliveryArea(deliveryZone);
  const estimatedAmountAfterFirstOrderDiscount = Math.max(
    0,
    Math.round(merchandiseSubtotal) - estimatedFirstOrderDiscountKes +
      (fulfilment === "delivery" && !qualifiesForFreeNairobiDelivery ? (calculateDeliveryFee(deliveryZone)?.feeKes ?? 0) : 0),
  );
  const hasAccessories = items.some((item) => !item.printOrder && !item.id.startsWith("svc-"));
  const mixedCart = hasPrinting && hasAccessories;
  const eligible = items.length > 0 && !mixedCart && items.every((item) =>
    (item.printOrder || cartProductId(item) !== null) && item.price != null && !item.pending?.length
  );
  if (!eligible) return (
    <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Online checkout availability">
      <h3 className="font-semibold">{mixedCart ? "Please separate printing and accessories" : "Online checkout unavailable for this cart"}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{mixedCart ? "Printing jobs and phone accessories must be checked out separately so each order is priced and recorded correctly. Your cart is saved; remove one category and complete its checkout first." : "At least one item needs a price or specification confirmation before online payment. Your cart is still saved. Send the full cart to our team and we’ll confirm the details before you pay."}</p>
      {!mixedCart && items.filter((item) => item.price == null || item.pending?.length || (item.id.startsWith("svc-") && !item.printOrder)).map((item) => <p key={item.id} className="mt-2 text-xs text-muted-foreground"><strong className="text-foreground">{item.name}:</strong> {item.pending?.join(", ") || "The printing specifications or price need confirmation."}</p>)}
      <a href={waLink(cartWhatsAppMessage(items))} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Continue with WhatsApp order</a>
    </section>
  );

  const requestEmailCode = async () => {
    if (emailRequestInFlight.current) return;
    emailRequestInFlight.current = true;
    setVerifyingEmail(true); setMessage("");
    try { await sendEmailCode({ data: { email, phone, sessionId: checkoutSessionId } }); setEmailCodeSent(true); setEmailVerified(false); setVerificationToken(""); setMessage("Verification code sent. Check your inbox and spam folder."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not send verification code."); }
    finally { emailRequestInFlight.current = false; setVerifyingEmail(false); }
  };

  const confirmEmailCode = async () => {
    setVerifyingEmail(true); setMessage("");
    try { const result = await verifyEmailCode({ data: { email, phone, sessionId: checkoutSessionId, code: emailCode } }); setVerificationToken(result.verificationToken); setEmailVerified(true); setFirstOrderDiscountUnavailable(!result.firstOrderDiscountEligible); if (!result.firstOrderDiscountEligible) { setRequestFirstOrderDiscount(false); setMessage(""); } else { setMessage("Email verified. Your 5% first-order offer is available."); } }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not verify email."); }
    finally { setVerifyingEmail(false); }
  };

  const startPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((requestFirstOrderDiscount || redeemLoyalty) && (!emailVerified || !verificationToken)) { setMessage("Verify your email to use Ngara Rewards or claim the first-order discount."); return; }
    if (!deliveryComplete) {
      setMessage(isUpcountryDelivery ? "Enter your destination town and preferred courier or parcel office." : "Choose a delivery area and enter a complete delivery address.");
      return;
    }
    if (etimsRequested && (!etimsCompanyName.trim() || !/^[A-Z]\d{9}[A-Z]$/.test(etimsKraPin.trim().toUpperCase()))) {
      setMessage("Enter the company name and a valid KRA PIN to request an eTIMS invoice.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      let loyaltyAuthorizationToken: string | undefined;
      if (redeemLoyalty) {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (!accessToken) throw new Error("Sign in to your customer account and verify your mobile number before redeeming Ngara Rewards.");
        const authorization = await authorizeLoyaltyRedemption({
          data: { phone },
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        loyaltyAuthorizationToken = authorization.token;
      }
      const result = await initiateMpesaCheckout({
        data: {
          customerName: name,
          customerEmail: email,
          privacyTermsAccepted: true,
          ageGuardianConfirmed: true,
          etimsRequested,
          ...(etimsRequested ? { companyName: etimsCompanyName.trim(), kraPin: etimsKraPin.trim().toUpperCase() } : {}),
          requestFirstOrderDiscount,
          pointsToRedeem: redeemLoyalty ? Math.max(0, Math.floor(Number(pointsToRedeem) || 0)) : 0,
          ...(loyaltyAuthorizationToken ? { loyaltyAuthorizationToken } : {}),
          ...((requestFirstOrderDiscount || redeemLoyalty) ? { verificationToken, sessionId: checkoutSessionId } : {}),
          phone,
          items: items.map((item) => ({ id: item.printOrder ? item.id : cartProductId(item)!, qty: item.qty, ...(item.printOrder ? { printOrder: item.printOrder, clientQuoteKes: item.price } : {}), phoneModel: item.details?.find((detail) => detail.startsWith("Phone model:"))?.slice("Phone model:".length).trim() ?? "", colour: item.details?.find((detail) => detail.startsWith("Colour:"))?.slice("Colour:".length).trim() ?? "" })),
          fulfilmentMethod: fulfilment,
          ...(fulfilment === "delivery" ? { deliveryZone, deliveryAddress, ...(isUpcountryDelivery ? { deliveryTown: deliveryTown.trim(), deliveryCourier: deliveryCourier.trim() } : {}) } : { deliveryAddress: "" }),
        },
      });
      setOrder({ orderId: result.orderId, checkoutRequestId: result.checkoutRequestId, retryToken: result.retryToken, amountKes: result.amountKes, deliveryFeeKes: result.deliveryFeeKes, deliveryFeeWaived: result.deliveryFeeWaived === true, discountKes: result.discountKes, loyaltyPointsRedeemed: result.loyaltyPointsRedeemed ?? 0, distanceKm: result.distanceKm, phone: normalizeKenyanPhone(phone) });
      setPaymentState("pending");
      setMessage("STK Push sent. Check your phone and enter your M-PESA PIN to approve the payment.");
    } catch (error) {
      setPaymentState("idle");
      setMessage(error instanceof Error ? error.message : "We couldn't start the payment. Please try again.");
    } finally { setBusy(false); }
  };

  const checkStatus = async () => {
    if (!order) return;
    setChecking(true);
    try {
      const result = await getMpesaOrderStatus({ data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId, retryToken: order.retryToken } });
      applyOrderStatus(result.status, result.resultCode, result.resultDescription);
    } catch { setMessage("Unable to check payment status right now. Please try again shortly; do not start another payment yet."); }
    finally { setChecking(false); }
  };

  const retryPayment = async () => {
    if (!order) return;
    setBusy(true); setMessage("");
    try {
      const result = await retryMpesaOrderPayment({ data: {
        orderId: order.orderId, retryToken: order.retryToken,
      } });
      setOrder({ ...order, checkoutRequestId: result.checkoutRequestId, amountKes: result.amountKes });
      setPaymentState("pending");
      setMessage("Fresh M-PESA prompt sent. Check your phone and enter your PIN to approve.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't send a fresh M-PESA prompt. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-4 rounded-none border-0 bg-transparent p-0 sm:rounded-xl sm:border sm:bg-card sm:p-5" aria-label="Online checkout with M-PESA">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Order online · Pay with M-PESA</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Secure checkout with an M-PESA STK Push. {hasPrinting ? "Printing is charged at the server-verified service price; shop discounts and Ngara Rewards do not apply to print jobs." : "You can optionally claim 5% off your first order."} Payment is confirmed by Safaricom before your order is marked paid.</p>
      {hasPrinting && !hasAccessories && <a href={waLink(cartWhatsAppMessage(items))} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-10 items-center justify-center rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/10">Prefer WhatsApp? Send this printing order</a>}
      {order ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-lg bg-secondary/50 p-3 text-sm">
            {order.discountKes > 0 && <div className="flex justify-between"><span>First-order discount (5%)</span><strong className="text-primary">−{formatKES(order.discountKes)}</strong></div>}
            {order.loyaltyPointsRedeemed > 0 && <div className="flex justify-between"><span>Ngara Rewards ({order.loyaltyPointsRedeemed} points)</span><strong className="text-primary">−{formatKES(Math.floor(order.loyaltyPointsRedeemed / 10))}</strong></div>}
            {fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery</span><strong>{order.deliveryFeeWaived ? "FREE (Orders over KES 10,000)" : formatKES(order.deliveryFeeKes)}</strong></div>}
            <div className="mt-2 flex justify-between border-t pt-2"><span className="font-semibold">Total charged</span><strong>{formatKES(order.amountKes)}</strong></div>
          </div>
          <p className="text-sm" role="status" aria-live="polite">{message}</p>
          {paymentState === "pending" && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <div className="flex items-center gap-3"><span className="mpesa-radar"><Smartphone className="relative z-10 h-8 w-8" /></span><div><p className="font-semibold">Approve the M-PESA prompt</p><p className="text-xs text-green-800 dark:text-emerald-300">Your payment status is checked automatically every 3 seconds.</p></div></div>
            <ol aria-label="M-PESA payment progress" className="mt-5 space-y-0">
  <li className="relative flex gap-3 pb-5 text-emerald-800 dark:text-emerald-200">
    <span aria-hidden="true" className="absolute left-[11px] top-6 h-[calc(100%-0.5rem)] w-px bg-emerald-300" />
    <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-600 text-white shadow-sm"><CircleCheck className="h-4 w-4" /></span>
    <span className="min-w-0 pt-0.5"><span className="block text-sm font-bold leading-5">Prompt sent</span><span className="mt-0.5 block text-xs leading-relaxed text-green-800 dark:text-emerald-300">Check your phone for the M-PESA request.</span></span>
  </li>
  <li className="relative flex gap-3 pb-5 text-green-950 dark:text-emerald-200">
    <span aria-hidden="true" className="absolute left-[11px] top-6 h-[calc(100%-0.5rem)] w-px bg-emerald-200" />
    <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-emerald-500 bg-emerald-50 text-emerald-700 shadow-[0_0_0_4px_rgba(16,185,129,0.10)]"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" /></span>
    <span className="min-w-0 pt-0.5"><span className="flex flex-wrap items-center gap-2 text-sm font-bold leading-5">Approve on phone <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">Your action</span></span><span className="mt-0.5 block text-xs leading-relaxed text-green-800 dark:text-emerald-300">Enter your M-PESA PIN to approve the payment.</span></span>
  </li>
  <li className="relative flex gap-3 text-muted-foreground">
    <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-semibold">3</span>
    <span className="min-w-0 pt-0.5"><span className="block text-sm font-semibold leading-5">Payment confirmed</span><span className="mt-0.5 block text-xs leading-relaxed">Safaricom verifies the transaction securely.</span></span>
  </li>
</ol>
          </div>}
          {paymentState === "pending" && <>
            <Button type="button" onClick={() => void checkStatus()} disabled={checking} className="w-full">
              {checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CircleCheck className="mr-2 h-4 w-4" />}
              {checking ? "Checking payment…" : "Check payment status"}
            </Button>
            <p className="text-xs text-muted-foreground">Checking automatically every few seconds for up to 60 seconds. Do not pay again while this request is pending.</p>
          </>}
          {paymentState === "paid" && <>
            <div className="nth-payment-success rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="nth-payment-confetti" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <span key={index} />)}</div>
              <div className="flex items-center gap-2 font-semibold"><CircleCheck className="nth-payment-check h-7 w-7 text-emerald-600" /> Payment confirmed</div>
              <p className="mt-2 text-sm text-muted-foreground">Your order is paid. We've sent your order confirmation and invoice to the email address you provided. Your M-PESA receipt will follow after confirmation.</p>
            </div>
            <Button type="button" onClick={clear} className="w-full">Clear paid cart</Button>
          </>}
          {(paymentState === "failed" || paymentState === "cancelled") && <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
            <p className="text-sm font-semibold">{paymentState === "cancelled" ? "No funds were deducted." : "No payment has been confirmed."}</p>
            <p className="text-xs text-muted-foreground">We'll send the new prompt only to the original checkout number: <strong>{order.phone}</strong>. If that number is incorrect, start a new checkout with the correct number.</p>
            <Button type="button" onClick={() => void retryPayment()} disabled={busy || !order.retryToken} className="w-full">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
              {busy ? "Sending fresh prompt…" : paymentState === "cancelled" ? "Retry M-PESA prompt" : "Send fresh prompt"}
            </Button>
          </div>}
        </div>
      ) : (
        <form onSubmit={startPayment} className="mt-4 space-y-5">
          <ol className="grid grid-cols-3 gap-2" aria-label="Checkout progress">
            {([{n:1,label:"Contact"},{n:2,label:"Delivery"},{n:3,label:"Pay"}] as const).map((step) => {
              const complete = checkoutStep > step.n || paymentState === "paid";
              const active = checkoutStep === step.n;
              return <li key={step.n} aria-current={active ? "step" : undefined} className="min-w-0">
                <div className={`mb-2 h-[3px] rounded-full ${complete || active ? "bg-foreground" : "bg-border"}`} />
                <div className="flex items-center gap-1.5 text-xs">
                  <span className={`font-semibold tabular-nums ${active || complete ? "text-foreground" : "text-muted-foreground"}`}>{step.n}</span>
                  <span className={`truncate ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{step.label}</span>
                </div>
              </li>;
            })}
          </ol>
          {checkoutStep === 1 && <div className="space-y-4">
            <section className="rounded-xl border p-4 sm:p-5">
              <h3 className="mb-4 text-base font-semibold">Contact information</h3>
              <p className="mb-4 text-xs text-muted-foreground">Have an account? <a href="/account" className="font-semibold underline underline-offset-2">Sign in</a> to fill this in for you.</p>
              <fieldset className="space-y-3 border-0 p-0 sm:rounded-lg sm:border sm:p-3">
          <legend className="px-1 text-sm font-semibold">Contact details</legend>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-name">Your name</Label><Input id="mpesa-customer-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required className="h-12 px-4" /></div>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-email">Email address (for your order invoice and receipt)</Label><Input id="mpesa-customer-email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); setFirstOrderDiscountUnavailable(false); }} maxLength={255} required className="h-12 px-4" /></div>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-phone">M-PESA phone number</Label><Input id="mpesa-customer-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="07XX XXX XXX or +254 7XX XXX XXX" value={phone} onChange={(event) => { setPhone(event.target.value); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); setEmailCode(""); setFirstOrderDiscountUnavailable(false); }} required className="h-12 px-4" />{(() => { try { normalizeKenyanPhone(phone); return <p className="flex items-center gap-1 text-xs font-semibold text-green-700 dark:text-emerald-400"><CircleCheck className="h-3.5 w-3.5" /> Safaricom M-PESA number ready</p>; } catch { return phone.trim().length >= 10 ? <p className="text-xs text-destructive">Enter a valid Kenyan number starting 07, 01, 254 or +254.</p> : <p className="text-xs text-muted-foreground">Accepts 07XX, 01XX, 254 or +254 formats.</p>; } })()}</div>
          </fieldset>
            </section>
            {message && <p role="alert" aria-live="assertive" className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{message}</p>}
            <Button type="button" onClick={() => setCheckoutStep(2)} disabled={!name.trim() || !email.includes("@") || (() => { try { normalizeKenyanPhone(phone); return false; } catch { return true; } })()} className="h-12 w-full">Continue to delivery</Button>
          </div>}
          {checkoutStep === 2 && <div className="space-y-4">
            <section className="rounded-xl border p-4 sm:p-5">
              <h3 className="mb-4 text-base font-semibold">Delivery</h3>
              <fieldset className="space-y-2 border-0 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <legend className="px-1 text-sm font-semibold">2. Fulfilment</legend>
            <p className="text-xs text-muted-foreground">{hasPrinting ? "Choose free shop pickup or rider delivery. We will confirm the delivery fee with you before dispatch; pay the rider directly on arrival." : "Choose free shop pickup or delivery. Delivery charges are confirmed separately before dispatch."}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setFulfilment("pickup"); setMessage(""); }} aria-pressed={fulfilment === "pickup"} className={`rounded-lg border p-3 text-left transition-colors ${fulfilment === "pickup" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                <Store className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Shop pickup</span><span className="mt-1 block text-xs text-muted-foreground">Free</span>
              </button>
              <button type="button" onClick={() => { setFulfilment("delivery"); setMessage(""); }} aria-pressed={fulfilment === "delivery"} className={`rounded-lg border p-3 text-left transition-colors ${fulfilment === "delivery" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                <Truck className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Rider delivery</span><span className="mt-1 block text-xs text-muted-foreground">Area-based rates · calculated before payment</span>
              </button>
            </div>
          </fieldset>
          {fulfilment === "delivery" && <div className="space-y-3 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <div>
              <p className="flex items-center text-sm font-semibold"><MapPin className="mr-1 h-4 w-4" /> Delivery location</p>
              <p className="mt-1 text-xs text-muted-foreground">{isUpcountryDelivery ? "Upcountry parcels are sent from Nairobi via courier or bus parcel service. Provide your destination town and preferred parcel pickup point." : "Choose your area, then enter the specific building, apartment or place. Extra directions are optional."}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="delivery-zone">Area / zone *</Label>
              <select id="delivery-zone" value={deliveryZone} onChange={(event) => { setDeliveryZone(event.target.value); }} required className="h-12 w-full rounded-md border border-input bg-background px-4 text-sm">
                <option value="">Select your estate / area</option>
                {DELIVERY_AREAS.map((area) => { const rate = calculateDeliveryFee(area.id)!; return <option key={area.id} value={area.id}>{area.label}{rate.distanceKm !== null ? " · " + rate.distanceKm + " km" : ""} · {formatKES(rate.feeKes)}</option>; })}
              </select>
            </div>
            <div className="space-y-1.5">
              {isUpcountryDelivery ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-town">Destination town / city *</Label>
                    <Input id="delivery-town" autoComplete="address-level2" placeholder="e.g. Nakuru, Eldoret, Kisumu, Nyeri, Mombasa" value={deliveryTown} onChange={(event) => setDeliveryTown(event.target.value)} maxLength={100} required className="h-12 px-4" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-courier">Preferred courier / parcel office *</Label>
                    <Input id="delivery-courier" placeholder="e.g. Eldoret Town — pickup at Fargo Courier / Easy Coach parcel office" value={deliveryCourier} onChange={(event) => setDeliveryCourier(event.target.value)} maxLength={120} required className="h-12 px-4" />
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="delivery-address">Specific place / apartment *</Label>
                  <Input id="delivery-address" autoComplete="street-address" placeholder="e.g. Diamond Plaza, Block B, Apt 12" value={deliveryStreet} onChange={(event) => { setDeliveryStreet(event.target.value); }} maxLength={140} required className="h-12 px-4" />
                  <p className="text-xs text-muted-foreground">Enter the building, estate, apartment, office or exact street location — not just the broad area.</p>
                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-directions">Extra directions (optional)</Label>
                    <Input id="delivery-directions" placeholder="e.g. Opposite MP Shah Hospital, use Gate B" value={deliveryDirections} onChange={(event) => setDeliveryDirections(event.target.value)} maxLength={50} className="h-12 px-4" />
                  </div>
                </div>
              )}
            </div>
            {qualifiesForFreeNairobiDelivery ? (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                <p className="font-semibold text-emerald-700 dark:text-emerald-400">You've unlocked free Nairobi delivery!</p>
                <p className="mt-1 text-muted-foreground">Your eligible items subtotal is at least KES 10,000. Confirm your Nairobi delivery address so our team can arrange dispatch. No delivery fee will be charged.</p>
              </div>
            ) : selectedDeliveryRate && selectedDeliveryArea ? (
              <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs">
                <p className="font-semibold text-foreground">Delivery to {selectedDeliveryArea.label}{selectedDeliveryRate.distanceKm !== null ? " · " + selectedDeliveryRate.distanceKm + " km" : ""}: {formatKES(selectedDeliveryRate.feeKes)}</p>
                <p className="mt-1 text-muted-foreground">The delivery fee is included in your M-PESA total. Enter the specific building, apartment or place above. Add a short direction if it helps the rider find you.</p>
              </div>
            ) : null}
          </div>}
          
            </section>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setCheckoutStep(1)} className="h-12 flex-1">Back</Button>
              <Button type="button" onClick={() => setCheckoutStep(3)} disabled={!deliveryComplete} className="h-12 flex-1">Continue to payment</Button>
            </div>
          </div>}
          {checkoutStep === 3 && <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
              <span className="text-muted-foreground">Fulfilment</span>
              <span className="font-semibold">{fulfilment === "pickup" ? "Shop pickup" : isUpcountryDelivery ? "Outside Nairobi · courier / bus parcel" : "Rider delivery"}</span>
              <button type="button" onClick={() => setCheckoutStep(2)} className="text-xs font-semibold text-primary">Change</button>
            </div>
            {fulfilment === "delivery" && <p className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">{isUpcountryDelivery ? `Destination: ${deliveryTown.trim()} · Parcel office: ${deliveryCourier.trim()}` : `Delivery location: ${deliveryAddress}`}</p>}
            {!hasPrinting && <div className="space-y-3 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={requestFirstOrderDiscount}
                disabled={firstOrderDiscountUnavailable}
                onChange={(event) => {
                  setRequestFirstOrderDiscount(event.target.checked);
                  setEmailVerified(false);
                  setVerificationToken("");
                  setEmailCodeSent(false);
                  setEmailCode("");
                  setMessage("");
                }}
                className="mt-1 h-4 w-4 accent-primary"
              />
              <span>
                <span className="block text-sm font-semibold">Claim your optional 5% first-order discount</span>
                <span className="mt-1 block text-xs text-muted-foreground">Save 5% on eligible first orders. Email verification is only needed if you choose this offer.</span>
              </span>
            </label>
            {firstOrderDiscountUnavailable && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">You’ve already enjoyed your 5% first-order discount. Thank you for shopping with Ngara Tech Hub — this offer can only be redeemed once per customer.</p>}
            {(requestFirstOrderDiscount || redeemLoyalty) && <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">Verify your email for rewards</p>{emailVerified && <span className="text-xs font-semibold text-green-700 dark:text-emerald-400">Verified</span>}</div>
              {!emailVerified && <>
                <Button type="button" variant="outline" onClick={() => void requestEmailCode()} disabled={verifyingEmail || !checkoutSessionId || !email.includes("@") || phone.trim().length < 10} className="w-full">
                  {verifyingEmail ? "Please wait…" : emailCodeSent ? "Resend verification code" : "Email me a verification code"}
                </Button>
                {emailCodeSent && <div className="flex gap-2">
                  <Input aria-label="Email verification code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" maxLength={6} value={emailCode} onChange={(event) => setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <Button type="button" onClick={() => void confirmEmailCode()} disabled={verifyingEmail || emailCode.length !== 6}>Verify</Button>
                </div>}
              </>}
              <p className="text-xs text-muted-foreground">Sign in and use your verified account email for this order. Codes expire after 10 minutes. Guest purchases remain available without rewards or the first-order offer.</p>
            </div>}
          </div>}
          {!hasPrinting && <div className="space-y-3 border-t border-primary/20 bg-primary/[0.035] py-3 sm:rounded-lg sm:border sm:p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={redeemLoyalty} onChange={(event) => { setRedeemLoyalty(event.target.checked); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); setEmailCode(""); setMessage(""); }} className="mt-1 h-4 w-4 accent-primary" />
              <span><span className="block text-sm font-semibold">Use my Ngara Rewards points</span><span className="mt-1 block text-xs text-muted-foreground">10 points = KES 1 off. For example, 100 points give you KES 10 off. Verify your email and sign in with the mobile number you want to use. Your balance and phone ownership are checked before payment.</span></span>
            </label>
            {redeemLoyalty && <div className="space-y-1.5"><Label htmlFor="loyalty-points">Points to redeem</Label><Input id="loyalty-points" type="number" min="1" max="250000" step="1" inputMode="numeric" value={pointsToRedeem} onChange={(event) => setPointsToRedeem(event.target.value.replace(/\D/g, "").slice(0, 6))} /><p className="text-xs text-muted-foreground">Enter the number of points you want to use. 10 points = KES 1. Your selected points are worth <strong className="text-foreground">{formatKES(Math.floor((Number(pointsToRedeem) || 0) / 10))}</strong> off. The server checks your real balance, verified mobile ownership and eligible order subtotal.</p></div>}
          </div>}
          <section className="space-y-2 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <h4 className="text-sm font-semibold">3. Pay with M-PESA</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span>{hasPrinting ? "Printing order subtotal" : "Products subtotal"}</span><strong>{formatKES(merchandiseSubtotal)}</strong></div>
              {estimatedFirstOrderDiscountKes > 0 && <div className="flex justify-between text-primary"><span>Estimated first-order discount (5%)</span><strong>−{formatKES(estimatedFirstOrderDiscountKes)}</strong></div>}
              {requestFirstOrderDiscount && !emailVerified && <p className="text-xs text-muted-foreground">Your 5% offer will be calculated after email verification.</p>}
              {redeemLoyalty && <p className="text-xs text-muted-foreground">Your rewards balance and final redemption will be checked securely before the M-PESA prompt.</p>}
              {fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery{selectedDeliveryArea ? " · " + selectedDeliveryArea.label : ""}</span><strong>{qualifiesForFreeNairobiDelivery ? "FREE (Orders over KES 10,000)" : selectedDeliveryRate ? formatKES(selectedDeliveryRate.feeKes) : "Select an area"}</strong></div>}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>{amountNeedsServerValidation ? "Amount to pay" : estimatedFirstOrderDiscountKes > 0 ? "Estimated amount to pay" : "Amount to pay now"}</span>
                <strong>{amountNeedsServerValidation ? "Confirmed before M-PESA prompt" : formatKES(estimatedAmountAfterFirstOrderDiscount)}</strong>
              </div>
            </div>
            <details className="rounded-md border p-3" onToggle={(event) => setEtimsRequested(event.currentTarget.open)}>
              <summary className="cursor-pointer list-none text-sm font-semibold [&::-webkit-details-marker]:hidden">Need a corporate eTIMS invoice? <span className="font-normal text-muted-foreground">+</span></summary>
              <div className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">Optional. Add your business details to request an eTIMS invoice. We’ll confirm availability before processing; this website does not automatically fiscalise invoices.</p>
                {etimsRequested && <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="checkout-etims-company">Company name</Label>
                  <Input id="checkout-etims-company" value={etimsCompanyName} onChange={(event) => setEtimsCompanyName(event.target.value)} maxLength={160} required placeholder="Enter the company name for the eTIMS invoice" />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="checkout-etims-pin">KRA PIN</Label>
                  <Input id="checkout-etims-pin" value={etimsKraPin} onChange={(event) => setEtimsKraPin(event.target.value.toUpperCase().replace(/\s/g, ""))} maxLength={11} required placeholder="Enter the KRA PIN for the eTIMS invoice" />
                  <p className="text-xs text-muted-foreground">Format: A123456789Z</p>
                </div>
                </div>}
              </div>
            </details>
          </section>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button type="submit" disabled={busy || (etimsRequested && (!etimsCompanyName.trim() || !/^[A-Z]\d{9}[A-Z]$/.test(etimsKraPin.trim().toUpperCase()))) || ((requestFirstOrderDiscount || redeemLoyalty) && (!emailVerified || !verificationToken)) || (redeemLoyalty && (!Number.isSafeInteger(Number(pointsToRedeem)) || Number(pointsToRedeem) < 1)) || !deliveryComplete} className="h-12 w-full bg-green-600 text-white hover:bg-green-700">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
            {busy ? "Sending STK Push…" : redeemLoyalty || (requestFirstOrderDiscount && !emailVerified) ? "Continue to M-PESA payment" : "Pay " + formatKES(estimatedAmountAfterFirstOrderDiscount) + " via M-PESA STK"}
          </Button>
          <p className="text-center text-xs leading-relaxed text-muted-foreground">By completing your payment, you agree to our <a href="/terms" className="font-semibold underline underline-offset-2">Terms of Service</a> and <a href="/privacy" className="font-semibold underline underline-offset-2">Privacy Policy</a>, and confirm you are 18 or older.</p>
          <p className="text-xs text-muted-foreground">The server independently rechecks product prices, stock and the selected delivery fee before requesting payment. Nairobi delivery is KES 150 for the first 3 km, then KES 35 per additional kilometre; upcountry courier delivery is KES 400 flat. Your order is marked paid only after Safaricom verifies the transaction.</p>
          
            <Button type="button" variant="outline" onClick={() => setCheckoutStep(2)} className="h-12 w-full">Back to delivery</Button>
          </div>}
        </form>
      )}
    </section>
  );
}
