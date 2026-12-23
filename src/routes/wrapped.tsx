import { useMemo, useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Download, Share2, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getNgaraWrapped2026 } from "@/lib/wrapped.functions";

export const Route = createFileRoute("/wrapped")({
  staticData: { sitemap: "exclude-subtree" },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/account" });
  },
  loader: () => getNgaraWrapped2026({ data: {} }),
  head: () => ({ meta: [{ title: "Ngara Tech Hub Wrapped 2026" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: NgaraWrappedPage,
});

type Personal = {
  orders: number; shopOrders: number; printJobs: number; pages: number; spentKes: number;
  favouriteService: string | null; busiestMonth: string | null;
};

const fmt = (n: number) => n.toLocaleString("en-KE");
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function personaFor(p: Personal) {
  if (p.orders === 0) return { name: "The Fresh Start", line: "Your story with us is just getting going." };
  if (p.pages >= 500) return { name: "The Page Machine", line: "When there is paper to move, you move it." };
  if (p.orders >= 10) return { name: "The Regular", line: "We probably know your order before you say it." };
  if (p.printJobs > p.shopOrders) return { name: "The Print Pro", line: "Your ideas look best on paper." };
  if (p.shopOrders > p.printJobs) return { name: "The Gear Collector", line: "Your phone has never been better equipped." };
  return { name: "The All-Rounder", line: "Prints and accessories, you do both." };
}

function downloadCard(p: Personal) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const text = (value: string, y: number, size: number, color = "#000") => {
    ctx.fillStyle = color; ctx.font = `800 ${size}px Manrope, sans-serif`; ctx.fillText(value, 110, y, 860);
  };
  ctx.fillStyle = "#4AB1EC"; ctx.fillRect(0, 0, 1080, 1920);
  ctx.fillStyle = "#000"; ctx.fillRect(84, 224, 940, 1500);
  ctx.fillStyle = "#fff"; ctx.fillRect(56, 196, 940, 1500);
  text("NgarA Tech HuB.", 300, 58);
  text("ACCESSORIES AND PRINTS", 340, 22, "#1677a8");
  text("WRAPPED 2026", 405, 34, "#1677a8");
  text(personaFor(p).name, 530, 84);
  const rows: Array<[string, string]> = [["ORDERS & PRINT JOBS", fmt(p.orders)], ["PAGES & COPIES", fmt(p.pages)],
    ["TOP PRINT SERVICE", p.favouriteService ?? "Still to discover"], ["BUSIEST MONTH", p.busiestMonth ?? "Still to come"]];
  rows.forEach(([label, value], i) => { text(label, 700 + i * 210, 32, "#666"); text(value, 800 + i * 210, 84); });
  text("Accessories and Prints \u00b7 Ngara, Nairobi", 1640, 36, "#1677a8");
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png"); a.download = "ngara-tech-hub-wrapped-2026.png"; a.click();
}

function NgaraWrappedPage() {
  const data = Route.useLoaderData() as any;
  if (data.verificationRequired) return <NgaraWrappedVerificationPrompt email={data.email} />;
  return <NgaraWrappedStories data={data} />;
}

function NgaraWrappedVerificationPrompt({ email }: { email: string | null }) {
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
  return <main className="grid min-h-[75svh] place-items-center bg-[#061522] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA TECH HUB WRAPPED · 2026</div><h1 className="mt-5 text-3xl font-black md:text-4xl">Verify your account to see your recap.</h1><p className="mt-4 text-sm leading-6 text-white/70">We match your personal recap to a verified email address or mobile number so only you can see your order history.</p>{email && <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">{email}</p>}{email && <button type="button" onClick={resend} disabled={sending} className="mt-5 w-full rounded-full bg-sky-100 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{sending ? "Sending…" : "Resend verification email"}</button>}<a href="/account#account-preferences" className="mt-5 block rounded-full border border-white/20 px-5 py-3 text-center text-sm font-semibold">Open account settings to verify your mobile</a>{message && <p role="status" className="mt-4 text-sm text-sky-200">{message}</p>}<a href="/account" className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4">Back to my account</a></section></main>;
}

function NgaraWrappedStories({ data }: { data: any }) {
  const [index, setIndex] = useState(0);
  const [businessView, setBusinessView] = useState(false);
  const p: Personal = data.personal;
  const persona = personaFor(p);
  const stories = useMemo(() => [
    { tone: "bg-black text-white", eyebrow: "Your 2026, wrapped", title: "You made things happen.", value: "", note: "Tap to see your year with us." },
    { tone: "bg-[#4AB1EC] text-black", eyebrow: "Orders and print jobs", title: p.orders ? "You came through" : "Your first order awaits.", value: fmt(p.orders), note: `${plural(p.orders, "time", "times")} this year.` },
    ...(p.pages ? [{ tone: "bg-white text-black", eyebrow: "Paper power", title: "Off the printer:", value: fmt(p.pages), note: `${plural(p.pages, "page or copy", "pages and copies")}, based on your order details.` }] : []),
    ...(p.favouriteService ? [{ tone: "bg-black text-white", eyebrow: "Your go-to print service", title: p.favouriteService, value: "", note: "The one you came back for." }] : []),
    ...(p.busiestMonth ? [{ tone: "bg-[#4AB1EC] text-black", eyebrow: "Your busiest month", title: p.busiestMonth, value: "", note: "You kept us on our toes." }] : []),
    { tone: "bg-white text-black", eyebrow: "Your persona", title: persona.name, value: "", note: persona.line },
  ], [p, persona.name, persona.line]);
  const total = stories.length + 1;
  const current = stories[index] ?? stories[0]!;
  const last = index === total - 1;
  const b = data.business;
  const go = (step: number) => setIndex(i => Math.min(total - 1, Math.max(0, i + step)));
  const share = async () => {
    const text = `My Ngara Tech Hub Wrapped 2026: I'm ${persona.name}, with ${p.orders} ${plural(p.orders, "order", "orders")}. #NgaraWrapped2026`;
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "My Ngara Tech Hub Wrapped 2026", text, url });
      else await navigator.clipboard.writeText(`${text} ${url}`);
    } catch { /* the visitor closed the share sheet */ }
  };
  return <main className="min-h-[calc(100svh-5rem)] bg-neutral-950 px-4 py-8 text-white md:px-8"><style>{`@keyframes wrapped-enter{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}.wrapped-story{animation:wrapped-enter .36s ease-out both}@media(prefers-reduced-motion:reduce){.wrapped-story{animation:none}}`}</style><div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><a href="/" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4"/> Ngara Tech Hub</a><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA WRAPPED · 2026</div>{data.isAdmin&&<button onClick={()=>setBusinessView(v=>!v)} className="rounded-full border border-white/20 px-4 py-2 text-sm">{businessView?"My personal recap":"Business owner recap"}</button>}</header>
    {businessView&&b?<section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]"><div className="rounded-3xl bg-gradient-to-br from-sky-700 via-blue-900 to-slate-950 p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-sky-200"/><p className="text-sm font-bold tracking-[.2em] text-sky-200">PRIVATE OWNER RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">Your year at Ngara Tech Hub.</h1><p className="mt-4 text-white/70">Aggregated, verified business activity for 2026.</p></div><div className="grid grid-cols-2 gap-3">{[["Orders & jobs",b.orders],["Shop orders",b.shopOrders],["Print jobs",b.printJobs],["Pages & copies",b.pages.toLocaleString("en-KE")],["Collected (KES)",b.collectedKes.toLocaleString("en-KE")],["Unique customers",b.customers]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}<div className="col-span-2 rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="mb-4 text-sm text-white/60">Monthly order activity</p><div className="flex h-40 items-end gap-2">{b.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-sky-700 to-cyan-300" style={{height:`${Math.max(8,count/Math.max(1,...b.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-sky-200">Busiest month: {b.busiestMonth??"No activity recorded"}</p>{b.dataNote&&<p className="mt-2 text-xs text-amber-200">{b.dataNote}</p>}</div></div></section>:<div className="mx-auto w-full max-w-md">
      <section
        aria-roledescription="carousel" aria-label="Your 2026 recap" tabIndex={0}
        onKeyDown={e => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
        onClick={e => { if ((e.target as HTMLElement).closest("button")) return; const r = e.currentTarget.getBoundingClientRect(); go(e.clientX - r.left < r.width * 0.3 ? -1 : 1); }}
        className={`relative flex min-h-[560px] select-none flex-col overflow-hidden rounded-[2rem] p-7 ${last ? "bg-[#4AB1EC] text-black" : current.tone}`}>
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-20 h-64 w-64 rounded-full border-[44px] border-[#4AB1EC]/40" />
        <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-current opacity-10" />
        <div className="relative flex gap-1.5">{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full bg-current ${i <= index ? "" : "opacity-25"}`} />)}</div>
        <div className="relative mt-5 inline-flex w-fit flex-col rounded-xl bg-white px-3 py-2 text-slate-950 shadow-md"><span className="text-base font-extrabold tracking-tight">NgarA Tech HuB<span className="text-brand">.</span></span><span className="mt-0.5 text-[9px] font-bold uppercase tracking-[.12em] text-brand">Accessories and Prints</span></div>
        <div key={index} aria-live="polite" className="wrapped-story relative flex flex-1 flex-col justify-center py-8">
          {last ? <div className="rounded-3xl bg-white p-6 text-black shadow-[10px_10px_0_#000]">
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">Your year</p>
            <h2 className="mt-2 text-3xl font-black">{persona.name}</h2>
            <dl className="mt-5 grid grid-cols-2 gap-4">{[["Orders & jobs", fmt(p.orders)], ["Pages & copies", fmt(p.pages)], ["Shop orders", fmt(p.shopOrders)], ["Print jobs", fmt(p.printJobs)]].map(([label, value]) => <div key={label}><dt className="text-xs text-neutral-500">{label}</dt><dd className="text-2xl font-black">{value}</dd></div>)}</dl>
            <p className="mt-5 border-t pt-3 text-xs text-neutral-500">Only you can see this: recorded spend KES {fmt(p.spentKes)}</p>
          </div> : <>
            <p className="text-xs font-bold uppercase tracking-[.2em] opacity-70">{current.eyebrow}</p>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight">{current.title}</h1>
            {current.value && <p className="mt-4 break-words text-8xl font-black tracking-tighter">{current.value}</p>}
            <p className="mt-4 text-lg">{current.note}</p>
          </>}
        </div>
        <div className="relative flex items-center justify-between gap-3">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous" className="rounded-full border border-current p-3 disabled:opacity-30"><ArrowLeft className="h-4 w-4" /></button>
          {last && <button type="button" onClick={() => setIndex(0)} className="text-sm font-bold underline underline-offset-4">Replay</button>}
          <button type="button" onClick={() => go(1)} disabled={last} aria-label="Next" className="rounded-full border border-current p-3 disabled:opacity-30"><ArrowRight className="h-4 w-4" /></button>
        </div>
      </section>
      {last && <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={share} className="flex items-center justify-center gap-2 rounded-full bg-[#4AB1EC] px-4 py-3 text-sm font-bold text-black"><Share2 className="h-4 w-4" /> Share</button>
        <button type="button" onClick={() => downloadCard(p)} className="flex items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-3 text-sm font-bold"><Download className="h-4 w-4" /> Save card</button>
      </div>}
    </div>}
    <footer className="text-center text-xs text-white/35">Only your verified account can see your personal recap. Business-wide analytics are restricted to authorised administrators. Figures use available records dated within 2026 and update as new activity is recorded.</footer>
  </div></main>;
}
