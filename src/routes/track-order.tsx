import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowRight, PackageSearch, ShieldCheck } from "lucide-react";
import { lookupGuestOrderTracking } from "@/lib/order-tracking.functions";

export const Route = createFileRoute("/track-order")({
  head: () => ({ meta: [
    { title: "Track an order | Ngara Tech Hub" },
    { name: "description", content: "Find your Ngara Tech Hub shop or print order using your order reference and checkout email or phone." },
    { name: "robots", content: "noindex,nofollow" },
    { name: "referrer", content: "no-referrer" },
  ] }),
  component: GuestOrderLookupPage,
});

function GuestOrderLookupPage() {
  const [kind, setKind] = useState<"shop" | "print">("shop");
  const [reference, setReference] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const result = await lookupGuestOrderTracking({
        data: { kind, reference: reference.trim(), identifier: identifier.trim() },
      });
      if (!result.success) {
        setError(result.message);
        return;
      }
      window.location.assign(result.trackingPath);
    } catch {
      setError("We couldn't verify those details right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="container-site flex min-h-[min(760px,80vh)] items-center justify-center py-12 md:py-20">
      <div className="w-full max-w-xl rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><PackageSearch className="h-6 w-6" /></div>
        <p className="eyebrow mt-5">Ngara Tech Hub · Order support</p>
        <h1 className="display mt-2 text-3xl sm:text-4xl">Track an order</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Enter your order reference and the email address or phone number you used when placing the order. No account or sign-in is required.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">What did you order?</legend>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={kind === "shop"} onClick={() => setKind("shop")}
                className={`min-h-12 rounded-xl border px-3 text-sm font-semibold transition-colors ${kind === "shop" ? "border-primary bg-primary/10 text-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}>
                Shop order
              </button>
              <button type="button" aria-pressed={kind === "print"} onClick={() => setKind("print")}
                className={`min-h-12 rounded-xl border px-3 text-sm font-semibold transition-colors ${kind === "print" ? "border-primary bg-primary/10 text-foreground" : "bg-background text-muted-foreground hover:bg-muted"}`}>
                Print order
              </button>
            </div>
          </fieldset>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Order reference</span>
            <input required minLength={6} maxLength={40} autoComplete="off" value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder={kind === "shop" ? "e.g. A1B2C3D4" : "e.g. NTH-4F8A..."}
              className="min-h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Email or phone used at checkout</span>
            <input required minLength={7} maxLength={255} autoComplete="email" value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder="Email address or phone number"
              className="min-h-12 w-full rounded-xl border bg-background px-4 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20" />
            <span className="mt-2 block text-xs text-muted-foreground">Use either one. For phone numbers, include your usual local or +254 format.</span>
          </label>

          {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}

          <button type="submit" disabled={loading || !reference.trim() || !identifier.trim()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? "Checking details…" : "Find my order"} {!loading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 flex gap-3 rounded-xl bg-muted/50 p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
          <p className="text-xs leading-5 text-muted-foreground">For your privacy, both details must match our order record. We only open the existing private tracking page and never display your contact details or delivery address here.</p>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">Want to see all your past orders? <Link to="/account" className="font-semibold text-primary underline-offset-4 hover:underline">Sign in to My Account</Link>.</p>
      </div>
    </section>
  );
}
