import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Smartphone, CircleCheck, CircleX, Store, Truck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initiateMpesaCheckout, getMpesaOrderStatus, getDeliveryQuote, sendCheckoutEmailCode, verifyCheckoutEmailCode } from "@/lib/mpesa.functions";
import type { CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import { supabase } from "@/integrations/supabase/client";

type CheckoutState = { orderId: string; checkoutRequestId: string; amountKes: number; deliveryFeeKes: number; discountKes: number; loyaltyPointsRedeemed: number; distanceKm: number | null } | null;
type PaymentState = "idle" | "pending" | "paid" | "failed" | "cancelled";
type Fulfilment = "pickup" | "delivery";
type DeliveryQuote = { distanceKm: number; deliveryFeeKes: number };

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;
const PRODUCT_UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;
const cartProductId = (item: CartItem) => item.productId ?? item.id.match(PRODUCT_UUID)?.[0] ?? null;

export function MpesaStkCheckout({ items }: { items: CartItem[] }) {
  const { clear } = useCart();
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [checkoutSessionId, setCheckoutSessionId] = useState("");
  const [requestFirstOrderDiscount, setRequestFirstOrderDiscount] = useState(false);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState("0");
  const [emailCode, setEmailCode] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [fulfilment, setFulfilment] = useState<Fulfilment>("pickup");
  const [deliveryStreet, setDeliveryStreet] = useState("");
  const [deliveryZone, setDeliveryZone] = useState("");
  const deliveryAddress = deliveryStreet.trim().length >= 3 && deliveryZone.trim().length >= 2 ? `${deliveryStreet.trim()}, ${deliveryZone.trim()}` : "";
  const [quote, setQuote] = useState<DeliveryQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [order, setOrder] = useState<CheckoutState>(null);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [message, setMessage] = useState("");
  // State disables controls for feedback; refs close the same-tick double-click race.
  const quoteRequestInFlight = useRef(false);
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
        const result = await getMpesaOrderStatus({ data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId } });
        if (!active) return;
        if (result.status !== "pending_payment") { applyOrderStatus(result.status); return; }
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
  const eligible = items.length > 0 && items.every((item) =>
    cartProductId(item) !== null && item.price != null && !item.pending?.length
  );
  if (!eligible) return (
    <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Online checkout availability">
      <h3 className="font-semibold">Online checkout</h3>
      <p className="mt-1 text-sm text-muted-foreground">One or more items in this cart need a price confirmation or are not eligible for M-PESA product checkout. You can still send the whole cart to us on WhatsApp and we’ll confirm the order.</p>
    </section>
  );

  const calculateQuote = async () => {
    // Delivery quotes are deliberately independent of email verification.
    if (quoteRequestInFlight.current || deliveryAddress.trim().length < 5) return;
    quoteRequestInFlight.current = true;
    setQuoting(true);
    setMessage("");
    try {
      const result = await getDeliveryQuote({ data: { address: deliveryAddress.trim() } });
      setQuote(result);
    } catch (error) {
      setQuote(null);
      setMessage(error instanceof Error ? error.message : "We couldn't calculate delivery. Please check the address.");
    } finally {
      quoteRequestInFlight.current = false;
      setQuoting(false);
    }
  };

  const requestEmailCode = async () => {
    if (emailRequestInFlight.current) return;
    emailRequestInFlight.current = true;
    setVerifyingEmail(true); setMessage("");
    try { await sendCheckoutEmailCode({ data: { email, phone, sessionId: checkoutSessionId } }); setEmailCodeSent(true); setEmailVerified(false); setVerificationToken(""); setMessage("Verification code sent. Check your inbox and spam folder."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not send verification code."); }
    finally { emailRequestInFlight.current = false; setVerifyingEmail(false); }
  };

  const confirmEmailCode = async () => {
    setVerifyingEmail(true); setMessage("");
    try { const result = await verifyCheckoutEmailCode({ data: { email, phone, sessionId: checkoutSessionId, code: emailCode } }); setVerificationToken(result.verificationToken); setEmailVerified(true); setMessage("Email verified. You can now request your M-PESA payment prompt."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not verify email."); }
    finally { setVerifyingEmail(false); }
  };

  const startPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (requestFirstOrderDiscount && (!emailVerified || !verificationToken)) { setMessage("Verify your email to claim the optional first-order discount, or turn the offer off to continue without verification."); return; }
    if (fulfilment === "delivery" && !quote) {
      setMessage("Calculate the delivery fee before continuing to payment.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      let accessToken: string | undefined;
      if (redeemLoyalty) {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !sessionData.session?.access_token) {
          throw new Error("Sign in to your Ngara Tech Hub account and verify your mobile number before redeeming points.");
        }
        accessToken = sessionData.session.access_token;
      }
      const result = await initiateMpesaCheckout({
        data: {
          customerName: name,
          customerEmail: email,
          requestFirstOrderDiscount,
          pointsToRedeem: redeemLoyalty ? Math.max(0, Math.floor(Number(pointsToRedeem) || 0)) : 0,
          ...(requestFirstOrderDiscount ? { verificationToken, sessionId: checkoutSessionId } : {}),
          ...(accessToken ? { accessToken } : {}),
          phone,
          items: items.map((item) => ({ id: cartProductId(item)!, qty: item.qty, phoneModel: item.details?.find((detail) => detail.startsWith("Phone model:"))?.slice("Phone model:".length).trim() ?? "", colour: item.details?.find((detail) => detail.startsWith("Colour:"))?.slice("Colour:".length).trim() ?? "" })),
          fulfilmentMethod: fulfilment,
          deliveryAddress: fulfilment === "delivery" ? deliveryAddress.trim() : "",
        },
      });
      setOrder({ orderId: result.orderId, checkoutRequestId: result.checkoutRequestId, amountKes: result.amountKes, deliveryFeeKes: result.deliveryFeeKes, discountKes: result.discountKes, loyaltyPointsRedeemed: result.loyaltyPointsRedeemed ?? 0, distanceKm: result.distanceKm });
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
      const result = await getMpesaOrderStatus({ data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId } });
      applyOrderStatus(result.status);
    } catch { setMessage("Unable to check payment status right now. Please try again shortly; do not start another payment yet."); }
    finally { setChecking(false); }
  };

  const resetPayment = () => { setOrder(null); setPaymentState("idle"); setMessage(""); };

  return (
    <section className="mt-4 rounded-none border-0 bg-transparent p-0 sm:rounded-xl sm:border sm:bg-card sm:p-4" aria-label="Online checkout with M-PESA">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Order online · Pay with M-PESA</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Secure checkout with an M-PESA STK Push. You can optionally claim 5% off your first order. Payment is confirmed by Safaricom before your order is marked paid.</p>
      {order ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-lg bg-secondary/50 p-3 text-sm">
            {order.discountKes > 0 && <div className="flex justify-between"><span>First-order discount (5%)</span><strong className="text-primary">−{formatKES(order.discountKes)}</strong></div>}
            {order.loyaltyPointsRedeemed > 0 && <div className="flex justify-between"><span>Ngara Rewards ({order.loyaltyPointsRedeemed} points)</span><strong className="text-primary">−{formatKES(Math.floor(order.loyaltyPointsRedeemed / 10))}</strong></div>}
            <div className="flex justify-between"><span>Delivery</span><strong>{formatKES(order.deliveryFeeKes)}</strong></div>
            {order.distanceKm != null && <p className="mt-1 text-xs text-muted-foreground">Road distance: {order.distanceKm.toFixed(1)} km</p>}
            <div className="mt-2 flex justify-between border-t pt-2"><span className="font-semibold">Total charged</span><strong>{formatKES(order.amountKes)}</strong></div>
          </div>
          <p className="text-sm" aria-live="polite">{message}</p>
          {paymentState === "pending" && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-green-950">
            <div className="flex items-center gap-3"><Smartphone className="h-8 w-8 animate-pulse" /><div><p className="font-semibold">Approve the M-PESA prompt</p><p className="text-xs text-green-800">Your payment status is checked automatically every 3 seconds.</p></div></div>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm"><li>Check your phone for the M-PESA prompt.</li><li>Enter your M-PESA PIN to approve.</li><li>Wait for Safaricom confirmation; keep this page open.</li></ol>
          </div>}
          {paymentState === "pending" && <>
            <Button type="button" onClick={() => void checkStatus()} disabled={checking} className="w-full">
              {checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CircleCheck className="mr-2 h-4 w-4" />}
              {checking ? "Checking payment…" : "Check payment status"}
            </Button>
            <p className="text-xs text-muted-foreground">Checking automatically every few seconds for up to 60 seconds. Do not pay again while this request is pending.</p>
          </>}
          {paymentState === "paid" && <>
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="flex items-center gap-2 font-semibold"><CircleCheck className="h-5 w-5 text-primary" /> Payment confirmed</div>
              <p className="mt-2 text-sm text-muted-foreground">Your order is paid. We've sent your order confirmation and invoice to the email address you provided. Your M-PESA receipt will follow after confirmation.</p>
            </div>
            <Button type="button" onClick={clear} className="w-full">Clear paid cart</Button>
          </>}
          {(paymentState === "failed" || paymentState === "cancelled") && <Button type="button" variant="outline" onClick={resetPayment} className="w-full"><CircleX className="mr-2 h-4 w-4" /> Try again</Button>}
        </div>
      ) : (
        <form onSubmit={startPayment} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2" aria-label="Checkout steps">
            <button type="button" onClick={() => setCheckoutStep(1)} aria-current={checkoutStep === 1 ? "step" : undefined} className={`rounded-lg px-3 py-2 text-left text-xs font-semibold ${checkoutStep === 1 ? "bg-primary/10 text-primary ring-1 ring-primary/30" : "bg-secondary/50 text-muted-foreground"}`}><span className="block">STEP 1</span> Pickup or delivery</button>
            <button type="button" onClick={() => setCheckoutStep(2)} disabled={fulfilment === "delivery" && !quote} aria-current={checkoutStep === 2 ? "step" : undefined} className={`rounded-lg px-3 py-2 text-left text-xs font-semibold ${checkoutStep === 2 ? "bg-primary/10 text-primary ring-1 ring-primary/30" : "bg-secondary/50 text-muted-foreground"}`}><span className="block">STEP 2</span> Details & payment</button>
          </div>
          {checkoutStep === 1 && <div className="space-y-3">
          <fieldset className="space-y-2 border-0 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <legend className="px-1 text-sm font-semibold">1. Fulfilment</legend>
            <p className="text-xs text-muted-foreground">Choose free shop pickup or delivery priced by road distance.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setFulfilment("pickup"); setQuote(null); setMessage(""); }} aria-pressed={fulfilment === "pickup"} className={`rounded-lg border p-3 text-left transition-colors ${fulfilment === "pickup" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                <Store className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Shop pickup</span><span className="mt-1 block text-xs text-muted-foreground">Free</span>
              </button>
              <button type="button" onClick={() => { setFulfilment("delivery"); setQuote(null); setMessage(""); }} aria-pressed={fulfilment === "delivery"} className={`rounded-lg border p-3 text-left transition-colors ${fulfilment === "delivery" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                <Truck className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Delivery</span><span className="mt-1 block text-xs text-muted-foreground">Fee by road distance</span>
              </button>
            </div>
          </fieldset>
          {fulfilment === "delivery" && <div className="space-y-3 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <div>
              <p className="flex items-center text-sm font-semibold"><MapPin className="mr-1 h-4 w-4" /> Delivery location</p>
              <p className="mt-1 text-xs text-muted-foreground">Give us enough detail to identify the exact drop-off point. A nearby landmark helps our rider find you.</p>
            </div>
            <div className="space-y-1.5"><Label htmlFor="delivery-address">Building, street or estate *</Label>
            <Input id="delivery-address" autoComplete="street-address" placeholder="e.g. Apt 4, Jade Residency, 3rd Parklands Ave" value={deliveryStreet} onChange={(event) => { setDeliveryStreet(event.target.value); setQuote(null); }} maxLength={180} required />
            <p className="text-[11px] text-muted-foreground">Include building name, house/door number, road or estate where possible.</p></div>
            <div className="space-y-1.5"><Label htmlFor="delivery-zone">Neighbourhood / area *</Label>
            <Input id="delivery-zone" autoComplete="address-level2" placeholder="e.g. Parklands, Westlands, Nairobi CBD" value={deliveryZone} onChange={(event) => { setDeliveryZone(event.target.value); setQuote(null); }} maxLength={100} required /></div>
            <div className="rounded-md bg-secondary/40 p-2.5 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Before you calculate</p>
              <p className="mt-1">Use a Nairobi estate, road or building name—not just “Nairobi”. Add a recognisable landmark or gate name in the address field if the building is difficult to find.</p>
            </div>
            <Button type="button" variant="outline" onClick={() => void calculateQuote()} disabled={quoting || deliveryAddress.trim().length < 5} className="w-full">
              {quoting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <MapPin className="mr-2 h-4 w-4" />}
              {quoting ? "Calculating road distance…" : "Calculate delivery fee"}
            </Button>
            {quote && <div className="rounded-md bg-secondary/60 p-3 text-sm">
              <div className="flex justify-between"><span>Driving distance (fee calculation)</span><strong>{quote.distanceKm.toFixed(1)} km</strong></div>
              <div className="mt-1 flex justify-between"><span>Products subtotal</span><strong>{formatKES(merchandiseSubtotal)}</strong></div>
              
              <div className="mt-1 flex justify-between"><span>Delivery fee</span><strong>{formatKES(quote.deliveryFeeKes)}</strong></div>
              <div className="mt-2 flex justify-between border-t pt-2 font-semibold"><span>Estimated total before any first-order discount</span><span>{formatKES(merchandiseSubtotal + quote.deliveryFeeKes)}</span></div><p className="mt-2 text-xs text-muted-foreground">Your 5% first-order discount is checked and applied automatically at checkout if eligible.</p>
            </div>}
            <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs">
              <p className="font-semibold text-foreground">Delivery timing</p>
              <p className="mt-1 text-muted-foreground">The distance shown is used to calculate your delivery fee; it is not a live arrival-time estimate. We’ll confirm the delivery window with you after your order is placed.</p>
            </div>
            <p className="text-xs text-muted-foreground">Delivery is calculated using driving distance from Ngara Tech Hub. Minimum delivery fee: KSh 150. Locations beyond the online Nairobi delivery area need a manual quote.</p>
            <p className="text-[10px] text-muted-foreground">Powered by Google, ©2026 Google</p>
          </div>}
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button type="button" onClick={() => setCheckoutStep(2)} disabled={fulfilment === "delivery" && !quote} className="w-full">Continue to customer details</Button>
          </div>}
          {checkoutStep === 2 && <div className="space-y-3">
          <div className="flex items-center justify-between border-t pt-3">
            <p className="text-sm font-semibold">Pickup / delivery selected: {fulfilment === "pickup" ? "Shop pickup" : "Delivery"}</p>
            <button type="button" onClick={() => setCheckoutStep(1)} className="text-xs font-semibold text-primary">Change</button>
          </div>
          <fieldset className="space-y-3 border-0 p-0 sm:rounded-lg sm:border sm:p-3">
          <legend className="px-1 text-sm font-semibold">2. Contact details</legend>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-name">Your name</Label><Input id="mpesa-customer-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required /></div>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-email">Email address (for your order invoice and receipt)</Label><Input id="mpesa-customer-email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); }} maxLength={255} required /></div>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-phone">M-PESA phone number</Label><Input id="mpesa-customer-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="07XX XXX XXX or +254 7XX XXX XXX" value={phone} onChange={(event) => { setPhone(event.target.value); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); setEmailCode(""); }} required />{(() => { try { normalizeKenyanPhone(phone); return <p className="flex items-center gap-1 text-xs font-semibold text-green-700"><CircleCheck className="h-3.5 w-3.5" /> Safaricom M-PESA number ready</p>; } catch { return phone.trim().length >= 10 ? <p className="text-xs text-destructive">Enter a valid Kenyan number starting 07, 01, 254 or +254.</p> : <p className="text-xs text-muted-foreground">Accepts 07XX, 01XX, 254 or +254 formats.</p>; } })()}</div>
          </fieldset>
          <div className="space-y-3 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={requestFirstOrderDiscount}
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
            {requestFirstOrderDiscount && <div className="space-y-2 border-t pt-3">
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">Verify your email for the 5% first-order offer</p>{emailVerified && <span className="text-xs font-semibold text-green-700">Verified</span>}</div>
              {!emailVerified && <>
                <Button type="button" variant="outline" onClick={() => void requestEmailCode()} disabled={verifyingEmail || !checkoutSessionId || !email.includes("@") || phone.trim().length < 10} className="w-full">
                  {verifyingEmail ? "Please wait…" : emailCodeSent ? "Resend verification code" : "Email me a verification code"}
                </Button>
                {emailCodeSent && <div className="flex gap-2">
                  <Input aria-label="Email verification code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" maxLength={6} value={emailCode} onChange={(event) => setEmailCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <Button type="button" onClick={() => void confirmEmailCode()} disabled={verifyingEmail || emailCode.length !== 6}>Verify</Button>
                </div>}
              </>}
              <p className="text-xs text-muted-foreground">The code expires after 10 minutes and is linked to your email and M-PESA number.</p>
            </div>}
          </div>
          <div className="space-y-3 border-t border-primary/20 bg-primary/[0.035] py-3 sm:rounded-lg sm:border sm:p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={redeemLoyalty} onChange={(event) => { setRedeemLoyalty(event.target.checked); setMessage(""); }} className="mt-1 h-4 w-4 accent-primary" />
              <span><span className="block text-sm font-semibold">Use my Ngara Rewards points</span><span className="mt-1 block text-xs text-muted-foreground">10 points = KES 1 off. For example, 100 points give you KES 10 off. Sign in and verify your mobile number on your customer account; checkout must use that same number.</span></span>
            </label>
            {redeemLoyalty && <div className="space-y-1.5"><Label htmlFor="loyalty-points">Points to redeem</Label><Input id="loyalty-points" type="number" min="1" max="250000" step="1" inputMode="numeric" value={pointsToRedeem} onChange={(event) => setPointsToRedeem(event.target.value.replace(/\D/g, "").slice(0, 6))} /><p className="text-xs text-muted-foreground">Enter the number of points you want to use. 10 points = KES 1. Your selected points are worth <strong className="text-foreground">{formatKES(Math.floor((Number(pointsToRedeem) || 0) / 10))}</strong> off. The server checks your real balance and caps the discount at your eligible order subtotal.</p></div>}
          </div>
          <section className="space-y-2 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <h4 className="text-sm font-semibold">3. Pay with M-PESA</h4>
            <div className="space-y-1 text-sm"><div className="flex justify-between"><span>Subtotal</span><strong>{formatKES(merchandiseSubtotal)}</strong></div>{fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery</span><strong>{quote ? formatKES(quote.deliveryFeeKes) : "Calculate first"}</strong></div>}<div className="flex justify-between border-t pt-2 font-semibold"><span>Estimated total</span><strong>{formatKES(merchandiseSubtotal + (fulfilment === "delivery" ? quote?.deliveryFeeKes ?? 0 : 0))}</strong></div></div>
          </section>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button type="submit" disabled={busy || (requestFirstOrderDiscount && (!emailVerified || !verificationToken)) || (redeemLoyalty && (!Number.isSafeInteger(Number(pointsToRedeem)) || Number(pointsToRedeem) < 1)) || (fulfilment === "delivery" && !quote)} className="w-full bg-green-600 text-white hover:bg-green-700">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
            {busy ? "Sending STK Push…" : "Pay " + formatKES(merchandiseSubtotal + (fulfilment === "delivery" ? quote?.deliveryFeeKes ?? 0 : 0)) + " via M-PESA STK"}
          </Button>
          <p className="text-xs text-muted-foreground">The server rechecks product prices, stock and delivery distance before requesting payment. Your order is marked paid only after Safaricom verifies the transaction.</p>
          </div>}
        </form>
      )}
    </section>
  );
}
