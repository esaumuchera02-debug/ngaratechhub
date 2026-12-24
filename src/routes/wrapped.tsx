import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getNgaraWrapped } from "@/lib/wrapped.functions";
import { Logo } from "@/components/site/Logo";
import { WrappedStories, type StorySlide, type WrappedTheme } from "@/components/site/WrappedStories";
import { wrappedPeriod, wrappedSeason, nairobiYear } from "@/lib/wrapped-year";

export const Route = createFileRoute("/wrapped")({
  staticData: { sitemap: "exclude-subtree" },
  loader: () => ({ available: wrappedSeason() !== null, year: wrappedSeason() === null ? nairobiYear() : wrappedPeriod().year }),
  head: () => ({ meta: [{ title: "Ngara Tech Hub Wrapped" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: NgaraWrappedPage,
});

type Personal = {
  orders: number; shopOrders: number; printJobs: number; pages: number; spentKes: number;
  favouriteService: string | null; busiestMonth: string | null;
  monthly: Array<[string, number]>; busiestDay: string | null; orderingVibe: string;
  firstActivityAt: string | null; latestActivityAt: string | null; activeDays: number;
  topThree: Array<{ name: string; count: number }>;
};

const fmt = (n: number) => n.toLocaleString("en-KE");
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function personaFor(p: Personal) {
  const pick = (p.favouriteService ?? "").toLowerCase();
  if (/event|flyer|banner|invitation|poster|programme/.test(pick)) return { name: "The Event Plug", line: "If there's an occasion, you're already sorting the print." };
  if (/brand|logo|business card|letterhead|identity|launch/.test(pick)) return { name: "The Launch Architect", line: "You don't just have an idea. You give it a proper entrance." };
  if (p.pages >= 500) return { name: "The Ink Collector", line: "Your printer knows your name. At this point, you two are colleagues." };
  if (p.orders >= 10) return { name: "The Regular", line: "Basically family. You know the counter by heart." };
  if (p.printJobs > p.shopOrders) return { name: "The Print Pro", line: "From screen to paper — you make things happen." };
  if (p.shopOrders > p.printJobs) return { name: "The Gear Curator", line: "You know your setup. No random picks over here." };
  if (p.orders === 0) return { name: "The Fresh Start", line: "New here? Karibu. Your story is just getting started." };
  return { name: "The All-Rounder", line: "A little bit of everything. Noma combination." };
}

const editionThemes: Record<number, Omit<WrappedTheme, "brand" | "font"> & { edition: string }> = {
  2026: { edition: "The Blue Hour Edition", deep: "#0a2a43", pale: "#d4effd", accent: "#4AB1EC", pop: "#ff6b57", sun: "#4AB1EC" },
  2027: { edition: "The Signal Edition", deep: "#071a32", pale: "#e5f2ff", accent: "#2563eb", pop: "#22d3ee", sun: "#a3e635" },
  2028: { edition: "The Circuit Edition", deep: "#102b2a", pale: "#e7f8ef", accent: "#0f766e", pop: "#f59e0b", sun: "#5eead4" },
};
function themeForYear(year: number): WrappedTheme {
  const hue = (year * 47 + 196) % 360;
  const edition = editionThemes[year] ?? { edition: `The ${year} Signal Edition`, deep: `hsl(${hue} 42% 11%)`, pale: `hsl(${hue} 58% 94%)`, accent: `hsl(${hue} 76% 54%)`, pop: `hsl(${(hue + 31) % 360} 78% 59%)`, sun: `hsl(${(hue + 68) % 360} 88% 72%)` };
  return { brand: "Ngara Tech Hub", font: "Manrope, sans-serif", ...edition };
}

function dateLabel(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(new Date(value)) : "Not yet";
}

function slidesFor(p: Personal, year: number): StorySlide[] {
  const persona = personaFor(p);
  const service = p.favouriteService ?? "Still to discover";
  const month = p.busiestMonth ?? "Still to come";
  const topThree = p.topThree?.length ? p.topThree : [{ name: service, count: 0 }];
  const spanDays = p.firstActivityAt && p.latestActivityAt
    ? Math.max(1, Math.ceil((Date.parse(p.latestActivityAt) - Date.parse(p.firstActivityAt)) / 86400000) + 1) : 0;
  return [
    { kind: "intro", kicker: "Niaje,", title: "Your year had a signal.", note: `Your ${year} with Ngara Tech Hub — products, print and everything in between.` },
    {
      kind: "stat", kicker: "You stayed ready", title: "You kept things moving.", object: "ticket", sticker: "Your year",
      label: "Orders and print jobs", value: fmt(p.orders), sub: `Across ${year}`,
      rows: [["Shop orders", fmt(p.shopOrders)], ["Print jobs", fmt(p.printJobs)]],
      tip: "Asante for choosing Ngara when it mattered.",
    },
    {
      kind: "stat", kicker: "The timeline", title: "Your first move. Your latest move.", object: "ticket", sticker: "Timeline",
      label: "Your Ngara year", value: `${spanDays} days`, sub: `${fmt(p.activeDays)} active days`,
      rows: [["First activity", dateLabel(p.firstActivityAt)], ["Latest activity", dateLabel(p.latestActivityAt)]],
      tip: "Consistency is its own kind of flex.",
    },
    {
      kind: "stat", kicker: "Print life", title: "Your ideas made it to paper.", object: "stack", sticker: "Fresh",
      label: "Pages and copies", value: fmt(p.pages), sub: `Printed in ${year}`,
      rows: [["Print jobs", fmt(p.printJobs)], ["Approx. stack height", `${Math.round(p.pages / 100)} cm`], ["Shop orders", fmt(p.shopOrders)]],
      tip: "From files to finished work — that's the move.",
    },
    {
      kind: "stat", kicker: "Your top three", title: "Your repeat favourites.", object: "ticket", sticker: "Top 3",
      label: "Most requested", value: topThree[0]?.name ?? "Still discovering", sub: "Ranked from recorded product and service activity",
      rows: topThree.map((item, index) => [`#${index + 1} ${item.name}`, fmt(item.count)]),
      tip: "These are the things you came back for.",
    },
    {
      kind: "stat", kicker: "Your creative clock", title: "You had your own rhythm.", object: "ticket", sticker: "Nairobi time",
      label: "Your ordering vibe", value: p.orderingVibe, sub: "Based on recorded order times",
      rows: [["Busiest day", p.busiestDay ?? "Still to discover"], ["Active days", fmt(p.activeDays)]],
      tip: p.orderingVibe === "Early Bird" ? "You got ahead before the day got loud." : p.orderingVibe === "Night-Owl Creator" ? "Late-hour energy. We see you." : "Midday momentum. You made it count.",
    },
    { kind: "monthly", kicker: "A year in motion", title: "Twelve months. One story.", months: p.monthly, busiestMonth: month, tip: "Every month added something to the story." },
    {
      kind: "stat", kicker: "Your top pick", title: "You know what works.", object: "stamp", sticker: "Noma",
      label: "Your number one", value: service, sub: "Your most requested print service",
      rows: [["Busiest month", month], ["Total print jobs", fmt(p.printJobs)]],
      tip: p.busiestMonth ? `${p.busiestMonth} was your busiest month. Noma!` : "Your big month is still coming.",
    },
    {
      kind: "persona", name: persona.name, saying: persona.line,
      facts: [[fmt(p.orders), p.orders === 1 ? "order" : "orders"], [fmt(p.pages), "pages"], [p.busiestMonth?.slice(0, 3) ?? "-", "top month"]],
    },
    {
      kind: "summary", title: `That's your ${year}`, pill: persona.name,
      tiles: [["Orders & jobs", fmt(p.orders)], ["Pages & copies", fmt(p.pages)], ["Top service", service], ["Busiest month", month]],
    },
  ];
}

function WrappedUnavailable() {
  return <main className="grid min-h-[70svh] place-items-center bg-[#061522] px-5 text-center text-white"><section className="max-w-md"><p className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA TECH HUB · ANNUAL RECAP</p><h1 className="mt-4 text-3xl font-black">Your story returns on 1 December.</h1><p className="mt-3 text-sm leading-6 text-white/70">Wrapped is a once-a-year event, open from 1 December to 31 January. Check back when the next story drops.</p><a href="/" className="mt-6 inline-flex rounded-full bg-sky-200 px-5 py-3 text-sm font-bold text-slate-950">Back to Ngara Tech Hub</a></section></main>;
}

function NgaraWrappedPage() {
  const period = Route.useLoaderData();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!period.available) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      setNeedsSignIn(false);
      try {
        // Protected TanStack server functions do not inherit the browser's
        // Supabase session automatically. Forward the current access token.
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (sessionError || !accessToken) {
          if (active) setNeedsSignIn(true);
          return;
        }
        const result = await getNgaraWrapped({
          data: {},
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (active) setData(result);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Your Wrapped could not be loaded. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [period.available]);

  if (!period.available) return <WrappedUnavailable />;
  if (loading) return <main className="grid min-h-[75svh] place-items-center bg-[#061522] px-5 text-center text-white"><p className="text-sm text-white/70">Preparing your Ngara Wrapped…</p></main>;
  if (needsSignIn) return <NgaraGuestAccess year={period.year} />;
  if (error) return <main className="grid min-h-[75svh] place-items-center bg-[#061522] px-5 text-center text-white"><section className="max-w-md"><h1 className="text-2xl font-black">Your story couldn't load.</h1><p role="alert" className="mt-3 text-sm leading-6 text-white/70">{error}</p><button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-full bg-sky-100 px-5 py-3 text-sm font-bold text-slate-950">Try again</button></section></main>;
  if (!data) return null;
  if (data.verificationRequired) return <NgaraWrappedVerificationPrompt email={data.email} year={data.year ?? period.year} />;
  return <NgaraWrappedStories data={data} />;
}


function NgaraGuestAccess({ year }: { year: number }) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setSending(true); setMessage(""); setError("");
    const { error: authError } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/wrapped`, shouldCreateUser: true },
    });
    if (authError) setError("We couldn't send your secure access link. Please check the email and try again.");
    else setMessage("Check your inbox. Open the secure link in this email and your Wrapped will load automatically.");
    setSending(false);
  };
  return <main className="grid min-h-[75svh] place-items-center bg-[#061522] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA TECH HUB WRAPPED · {year}</div><h1 className="mt-5 text-3xl font-black md:text-4xl">Your year had a signal.</h1><p className="mt-4 text-sm leading-6 text-white/70">Enter the email you used for your Ngara orders or print jobs. We'll send one secure link — no password or sign-up form needed.</p><form onSubmit={submit} className="mt-6 space-y-3"><label htmlFor="ngara-wrapped-email" className="sr-only">Email address used for Ngara</label><input id="ngara-wrapped-email" type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-2xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-sky-300"/><button type="submit" disabled={sending || !email.trim()} className="w-full rounded-full bg-sky-100 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{sending ? "Sending secure link…" : "Continue"}</button></form>{message && <p role="status" className="mt-4 text-sm text-sky-200">{message}</p>}{error && <p role="alert" className="mt-4 text-sm text-rose-300">{error}</p>}<p className="mt-5 text-xs leading-5 text-white/45">Only activity linked to this verified email can appear. Your Wrapped stays private; business-wide figures remain owner-only.</p></section></main>;
}

function NgaraWrappedVerificationPrompt({ email, year }: { email: string | null; year: number }) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const resend = async () => {
    if (!email || sending) return;
    setSending(true);
    setMessage("");
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setMessage(error ? error.message : "Verification email sent. Open the latest message and follow its confirmation link, then return here.");
    setSending(false);
  };
  return <main className="grid min-h-[75svh] place-items-center bg-[#061522] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA TECH HUB WRAPPED · {year}</div><h1 className="mt-5 text-3xl font-black md:text-4xl">One quick check first, then your story.</h1><p className="mt-4 text-sm leading-6 text-white/70">We confirm your email or mobile number so your personal recap stays private.</p>{email && <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">{email}</p>}{email && <button type="button" onClick={resend} disabled={sending} className="mt-5 w-full rounded-full bg-sky-100 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{sending ? "Sending…" : "Resend verification email"}</button>}<a href="/account#account-preferences" className="mt-5 block rounded-full border border-white/20 px-5 py-3 text-center text-sm font-semibold">Open account settings to verify your mobile</a>{message && <p role="status" className="mt-4 text-sm text-sky-200">{message}</p>}<a href="/account" className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4">Back to my account</a></section></main>;
}

function NgaraWrappedStories({ data }: { data: any }) {
  const [businessView, setBusinessView] = useState(false);
  const p: Personal = data.personal;
  const year = data.year as number;
  const b = data.business;
  const persona = personaFor(p);
  const shareLine = p.pages >= 100 ? `Your print stack would stand about ${Math.max(1, Math.round(p.pages / 500 * 5))} cm tall.` : persona.line;

  if (businessView && b) {
    return (
      <main className="min-h-[100svh] bg-[#050e17] px-4 py-6 text-white md:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
          <section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]"><div className="flex justify-end md:col-span-2"><button type="button" onClick={()=>setBusinessView(false)} className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80">Back to my personal Wrapped</button></div><div className="rounded-3xl bg-gradient-to-br from-sky-700 via-blue-900 to-slate-950 p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-sky-200"/><p className="text-sm font-bold tracking-[.2em] text-sky-200">PRIVATE OWNER RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">Hii ndio recap yako at Ngara Tech Hub.</h1><p className="mt-4 text-white/70">Aggregated, verified business activity for {year}.</p></div><div className="grid grid-cols-2 gap-3">{[["Orders & jobs",b.orders],["Shop orders",b.shopOrders],["Print jobs",b.printJobs],["Pages & copies",b.pages.toLocaleString("en-KE")],["Collected (KES)",b.collectedKes.toLocaleString("en-KE")],["Unique customers",b.customers]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}<div className="col-span-2 rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="mb-4 text-sm text-white/60">Monthly order activity</p><div className="flex h-40 items-end gap-2">{b.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-sky-700 to-cyan-300" style={{height:`${Math.max(8,count/Math.max(1,...b.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-sky-200">Busiest month: {b.busiestMonth??"No activity recorded"}</p>{b.dataNote&&<p className="mt-2 text-xs text-amber-200">{b.dataNote}</p>}</div></div></section>
          <footer className="text-center text-xs text-white/40">Business-wide analytics are restricted to authorised administrators. Figures use available records dated within {year}.</footer>
        </div>
      </main>
    );
  }

  return (
    <WrappedStories
      year={year}
      slides={slidesFor(p, year)}
      theme={themeForYear(year)}
      logo={<Logo />}
      shareText={`My Ngara Tech Hub Wrapped ${year}: ${persona.name} energy! ${persona.line} #NgaraWrapped${year}`}
      shareLine={shareLine}
      fileName={`ngara-tech-hub-wrapped-${year}.png`}
      ownerButton={
        data.isAdmin ? (
          <button type="button" onClick={() => setBusinessView(true)} className="h-9 rounded-full bg-white px-3 text-xs font-extrabold text-neutral-900">
            Owner view
          </button>
        ) : undefined
      }
    />
  );
}
