import { useMemo, useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Download, Share2, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getNgaraWrapped2026 } from "@/lib/wrapped.functions";
import { Logo } from "@/components/site/Logo";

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
  if (p.orders === 0) return { name: "The Fresh Start", line: "New here? Karibu. Your story is just getting started." };
  if (p.pages >= 500) return { name: "The Page Machine", line: "Wueh, you and paper? Mko pamoja kabisa." };
  if (p.orders >= 10) return { name: "The Regular", line: "At this point, tunajua order yako kabla useme." };
  if (p.printJobs > p.shopOrders) return { name: "The Print Pro", line: "Ideas zako? Zinafaa kuwa kwa paper." };
  if (p.shopOrders > p.printJobs) return { name: "The Gear Collector", line: "Simu yako iko drip. No debate." };
  return { name: "The All-Rounder", line: "Printing na accessories? You understood the assignment." };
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
  ctx.fillStyle = "#fff"; ctx.fillRect(108, 92, 520, 190);
  text("NgarA Tech HuB.", 210, 58);
  text("Accessories and Prints", 252, 22, "#1677a8");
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
  return <main className="grid min-h-[75svh] place-items-center bg-[#061522] px-4 py-10 text-white"><section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[.06] p-7 shadow-2xl md:p-10"><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA TECH HUB WRAPPED · 2026</div><h1 className="mt-5 text-3xl font-black md:text-4xl">Quick check kwanza, then tuna-rewind.</h1><p className="mt-4 text-sm leading-6 text-white/70">We confirm your email or mobile number so your personal recap stays yours tu.</p>{email && <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm">{email}</p>}{email && <button type="button" onClick={resend} disabled={sending} className="mt-5 w-full rounded-full bg-sky-100 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-50">{sending ? "Sending…" : "Resend verification email"}</button>}<a href="/account#account-preferences" className="mt-5 block rounded-full border border-white/20 px-5 py-3 text-center text-sm font-semibold">Open account settings to verify your mobile</a>{message && <p role="status" className="mt-4 text-sm text-sky-200">{message}</p>}<a href="/account" className="mt-5 block text-center text-sm text-white/60 underline underline-offset-4">Back to my account</a></section></main>;
}

function NgaraWrappedStories({ data }: { data: any }) {
  const [index, setIndex] = useState(0);
  const [businessView, setBusinessView] = useState(false);
  const p: Personal = data.personal;
  const persona = personaFor(p);
  const stories = useMemo(() => [
    { tone: "bg-gradient-to-br from-[#061522] via-[#0b2237] to-[#123b59] text-white", eyebrow: "2026 yako, tumeiweka kwa recap", title: "You made things happen.", value: "", note: "A year of orders, ideas and little wins. Let’s rewind." },
    { tone: "bg-gradient-to-br from-[#4AB1EC] via-[#78c8f1] to-[#d9f2ff] text-[#061522]", eyebrow: "You kept us busy", title: p.orders ? "Ulikuwa rada!" : "First order bado? Karibu kwa team.", value: fmt(p.orders), note: `${plural(p.orders, "time", "times")} this year. Kila visit ilikuwa na mission. Asante kwa kutuamini, maze.` },
    ...(p.pages ? [{ tone: "bg-gradient-to-br from-[#fff] via-[#f5fbff] to-[#d9f2ff] text-[#061522]", eyebrow: "Paper power", title: "Ulipeleka ideas kwa paper.", value: fmt(p.pages), note: `${plural(p.pages, "page or copy", "pages and copies")} — all part of your story.` }] : []),
    ...(p.favouriteService ? [{ tone: "bg-gradient-to-br from-[#061522] via-[#092d49] to-[#13517b] text-white", eyebrow: "Service yako yaani ni hii", title: p.favouriteService, value: "", note: "Hii ndio signature move yako. Unajua mahali ni place." }] : []),
    ...(p.busiestMonth ? [{ tone: "bg-gradient-to-br from-[#4AB1EC] via-[#79cdf4] to-[#b9e9ff] text-[#061522]", eyebrow: "Your busiest month", title: p.busiestMonth, value: "", note: "Hiyo mwezi ulikuwa main character kabisa." }] : []),
    { tone: "bg-gradient-to-br from-white via-[#f3faff] to-[#dcefff] text-[#061522]", eyebrow: "Your vibe ya mwaka", title: persona.name, value: "", note: persona.line },
  ], [p, persona.name, persona.line]);
  const total = stories.length + 1;
  const current = stories[index] ?? stories[0]!;
  const last = index === total - 1;
  const b = data.business;
  const go = (step: number) => setIndex(i => Math.min(total - 1, Math.max(0, i + step)));
  const share = async () => {
    const text = `My Ngara Tech Hub Wrapped 2026: ${persona.name} energy, ${p.orders} ${plural(p.orders, "order", "orders")}! Si mchezo. #NgaraWrapped2026`;
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: "My Ngara Tech Hub Wrapped 2026", text, url });
      else await navigator.clipboard.writeText(`${text} ${url}`);
    } catch { /* the visitor closed the share sheet */ }
  };
  return <main className="relative min-h-[100svh] overflow-hidden bg-[#050e17] px-0 py-0 text-white md:px-8 md:py-6"><style>{`@keyframes wrapped-enter{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}.wrapped-story{animation:wrapped-enter .36s ease-out both}@media(prefers-reduced-motion:reduce){.wrapped-story{animation:none}}`}</style><div className="mx-auto flex w-full max-w-6xl flex-col gap-4 md:gap-6">
    <header className="hidden flex-wrap items-center justify-between gap-3 md:flex"><a href="/" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4"/> Ngara Tech Hub</a><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA WRAPPED · 2026</div>{data.isAdmin&&<button onClick={()=>setBusinessView(v=>!v)} className="rounded-full border border-white/20 px-4 py-2 text-sm">{businessView?"My personal recap":"Business owner recap"}</button>}</header>
    {businessView&&b?<section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]"><div className="flex justify-end md:col-span-2"><button type="button" onClick={()=>setBusinessView(false)} className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80">Back to my personal Wrapped</button></div><div className="rounded-3xl bg-gradient-to-br from-sky-700 via-blue-900 to-slate-950 p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-sky-200"/><p className="text-sm font-bold tracking-[.2em] text-sky-200">PRIVATE OWNER RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">Hii ndio recap yako at Ngara Tech Hub.</h1><p className="mt-4 text-white/70">Aggregated, verified business activity for 2026.</p></div><div className="grid grid-cols-2 gap-3">{[["Orders & jobs",b.orders],["Shop orders",b.shopOrders],["Print jobs",b.printJobs],["Pages & copies",b.pages.toLocaleString("en-KE")],["Collected (KES)",b.collectedKes.toLocaleString("en-KE")],["Unique customers",b.customers]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}<div className="col-span-2 rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="mb-4 text-sm text-white/60">Monthly order activity</p><div className="flex h-40 items-end gap-2">{b.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-sky-700 to-cyan-300" style={{height:`${Math.max(8,count/Math.max(1,...b.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-sky-200">Busiest month: {b.busiestMonth??"No activity recorded"}</p>{b.dataNote&&<p className="mt-2 text-xs text-amber-200">{b.dataNote}</p>}</div></div></section>:<div className="mx-auto w-full max-w-[460px]">
      <section
        aria-roledescription="carousel" aria-label="Your 2026 recap" tabIndex={0}
        onKeyDown={e => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
        onClick={e => { if ((e.target as HTMLElement).closest("button")) return; const r = e.currentTarget.getBoundingClientRect(); go(e.clientX - r.left < r.width * 0.3 ? -1 : 1); }}
        className={`relative flex min-h-[100svh] select-none flex-col overflow-hidden px-7 pb-7 pt-5 sm:min-h-[min(88svh,820px)] sm:rounded-[2rem] sm:px-8 sm:py-7 sm:ring-1 sm:ring-white/10 ${last ? "bg-gradient-to-br from-[#4AB1EC] via-[#8bd5f7] to-[#e4f6ff] text-[#061522]" : current.tone}`}>
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full border-[42px] border-current/10" /><span aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-current opacity-[.06]" /><span aria-hidden className="pointer-events-none absolute right-8 top-32 -rotate-12 text-[10rem] font-black leading-none opacity-[.055]">{String(index+1).padStart(2,"0")}</span>
        <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-current opacity-10" />
        <div className="relative z-20 flex gap-1.5" aria-label={`Story ${index+1} of ${total}`}>{Array.from({ length: total }, (_, i) => <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-current/20"><span className="block h-full rounded-full bg-current transition-all duration-300" style={{width:i<index?"100%":i===index?"100%":"0%",opacity:i<=index?1:.25}}/></span>)}</div>
        <div className="relative z-30 mt-5 flex items-center justify-between"><div className="w-fit rounded-xl bg-white px-3 py-2 text-slate-950 shadow-md"><Logo /></div>{data.isAdmin ? <button type="button" onClick={event => { event.stopPropagation(); setBusinessView(true); }} className="rounded-full border border-current/25 bg-current/5 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em]">Owner view</button> : <span className="rounded-full border border-current/20 px-3 py-1 text-[10px] font-black uppercase tracking-[.18em]">2026 / YOU</span>}</div>
        <div key={index} aria-live="polite" className="wrapped-story relative z-10 flex flex-1 flex-col justify-center py-9">
          {last ? <div className="rounded-3xl bg-white p-6 text-black shadow-[10px_10px_0_#000]">
            <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">Your year</p>
            <h2 className="mt-2 text-3xl font-black">{persona.name}</h2>
            <dl className="mt-5 grid grid-cols-2 gap-4">{[["Orders & jobs", fmt(p.orders)], ["Pages & copies", fmt(p.pages)], ["Shop orders", fmt(p.shopOrders)], ["Print jobs", fmt(p.printJobs)]].map(([label, value]) => <div key={label}><dt className="text-xs text-neutral-500">{label}</dt><dd className="text-2xl font-black">{value}</dd></div>)}</dl>
            <p className="mt-5 border-t pt-3 text-xs text-neutral-500">Only you can see this: recorded spend KES {fmt(p.spentKes)}</p>
          </div> : <>
            <p className="inline-flex w-fit items-center rounded-full border border-current/20 px-3 py-1.5 text-[10px] font-black uppercase tracking-[.2em] opacity-75">{current.eyebrow}</p>
            <h1 className="mt-5 max-w-[11ch] text-[clamp(2.7rem,11vw,4rem)] font-black leading-[.98] tracking-[-.055em]">{current.title}</h1>
            {current.value && <p className="mt-5 break-words text-[clamp(5.5rem,24vw,8rem)] font-black leading-[.86] tracking-[-.08em]">{current.value}</p>}
            <p className="mt-5 max-w-[28ch] text-lg font-medium leading-relaxed opacity-80">{current.note}</p>
          </>}
        </div>
        <div className="relative z-20 flex items-center justify-between gap-3 border-t border-current/15 pt-4">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous" className="rounded-full border border-current/25 bg-current/5 p-3 transition-transform active:scale-95 disabled:opacity-25"><ArrowLeft className="h-4 w-4" /></button>
          {last && <button type="button" onClick={() => setIndex(0)} className="text-sm font-bold underline underline-offset-4">Replay</button>}
          <button type="button" onClick={() => go(1)} disabled={last} aria-label="Next" className="inline-flex items-center gap-2 rounded-full bg-[#061522] px-5 py-3 text-sm font-extrabold text-white shadow-lg transition-transform active:scale-95 disabled:opacity-25"><span>{last?"Finished":"Next story"}</span><ArrowRight className="h-4 w-4" /></button>
        </div>
      </section>
      {last && <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={share} className="flex items-center justify-center gap-2 rounded-full bg-[#4AB1EC] px-4 py-3 text-sm font-bold text-black"><Share2 className="h-4 w-4" /> Share</button>
        <button type="button" onClick={() => downloadCard(p)} className="flex items-center justify-center gap-2 rounded-full border border-white/30 px-4 py-3 text-sm font-bold"><Download className="h-4 w-4" /> Save card</button>
      </div>}
    </div>}
    <footer className="hidden text-center text-xs text-white/35 md:block">Only your verified account can see your personal recap. Business-wide analytics are restricted to authorised administrators. Figures use available records dated within 2026 and update as new activity is recorded.</footer>
  </div></main>;
}
