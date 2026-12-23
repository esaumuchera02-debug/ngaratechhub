import { useMemo, useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Download, Share2, Sparkles, Trophy } from "lucide-react";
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

function downloadCard(orders: number, prints: number, pages: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#061b2d"/><stop offset=".55" stop-color="#075985"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient></defs><rect width="1080" height="1350" rx="64" fill="url(#g)"/><circle cx="900" cy="220" r="230" fill="#fff" opacity=".12"/><circle cx="170" cy="1120" r="270" fill="#7dd3fc" opacity=".18"/><g fill="#fff" font-family="Arial,sans-serif"><text x="88" y="160" font-size="42" font-weight="700" letter-spacing="8">2026 RECAP</text><text x="88" y="350" font-size="92" font-weight="800">NGARA TECH HUB</text><text x="88" y="470" font-size="54">YOUR YEAR, YOUR IMPACT.</text><text x="88" y="700" font-size="150" font-weight="800">${orders.toLocaleString("en-KE")}</text><text x="96" y="770" font-size="42">ORDERS &amp; PRINT JOBS</text><text x="88" y="980" font-size="130" font-weight="800">${prints.toLocaleString("en-KE")}</text><text x="96" y="1045" font-size="42">PRINT JOBS</text><text x="88" y="1200" font-size="110" font-weight="800">${pages.toLocaleString("en-KE")}</text><text x="96" y="1260" font-size="36">PAGES &amp; COPIES · #NgaraWrapped2026</text></g></svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "ngara-tech-hub-wrapped-2026.svg"; a.click(); URL.revokeObjectURL(url);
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
  const p = data.personal;
  const stories = useMemo(() => [
    { eyebrow:"YOUR 2026, REWOUND",title:"You made things happen.",value:p.orders.toLocaleString("en-KE"),label:"orders and print jobs",note:"Every order was another task moved forward.",accent:"from-sky-300 to-cyan-400" },
    { eyebrow:"PAPER POWER",title:"That is a lot of pages.",value:p.pages.toLocaleString("en-KE"),label:"pages and copies counted",note:"Based on available order specifications.",accent:"from-blue-300 to-sky-500" },
    { eyebrow:"YOUR PRINT STORY",title:p.printJobs ? "You got it in print." : "Your next print job awaits.",value:p.printJobs.toLocaleString("en-KE"),label:"print jobs recorded",note:"A look back at your document and print activity.",accent:"from-cyan-200 to-teal-400" },
    { eyebrow:"THANK YOU",title:"We were glad to be part of your year.",value:"NGARA",label:"Tech Hub · Ngara",note:"Thank you for trusting us with your work in 2026.",accent:"from-sky-200 to-blue-400" },
  ],[p]);
  const current=stories[index], b=data.business;
  const share=async()=>{const text=`My Ngara Tech Hub Wrapped 2026: ${p.orders} orders/print jobs, ${p.pages.toLocaleString("en-KE")} pages/copies. #NgaraWrapped2026`;if(navigator.share)await navigator.share({title:"My Ngara Tech Hub Wrapped 2026",text,url:window.location.href});else if(navigator.clipboard)await navigator.clipboard.writeText(text+" "+window.location.href);};
  return <main className="min-h-[calc(100svh-5rem)] bg-[#061522] px-4 py-8 text-white md:px-8"><style>{`@keyframes wrapped-enter{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}.wrapped-story{animation:wrapped-enter .36s ease-out both}@media(prefers-reduced-motion:reduce){.wrapped-story{animation:none}}`}</style><div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><a href="/" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4"/> Ngara Tech Hub</a><div className="text-xs font-bold tracking-[.22em] text-sky-300">NGARA WRAPPED · 2026</div>{data.isAdmin&&<button onClick={()=>setBusinessView(v=>!v)} className="rounded-full border border-white/20 px-4 py-2 text-sm">{businessView?"My personal recap":"Business owner recap"}</button>}</header>
    {businessView&&b?<section className="grid gap-5 md:grid-cols-[.8fr_1.2fr]"><div className="rounded-3xl bg-gradient-to-br from-sky-700 via-blue-900 to-slate-950 p-7 md:p-10"><Trophy className="mb-8 h-9 w-9 text-sky-200"/><p className="text-sm font-bold tracking-[.2em] text-sky-200">PRIVATE OWNER RECAP</p><h1 className="mt-4 text-4xl font-black md:text-6xl">Your year at Ngara Tech Hub.</h1><p className="mt-4 text-white/70">Aggregated, verified business activity for 2026.</p></div><div className="grid grid-cols-2 gap-3">{[["Orders & jobs",b.orders],["Shop orders",b.shopOrders],["Print jobs",b.printJobs],["Pages & copies",b.pages.toLocaleString("en-KE")],["Collected (KES)",b.collectedKes.toLocaleString("en-KE")],["Unique customers",b.customers]].map(([label,value])=><div key={String(label)} className="rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="text-sm text-white/60">{label}</p><p className="mt-3 text-3xl font-black md:text-4xl">{value}</p></div>)}<div className="col-span-2 rounded-3xl border border-white/10 bg-white/[.06] p-5"><p className="mb-4 text-sm text-white/60">Monthly order activity</p><div className="flex h-40 items-end gap-2">{b.monthly.map(([month,count]:[string,number])=><div key={month} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="w-full rounded-t-lg bg-gradient-to-t from-sky-700 to-cyan-300" style={{height:`${Math.max(8,count/Math.max(1,...b.monthly.map((x:any)=>x[1]))*112)}px`}}/><span className="text-[10px] text-white/60">{month}</span></div>)}</div><p className="mt-3 text-sm text-sky-200">Busiest month: {b.busiestMonth??"No activity recorded"}</p>{b.dataNote&&<p className="mt-2 text-xs text-amber-200">{b.dataNote}</p>}</div></div></section>:<div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <section className="relative flex min-h-[590px] flex-col justify-between overflow-hidden rounded-[2rem] border border-sky-200/10 bg-gradient-to-br from-[#0b4266] via-[#092b46] to-[#061522] p-7 shadow-2xl md:min-h-[680px] md:p-12"><div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl"/><div className="relative flex items-center justify-between gap-3"><div className="flex flex-1 gap-1.5">{stories.map((s,i)=><span key={s.eyebrow} className="h-1.5 flex-1 rounded-full bg-white/15"><span className={`block h-full rounded-full ${i<=index?"bg-sky-200":"bg-transparent"}`}/></span>)}</div><span className="ml-3 text-xs text-white/50">{index+1}/{stories.length}</span></div><div key={index} className="wrapped-story relative py-12"><p className="text-xs font-bold tracking-[.24em] text-sky-200">{current.eyebrow}</p><h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.02] tracking-tight md:text-6xl">{current.title}</h1><div className={`mt-12 inline-block bg-gradient-to-r ${current.accent} bg-clip-text text-7xl font-black tracking-tight text-transparent md:text-9xl`}>{current.value}</div><p className="mt-3 text-lg font-semibold">{current.label}</p><p className="mt-4 max-w-xl text-sm leading-6 text-white/55">{current.note}</p></div><div className="relative flex items-center justify-between gap-3"><button onClick={()=>setIndex(i=>Math.max(0,i-1))} disabled={index===0} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm disabled:opacity-30"><ArrowLeft className="h-4 w-4"/> Back</button><button onClick={()=>setIndex(i=>Math.min(stories.length-1,i+1))} disabled={index===stories.length-1} className="inline-flex items-center gap-2 rounded-full bg-sky-100 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-30">Next <ArrowRight className="h-4 w-4"/></button></div></section>
      <aside className="flex flex-col gap-3"><div className="rounded-3xl border border-white/10 bg-white/[.05] p-6"><Sparkles className="h-6 w-6 text-sky-300"/><h2 className="mt-4 text-xl font-bold">Your year at a glance</h2><div className="mt-5 space-y-4">{[["Orders & jobs",p.orders],["Shop orders",p.shopOrders],["Print jobs",p.printJobs],["Pages & copies",p.pages.toLocaleString("en-KE")],["Recorded spend",`KES ${p.spentKes.toLocaleString("en-KE")}`]].map(([label,value])=><div key={String(label)} className="flex items-center justify-between gap-3 border-b border-white/10 pb-3 text-sm"><span className="text-white/55">{label}</span><strong>{value}</strong></div>)}</div></div><div className="rounded-3xl border border-white/10 bg-white/[.05] p-6"><h2 className="font-bold">Share your recap</h2><p className="mt-2 text-sm text-white/55">Your share card includes your order, print-job and page totals. Spending details stay private.</p><button onClick={share} className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-sky-100 px-4 py-3 text-sm font-bold text-slate-950"><Share2 className="h-4 w-4"/> Share recap</button><button onClick={()=>downloadCard(p.orders,p.printJobs,p.pages)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-3 text-sm"><Download className="h-4 w-4"/> Download share card</button></div></aside>
    </div>}
    <footer className="text-center text-xs text-white/35">Only your verified account can see your personal recap. Business-wide analytics are restricted to authorised administrators. Figures use available records dated within 2026 and update as new activity is recorded.</footer>
  </div></main>;
}
