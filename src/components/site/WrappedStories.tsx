import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Download, Music2, RotateCcw, Share2, VolumeX, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export type WrappedTheme = {
  brand: string;
  edition?: string;
  font: string;
  /** Dark brand ground. */
  deep: string;
  /** Pale tint, used as paper and for highlights. */
  pale: string;
  accent: string;
  /** Second colour for blobs and the persona ground. */
  pop: string;
  sun: string;
};

export type StorySlide =
  | { kind: "intro"; kicker: string; title: string; note: string }
  | {
      kind: "stat";
      kicker: string;
      title: string;
      /** The printed thing this slide is drawn as. */
      object: "ticket" | "stack" | "stamp";
      sticker: string;
      label: string;
      value: string;
      sub: string;
      rows: Array<[string, string]>;
      tip: string;
    }
  | { kind: "persona"; name: string; saying: string; facts: Array<[string, string]> }
  | { kind: "monthly"; kicker: string; title: string; months: Array<[string, number]>; busiestMonth: string | null; tip: string }
  | { kind: "summary"; title: string; pill: string; tiles: Array<[string, string]> };

const WIDTH = 390;
const HEIGHT = 720;
const SECONDS = 6;

const scallop = (points: number, inner: number) =>
  `polygon(${Array.from({ length: points * 2 }, (_, i) => {
    const a = (Math.PI * i) / points;
    const r = i % 2 ? inner : 50;
    return `${50 + r * Math.cos(a)}% ${50 + r * Math.sin(a)}%`;
  }).join(",")})`;

function Watermark({ text }: { text: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 9 }, (_, i) => (
        <div
          key={i}
          className="whitespace-nowrap text-center font-black uppercase leading-[84px]"
          style={{ fontSize: 76, color: "transparent", WebkitTextStroke: "1px rgba(255,255,255,.09)" }}
        >
          {text}
        </div>
      ))}
    </div>
  );
}

/** The pindo: the repeating border that frames a kanga. */
function pindo(ink: string, dot: string) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26'>` +
    `<path d='M13 1l12 12-12 12L1 13z' fill='${ink}'/><circle cx='13' cy='13' r='4' fill='${dot}'/>` +
    `<circle cx='0' cy='0' r='3' fill='${ink}'/><circle cx='26' cy='0' r='3' fill='${ink}'/>` +
    `<circle cx='0' cy='26' r='3' fill='${ink}'/><circle cx='26' cy='26' r='3' fill='${ink}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** The persona, laid out like a kanga: pindo border, mji in the middle, jina at the foot. */
function Kanga({ slide, theme }: { slide: Extract<StorySlide, { kind: "persona" }>; theme: WrappedTheme }) {
  return (
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.deep }}>
      <div
        className="absolute inset-x-3 bottom-[156px] top-[82px] p-[18px]"
        style={{ backgroundColor: theme.sun, backgroundImage: pindo(theme.deep, theme.pale) }}
      >
        <div className="flex h-full flex-col items-center justify-between border-[5px] p-3 text-center" style={{ background: theme.pale, borderColor: theme.deep }}>
          <p className="text-2xl font-extrabold">You are</p>
          <div className="wr-pop relative grid h-[194px] w-[194px] shrink-0 place-items-center">
            <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full">
              {Array.from({ length: 16 }, (_, i) => (
                <path
                  key={i}
                  d="M0-99C16-86 16-66 0-55-16-66-16-86 0-99Z"
                  fill={i % 2 ? theme.pop : theme.accent}
                  stroke={theme.deep}
                  strokeWidth="2.5"
                  transform={`rotate(${i * 22.5})`}
                />
              ))}
              <circle r="71" fill={theme.deep} />
              <circle r="64" fill="none" stroke={theme.sun} strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" />
            </svg>
            <h1 className="relative w-[156px] text-[24px] font-extrabold leading-[1.1] text-white">{slide.name}</h1>
          </div>
          <dl className="grid w-full grid-cols-3 gap-1">
            {slide.facts.map(([value, label]) => (
              <div key={label}>
                <dd className="text-xl font-extrabold leading-tight">{value}</dd>
                <dt className="text-xs font-semibold leading-tight">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="wr-rise w-full border-[3px] bg-white px-3 py-3 text-base font-extrabold uppercase leading-snug" style={{ borderColor: theme.deep }}>
            {slide.saying}
          </p>
        </div>
      </div>
    </div>
  );
}

type StatSlide = Extract<StorySlide, { kind: "stat" }>;

const valueSize = (value: string, big: number) => (value.length > 14 ? big * 0.45 : value.length > 8 ? big * 0.6 : value.length > 4 ? big * 0.85 : big);

function Intro({ slide, theme, year }: { slide: Extract<StorySlide, { kind: "intro" }>; theme: WrappedTheme; year: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden text-white" style={{ background: theme.deep }}>
      <Watermark text={theme.brand.split(" ")[0]!} />
      <div aria-hidden className="absolute -right-24 top-[170px] h-[390px] w-[390px] rounded-full border-[1px] opacity-20" style={{ borderColor: theme.pale, boxShadow: `0 0 0 28px ${theme.accent}22, 0 0 0 58px ${theme.pop}22` }} />
      <div aria-hidden className="absolute left-7 top-[150px] h-24 w-24 rotate-12 border border-white/20" />
      <div className="absolute inset-x-7 top-[126px] bottom-[126px] flex flex-col justify-between">
        <div className="wr-rise flex items-center justify-between text-[10px] font-black uppercase tracking-[.22em] text-white/65">
          <span>NGARA TECH HUB</span><span>{year} / 01</span>
        </div>
        <div className="wr-editorial-frame relative flex min-h-0 flex-1 flex-col justify-center px-6 py-8">
          <span className="wr-rise inline-flex w-fit items-center gap-2 rounded-full border border-white/35 px-4 py-2 text-[10px] font-extrabold tracking-[.2em]"><span className="h-1.5 w-1.5 rounded-full" style={{background:theme.sun}} /> THE YEAR IN REVIEW</span>
          <p className="wr-rise mt-8 text-lg font-semibold leading-snug text-white/80">{slide.kicker}</p>
          <h1 className="wr-rise mt-4 max-w-full break-words text-[clamp(3.2rem,15vw,4.35rem)] font-semibold leading-[.88] tracking-[-.06em]">{slide.title}</h1>
          <div aria-hidden className="wr-rise mt-8 flex h-2 w-40 overflow-hidden rounded-full">
            {[theme.accent, theme.pop, theme.sun, theme.pale].map((color, i) => <span key={i} className="flex-1" style={{ background: color }} />)}
          </div>
          <p className="wr-rise mt-6 max-w-[24ch] text-base leading-relaxed text-white/85">Products, print &amp; everything in between.</p>
          <div className="wr-rise mt-10 flex items-end justify-between border-t border-white/20 pt-5">
            <p className="max-w-[19ch] text-[10px] font-bold uppercase leading-relaxed tracking-[.16em] text-white/65">{theme.edition ?? "The Blue Hour Edition"}<br/>HIGHLANDS PLAZA · NGARA</p>
            <span className="font-serif text-5xl italic leading-none text-white/75">✳</span>
          </div>
        </div>
        <p className="wr-rise text-center text-[9px] font-bold uppercase tracking-[.3em] text-white/45">A little look back. A lot to celebrate.</p>
      </div>
    </div>
  );
}

/** A counter job ticket: punched, perforated, with a stub. */
function Ticket({ slide, theme }: { slide: StatSlide; theme: WrappedTheme }) {
  const hole = "absolute h-7 w-7 rounded-full";
  return (
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.sun }}>
      <div className="absolute inset-x-6 top-[82px]">
        <p className="text-sm font-bold leading-snug">{slide.kicker}</p>
        <h1 className="wr-rise mt-1 max-w-full break-words text-[clamp(1.45rem,7vw,1.875rem)] font-black leading-[1.05]">{slide.title}</h1>
      </div>
      <div className="wr-feed absolute inset-x-7 bottom-[174px] top-[170px] overflow-hidden overscroll-contain bg-white shadow-[8px_10px_0_rgba(0,0,0,.25)]">
        <div className="flex items-center justify-between px-5 py-3 text-sm font-extrabold text-white" style={{ background: theme.deep }}>
          <span>Job ticket</span>
          <span>{slide.sticker}</span>
        </div>
        <div className="px-4 pb-3 pt-3 text-center">
          <p className="text-base font-bold">{slide.label}</p>
          <p className="break-words [overflow-wrap:anywhere] font-black leading-[1.02] tracking-tight" style={{ fontSize: valueSize(slide.value, 82) }}>{slide.value}</p>
          <p className="mt-1 text-sm text-neutral-500">{slide.sub}</p>
        </div>
        <div className="relative border-t-[3px] border-dashed border-neutral-300">
          <span aria-hidden className={`${hole} -left-3.5 -top-4`} style={{ background: theme.sun }} />
          <span aria-hidden className={`${hole} -right-3.5 -top-4`} style={{ background: theme.sun }} />
        </div>
        <dl className="px-5 py-3">
          {slide.rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-1.5 text-base font-bold">
              <dt className="text-neutral-500">{label}</dt>
              <dd className="text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <div aria-hidden className="mx-5 mb-4 h-9" style={{ background: "repeating-linear-gradient(90deg,#000 0 3px,transparent 3px 6px,#000 6px 7px,transparent 7px 12px)" }} />
      </div>
      <p className="absolute inset-x-7 bottom-[104px] line-clamp-2 text-center text-sm font-extrabold leading-snug">{slide.tip}</p>
    </div>
  );
}

/** A stack of fresh prints on the proofing table, with crop marks and ink bar. */
function Stack({ slide, theme }: { slide: StatSlide; theme: WrappedTheme }) {
  return (
    <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
      <div className="absolute inset-x-7 top-[88px]">
        <p className="text-base font-bold" style={{ color: theme.pale }}>{slide.kicker}</p>
        <h1 className="wr-rise mt-1 text-[30px] font-black leading-[1.1]">{slide.title}</h1>
      </div>
      <div className="absolute left-10 right-10 bottom-[186px] top-[184px] text-neutral-900">
        <div aria-hidden className="wr-fan-a absolute inset-0" style={{ background: theme.pop }} />
        <div aria-hidden className="wr-fan-b absolute inset-0" style={{ background: theme.accent }} />
        <div className="wr-feed absolute inset-0 flex flex-col items-center justify-center gap-1 overflow-hidden bg-white px-3 py-3 text-center shadow-2xl">
          {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "bottom-3 left-3 border-b-2 border-l-2", "bottom-3 right-3 border-b-2 border-r-2"].map((corner) => (
            <span key={corner} aria-hidden className={`absolute h-5 w-5 border-neutral-900 ${corner}`} />
          ))}
          <p className="text-base font-bold">{slide.label}</p>
          <p className="max-w-full break-words [overflow-wrap:anywhere] font-black leading-[1.02] tracking-tight" style={{ fontSize: valueSize(slide.value, 76) }}>{slide.value}</p>
          <p className="mt-2 text-sm text-neutral-500">{slide.sub}</p>
          <div aria-hidden className="mt-2 flex shrink-0">
            {[theme.accent, theme.pop, theme.sun, theme.deep].map((color, i) => (
              <span key={i} className="h-4 w-8" style={{ background: color }} />
            ))}
          </div>
          {slide.rows.map(([label, value]) => (
            <p key={label} className="mt-1 max-w-full break-words text-xs font-bold leading-snug">{label}: {value}</p>
          ))}
        </div>
      </div>
      <p className="absolute inset-x-7 bottom-[104px] line-clamp-2 text-center text-sm font-extrabold leading-snug" style={{ color: theme.pale }}>{slide.tip}</p>
    </div>
  );
}

/** A big rubber stamp pressed on paper. */
function Stamp({ slide, theme }: { slide: StatSlide; theme: WrappedTheme }) {
  return (
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.pale }}>
      <div className="absolute inset-x-7 top-[88px]">
        <p className="text-base font-bold">{slide.kicker}</p>
        <h1 className="wr-rise mt-1 text-[30px] font-black leading-[1.1]">{slide.title}</h1>
      </div>
      <div className="wr-stamp absolute left-[66px] top-[202px] h-[258px] w-[258px]">
        <svg aria-hidden viewBox="-100 -100 200 200" className="absolute inset-0 h-full w-full" fill="none" stroke={theme.deep}>
          <circle r="97" strokeWidth="4" />
          <circle r="90" strokeWidth="1" />
          <circle r="66" strokeWidth="1.5" />
          <path id="wr-ring" d="M0-74a74 74 0 1 1-.1 0" stroke="none" />
          <text fill={theme.deep} stroke="none" fontSize="12" fontWeight="800">
            <textPath href="#wr-ring" textLength="462">{`${theme.brand} \u2605 ${slide.label} \u2605 ${theme.brand} \u2605`}</textPath>
          </text>
        </svg>
        <p className="absolute inset-0 grid place-items-center">
          <span className="block w-[282px] border-y-4 px-3 py-3 text-center font-black uppercase leading-[1.05]" style={{ background: theme.deep, borderColor: theme.accent, color: "#fff", fontSize: slide.value.length > 16 ? 24 : 30 }}>
            {slide.value}
          </span>
        </p>
      </div>
      <div className="absolute inset-x-7 bottom-[104px] text-center">
        {slide.rows.map(([label, value]) => (
          <p key={label} className="text-base font-bold">{label}: {value}</p>
        ))}
        <p className="mt-2 text-base font-extrabold leading-snug">{slide.tip}</p>
      </div>
    </div>
  );
}

/** A poster taped to the wall: the year on one page. */
function Poster({ slide, theme, year }: { slide: Extract<StorySlide, { kind: "summary" }>; theme: WrappedTheme; year: number }) {
  return (
    <div className="absolute inset-0 text-neutral-900" style={{ background: theme.deep }}>
      <div className="absolute inset-x-5 top-[78px] bottom-[154px] flex flex-col overflow-hidden border border-black/15 px-4 pb-4 pt-4 shadow-xl sm:inset-x-6 sm:px-5" style={{ background: theme.pale }}>
        <p className="text-center text-[9px] font-extrabold uppercase tracking-[.2em] opacity-70">{theme.brand} · {year} WRAPPED</p>
        <h1 className="mt-2 text-center text-[clamp(1.65rem,8vw,2.1rem)] font-black leading-none tracking-tight">{slide.title}</h1>
        <div className="mt-3 rounded-xl px-3 py-2 text-center text-sm font-extrabold text-white" style={{ background: theme.deep }}>
          <span className="block truncate">{slide.pill}</span>
        </div>
        <p className="mt-2 line-clamp-1 text-center text-[11px] font-semibold leading-snug opacity-75">A year of making things happen.</p>
        <dl className="mt-3 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2">
          {slide.tiles.slice(0, 4).map(([label, value], i) => (
            <div key={label} className="flex min-h-0 flex-col justify-center overflow-hidden rounded-xl border p-3 text-center" style={{ borderColor: `${theme.deep}33`, background: i === 2 ? `${theme.sun}55` : "rgba(255,255,255,.48)" }}>
              <dt className="text-[10px] font-bold uppercase leading-snug tracking-wide opacity-70">{label}</dt>
              <dd className="mt-1 line-clamp-2 break-words [overflow-wrap:anywhere] text-base font-black leading-tight sm:text-lg">{value}</dd>
            </div>
          ))}
        </dl>
        <div aria-hidden className="mt-3 flex h-2 shrink-0">
          {[theme.accent, theme.sun, theme.pop, theme.deep].map((color, i) => <span key={i} className="flex-1" style={{ background: color }} />)}
        </div>
        <p className="mt-2 text-center text-[9px] font-bold leading-snug opacity-75">Thanks for creating with us — Highlands Plaza, Ngara.</p>
      </div>
    </div>
  );
}

function Monthly({ slide, theme }: { slide: Extract<StorySlide, { kind: "monthly" }>; theme: WrappedTheme }) {
  const max = Math.max(1, ...slide.months.map(([, value]) => value));
  return <div className="absolute inset-0 text-white" style={{ background: theme.deep }}>
    <div className="absolute inset-x-7 top-[88px]"><p className="text-base font-bold" style={{ color: theme.pale }}>{slide.kicker}</p><h1 className="wr-rise mt-1 text-[32px] font-black leading-[1.05]">{slide.title}</h1></div>
    <div className="absolute inset-x-7 top-[218px] bottom-[166px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
      <div className="flex h-[174px] items-end gap-1.5">{slide.months.map(([month, value]) => <div key={month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold text-white/75">{value || ""}</span><div className="w-full rounded-t-md" style={{ height: `${Math.max(value ? 7 : 2, value / max * 160)}px`, background: slide.busiestMonth === month ? theme.sun : theme.accent, opacity: value ? 1 : .2 }} /><span className="text-[9px] font-semibold text-white/65">{month}</span></div>)}</div>
      <p className="mt-5 border-t border-white/15 pt-4 text-sm font-extrabold" style={{ color: theme.sun }}>Busiest month: {slide.busiestMonth ?? "Still to come"}</p>
    </div>
    <p className="absolute inset-x-7 bottom-[104px] line-clamp-2 text-center text-sm font-extrabold leading-snug" style={{ color: theme.pale }}>{slide.tip}</p>
  </div>;
}

function Slide({ slide, theme, year }: { slide: StorySlide; theme: WrappedTheme; year: number }) {
  if (slide.kind === "intro") return <Intro slide={slide} theme={theme} year={year} />;
  if (slide.kind === "persona") return <Kanga slide={slide} theme={theme} />;
  if (slide.kind === "summary") return <Poster slide={slide} theme={theme} year={year} />;
  if (slide.kind === "monthly") return <Monthly slide={slide} theme={theme} />;
  if (slide.object === "ticket") return <Ticket slide={slide} theme={theme} />;
  if (slide.object === "stack") return <Stack slide={slide} theme={theme} />;
  return <Stamp slide={slide} theme={theme} />;
}

/** A 1080×1920 picture of the poster slide. */
function saveCard(slide: Extract<StorySlide, { kind: "summary" }>, theme: WrappedTheme, year: number, fileName: string, shareLine: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const box = (color: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  const fitText = (value: string, maxWidth: number, start: number, min: number) => {
    let size = start;
    do { ctx.font = `900 ${size}px ${theme.font}`; if (ctx.measureText(value).width <= maxWidth) break; size -= 2; } while (size > min);
    return size;
  };
  const write = (value: string, x: number, y: number, size: number, max: number, color: string, align: CanvasTextAlign = "center") => {
    ctx.fillStyle = color; ctx.textAlign = align; ctx.font = `900 ${fitText(value, max, size, 24)}px ${theme.font}`; ctx.fillText(value, x, y, max);
  };
  box(theme.deep, 0, 0, 1080, 1920);
  box(theme.pale, 70, 150, 940, 1620);
  write(`${theme.brand} · ${year} WRAPPED`.toUpperCase(), 540, 250, 34, 850, theme.deep);
  write(slide.title, 540, 365, 82, 850, theme.deep);
  box(theme.deep, 130, 420, 820, 116);
  write(slide.pill, 540, 492, 54, 760, "#fff");
  write("A YEAR OF MAKING THINGS HAPPEN.", 540, 590, 27, 820, theme.deep);
  const tiles = slide.tiles.slice(0, 4);
  const positions = [[130, 680], [560, 680], [130, 1110], [560, 1110]];
  tiles.forEach(([label, value], i) => {
    const [x, y] = positions[i]!;
    box("#ffffff88", x, y, 390, 350);
    ctx.strokeStyle = `${theme.deep}55`; ctx.lineWidth = 4; ctx.strokeRect(x, y, 390, 350);
    write(label.toUpperCase(), x + 195, y + 112, 32, 340, theme.deep);
    write(value, x + 195, y + 220, 58, 340, theme.deep);
  });
  [theme.accent, theme.sun, theme.pop, theme.deep].forEach((color, i) => box(color, 130 + i * 205, 1540, 205, 24));
  write("THANKS FOR CREATING WITH US", 540, 1630, 30, 820, theme.deep);
  write("HIGHLANDS PLAZA · NGARA", 540, 1680, 25, 820, theme.deep);
  if (shareLine) write(shareLine, 540, 1730, 22, 820, theme.deep);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  link.click();
}

/** Paint each slide from local data and vector primitives; never capture the DOM. */
function downloadRenderedSlide(slide: StorySlide, theme: WrappedTheme, year: number, fileName: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1170; canvas.height = 2160;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser could not prepare the PNG image. Please try again.");
  ctx.scale(3, 3);
  const rect = (x:number,y:number,w:number,h:number,color:string) => { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); };
  const round = (x:number,y:number,w:number,h:number,r:number,color:string,stroke?:string) => {
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=color; ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  };
  const fit = (v:string,max:number,size:number,weight=800) => {
    let n=size; ctx.font=weight+" "+n+"px "+theme.font;
    while(ctx.measureText(v).width>max && n>10){n--;ctx.font=weight+" "+n+"px "+theme.font;}
    return n;
  };
  const txt = (v:string,x:number,y:number,size:number,color:string,max:number,align:CanvasTextAlign="left",weight=800) => {
    ctx.fillStyle=color;ctx.textAlign=align;ctx.font=weight+" "+fit(v,max,size,weight)+"px "+theme.font;ctx.fillText(v,x,y,max);
  };
  const wrap = (v:string,x:number,y:number,max:number,size:number,color:string,line= size*1.2,count=2,align:CanvasTextAlign="center",weight=800) => {
    const words=String(v||"").split(/\s+/).filter(Boolean);const out:string[]=[];let current="";
    ctx.font=weight+" "+size+"px "+theme.font;
    words.forEach(word=>{const candidate=current?current+" "+word:word;if(current&&ctx.measureText(candidate).width>max){out.push(current);current=word;}else current=candidate;});
    if(current)out.push(current);
    const shown=out.slice(0,count);
    if(out.length>count&&shown.length){let last=shown[shown.length-1]!;while(last&&ctx.measureText(last+"…").width>max)last=last.slice(0,-1);shown[shown.length-1]=last.trimEnd()+"…";}
    ctx.fillStyle=color;ctx.textAlign=align;ctx.font=weight+" "+size+"px "+theme.font;
    shown.forEach((lineText,i)=>ctx.fillText(lineText,x,y+i*line,max));
  };
  const brand=(light:boolean)=>{txt(theme.brand.toUpperCase(),24,42,12,light?"#fff":theme.deep,230,"left",900);txt(String(year)+" · WRAPPED",366,42,9,light?"#ffffffbb":theme.deep+"99",100,"right",800);};
  const foot=(v:string,color:string,y=650)=>wrap(v,195,y,330,12,color,15,2,"center",800);
  const head=(k:string,t:string,color:string,y=112)=>{txt(k,28,y,13,color,334,"left",800);wrap(t,28,y+34,334,28,color,31,2,"left",900);};
  const barcode=(x:number,y:number,w:number,h:number)=>{let p=x,seed=23;while(p<x+w){seed=(seed*17+13)%97;const bw=seed%3===0?3:seed%2===0?2:1;rect(p,y,bw,h,"#111827");p+=bw+(seed%3===0?3:2);}};

  if(slide.kind==="intro"){
    rect(0,0,390,720,theme.deep);ctx.save();ctx.globalAlpha=.07;
    for(let y=105;y<720;y+=82)txt(theme.brand.split(" ")[0]||"NGARA",195,y,68,"#fff",500,"center",900);ctx.restore();
    ctx.strokeStyle=theme.pale+"44";[190,218].forEach(r=>{ctx.beginPath();ctx.arc(360,340,r,0,Math.PI*2);ctx.stroke();});
    brand(true);round(28,112,334,496,3,theme.deep,theme.pale+"88");round(42,126,306,468,2,theme.pale+"08",theme.pale+"22");
    round(48,164,172,28,14,"rgba(255,255,255,.10)","rgba(255,255,255,.45)");
    txt("2026 · WRAPPED",134,182,10,"#fff",150,"center",900);
    wrap(slide.kicker,52,252,286,19,theme.pale+"dd",24,2,"left",700);
    wrap(slide.title,52,332,286,52,"#fff",48,3,"left",900);
    [theme.accent,theme.pop,theme.sun,theme.pale].forEach((c,i)=>round(52+i*39,492,39,7,3,c));
    wrap("Products, print & everything in between.",52,536,270,15,theme.pale+"e8",19,2,"left",600);
    ctx.strokeStyle=theme.pale+"44";ctx.beginPath();ctx.moveTo(52,566);ctx.lineTo(338,566);ctx.stroke();
    wrap(theme.edition||"The Blue Hour Edition",52,586,220,10,theme.pale+"bb",13,1,"left",800);
    txt("HIGHLANDS PLAZA · NGARA",52,605,9,theme.pale+"bb",220,"left",800);txt("✳",328,589,36,theme.pale+"cc",30,"center",700);
    foot("A little look back. A lot to celebrate.",theme.pale+"bb",670);
  } else if(slide.kind==="persona"){
    rect(0,0,390,720,theme.deep);brand(true);round(12,76,366,548,2,theme.sun);
    ctx.strokeStyle=theme.deep;ctx.lineWidth=4;ctx.strokeRect(22,86,346,528);round(30,96,330,508,1,theme.pale);
    txt("YOU ARE",195,137,19,theme.deep,260,"center",900);
    ctx.fillStyle=theme.deep;ctx.beginPath();ctx.arc(195,280,100,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle=theme.sun;ctx.lineWidth=3;ctx.setLineDash([2,7]);ctx.beginPath();ctx.arc(195,280,88,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    wrap(slide.name,195,272,154,24,"#fff",28,3,"center",900);
    slide.facts.slice(0,3).forEach(([v,l],i)=>{const x=82+i*113;txt(v,x,422,18,theme.deep,100,"center",900);wrap(l,x,440,96,9,theme.deep,11,2,"center",800);});
    round(46,484,298,88,2,"#fff",theme.deep);wrap(slide.saying,195,518,264,15,theme.deep,19,2,"center",900);
    foot("NGARA TECH HUB · THE BLUE HOUR EDITION",theme.pale,666);
  } else if(slide.kind==="summary"){
    rect(0,0,390,720,theme.deep);brand(true);round(20,78,350,548,2,theme.pale,theme.deep+"44");
    txt((theme.brand+" · "+year+" WRAPPED").toUpperCase(),195,110,9,theme.deep,300,"center",900);
    wrap(slide.title,195,151,310,30,theme.deep,32,2,"center",900);round(42,194,306,42,10,theme.deep);
    txt(slide.pill,195,220,13,"#fff",278,"center",900);txt("A YEAR OF MAKING THINGS HAPPEN.",195,258,10,theme.deep+"bb",300,"center",800);
    const pos=[[38,280],[201,280],[38,430],[201,430]];
    slide.tiles.slice(0,4).forEach(([label,value],i)=>{const [x,y]=pos[i]!;round(x,y,151,132,9,i===2?theme.sun+"66":"rgba(255,255,255,.58)",theme.deep+"44");wrap(label.toUpperCase(),x+75,y+34,130,10,theme.deep+"bb",12,2,"center",800);wrap(value,x+75,y+78,130,20,theme.deep,22,3,"center",900);});
    [theme.accent,theme.sun,theme.pop,theme.deep].forEach((c,i)=>rect(44+i*76,578,76,7,c));foot("Thanks for creating with us — Highlands Plaza, Ngara.",theme.deep,610);
  } else if(slide.kind==="monthly"){
    rect(0,0,390,720,theme.deep);brand(true);head(slide.kicker,slide.title,theme.pale,112);
    round(24,218,342,372,16,"rgba(255,255,255,.10)","rgba(255,255,255,.22)");
    const max=Math.max(1,...slide.months.map(([,v])=>v)),top=276,height=174,gap=5,bw=Math.max(8,(306-gap*(slide.months.length-1))/slide.months.length);
    slide.months.forEach(([month,value],i)=>{const x=42+i*(bw+gap),h=Math.max(value?6:2,value/max*height);txt(value?String(value):"",x+bw/2,top+height-h-7,8,theme.pale+"dd",bw+2,"center",800);round(x,top+height-h,bw,h,3,slide.busiestMonth===month?theme.sun:theme.accent);txt(month,x+bw/2,474,8,theme.pale+"bb",bw+5,"center",700);});
    ctx.strokeStyle="rgba(255,255,255,.2)";ctx.beginPath();ctx.moveTo(42,500);ctx.lineTo(348,500);ctx.stroke();
    txt("BUSIEST MONTH",44,526,9,theme.pale+"aa",130,"left",800);txt(slide.busiestMonth||"Still to come",44,552,16,theme.sun,280,"left",900);foot(slide.tip,theme.pale,648);
  } else if(slide.object==="ticket"){
    rect(0,0,390,720,theme.sun);brand(false);head(slide.kicker,slide.title,theme.deep,104);
    round(27,178,336,420,2,"#fff",theme.deep+"55");round(27,178,336,43,2,theme.deep);
    txt("JOB TICKET",46,205,12,"#fff",150,"left",900);txt(slide.sticker,344,205,10,"#fff",120,"right",900);
    txt(slide.label,195,260,15,theme.deep,292,"center",800);wrap(slide.value,195,330,292,42,theme.deep,44,2,"center",900);txt(slide.sub,195,365,11,"#737373",292,"center",600);
    ctx.strokeStyle="#d4d4d4";ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(42,386);ctx.lineTo(348,386);ctx.stroke();ctx.setLineDash([]);
    slide.rows.slice(0,4).forEach(([l,v],i)=>{const y=418+i*31;txt(l,48,y,11,"#737373",140,"left",700);txt(v,342,y,11,theme.deep,190,"right",900);});
    barcode(48,552,294,22);foot(slide.tip,theme.deep,632);
  } else if(slide.object==="stack"){
    rect(0,0,390,720,theme.deep);brand(true);head(slide.kicker,slide.title,theme.pale,110);
    ctx.save();ctx.translate(195,390);ctx.rotate(.07);round(-154,-186,308,372,1,theme.pop);ctx.restore();
    ctx.save();ctx.translate(195,390);ctx.rotate(-.06);round(-154,-186,308,372,1,theme.accent);ctx.restore();
    round(38,214,314,350,2,"#fff",theme.deep+"55");ctx.strokeStyle=theme.deep;
    [[50,226],[340,226],[50,550],[340,550]].forEach(([x,y])=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(x<100?16:-16),y);ctx.moveTo(x,y);ctx.lineTo(x,y+(y<300?16:-16));ctx.stroke();});
    txt(slide.label,195,292,14,theme.deep,270,"center",800);wrap(slide.value,195,365,274,37,theme.deep,40,2,"center",900);
    txt(slide.sub,195,410,11,"#737373",270,"center",600);[theme.accent,theme.pop,theme.sun,theme.deep].forEach((c,i)=>round(113+i*41,438,41,8,1,c));
    slide.rows.slice(0,3).forEach(([l,v],i)=>wrap(l+": "+v,195,476+i*19,270,10,theme.deep,12,1,"center",800));foot(slide.tip,theme.pale,632);
  } else {
    rect(0,0,390,720,theme.pale);brand(false);head(slide.kicker,slide.title,theme.deep,110);
    ctx.strokeStyle=theme.deep;ctx.lineWidth=3;[96,88,65].forEach(r=>{ctx.beginPath();ctx.arc(195,370,r,0,Math.PI*2);ctx.stroke();});
    ctx.fillStyle=theme.deep;ctx.fillRect(50,337,290,66);ctx.strokeStyle=theme.accent;ctx.lineWidth=4;ctx.strokeRect(50,337,290,66);
    wrap(slide.value,195,366,260,22,"#fff",26,2,"center",900);
    slide.rows.slice(0,2).forEach(([l,v],i)=>txt(l+": "+v,195,510+i*22,11,theme.deep,320,"center",800));foot(slide.tip,theme.deep,632);
  }
  const link=document.createElement("a");link.href=canvas.toDataURL("image/png");
  link.download=fileName.replace(/\.svg$/i,"").replace(/\.png$/i,"")+".png";
  document.body.appendChild(link);link.click();link.remove();
}
const buttonStyle = "flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-extrabold";

export function WrappedStories({
  slides,
  theme: initialTheme,
  year,
  logo,
  shareText,
  fileName,
  shareLine = "",
  ownerButton,
}: {
  slides: StorySlide[];
  theme: WrappedTheme;
  year: number;
  logo: ReactNode;
  shareText: string;
  fileName: string;
  shareLine?: string;
  ownerButton?: ReactNode;
}) {
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [progress, setProgress] = useState(0);
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const slideArtworkRef = useRef<HTMLDivElement>(null);
  const [downloadingSlide, setDownloadingSlide] = useState(false);
  const [theme, setTheme] = useState(initialTheme);
  useEffect(() => {
    setTheme(initialTheme);
    let active = true;
    void (supabase as any).from("wrapped_themes").select("theme").eq("year", year).eq("status", "approved").maybeSingle().then((result: { data: { theme?: unknown } | null }) => {
      const data = result.data;
      if (active && data?.theme && typeof data.theme === "object") setTheme({ ...initialTheme, ...(data.theme as Partial<WrappedTheme>) });
    });
    return () => { active = false; };
  }, [initialTheme, year]);
  const audioContext = useRef<AudioContext | null>(null);
  const downAt = useRef(0);
  const last = slides.length - 1;
  const slide = slides[Math.min(index, last)]!;
  const toggleMusic = async () => {
    if (musicOn) {
      setMusicOn(false);
      return;
    }
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return;
    const context = audioContext.current ?? new AudioContextConstructor();
    audioContext.current = context;
    await context.resume();
    setMusicOn(true);
  };

  // A gentle, original ambient arpeggio made with Web Audio: no external track,
  // no autoplay, and no audio asset or third-party music dependency.
  useEffect(() => {
    if (!musicOn) return;
    const context = audioContext.current;
    if (!context) return;
    const progression = [196, 174.61, 220, 164.81];
    let chord = 0;
    const playChord = () => {
      const now = context.currentTime;
      const root = progression[chord % progression.length]!;
      [root, root * 1.25, root * 1.5, root * 2].forEach((frequency, note) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = note === 3 ? "sine" : "triangle";
        oscillator.frequency.setValueAtTime(frequency, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(note === 3 ? 0.012 : 0.018, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 2);
      });
      chord += 1;
    };
    playChord();
    const timer = window.setInterval(playChord, 2200);
    return () => window.clearInterval(timer);
  }, [musicOn]);

  useEffect(() => () => {
    void audioContext.current?.close();
    audioContext.current = null;
  }, []);

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(last, next)));
    setProgress(0);
  };

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT, 1.2));
    fit();
    window.addEventListener("resize", fit);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("resize", fit);
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (held || index === last || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setProgress((p) => p + 100 / (SECONDS * 20)), 50);
    return () => window.clearInterval(timer);
  }, [held, index, last]);

  useEffect(() => {
    if (progress >= 100) go(index + 1);
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onLight = slide.kind === "stat" && slide.object !== "stack";

  const downloadCurrentSlide = async () => {
    if (!slideArtworkRef.current || downloadingSlide) return;
    setDownloadingSlide(true);
    try {
      const safeName = fileName.replace(/\.png$/i, "").replace(/[^a-z0-9-_]+/gi, "-");
      downloadRenderedSlide(slide, theme, year, `${safeName}-slide-${String(index + 1).padStart(2, "0")}.png`);
    } catch (cause) {
      window.alert(cause instanceof Error ? cause.message : "The slide could not be downloaded. Please try again.");
    } finally {
      setDownloadingSlide(false);
    }
  };

  const share = async () => {
    const url = window.location.origin;
    try {
      if (navigator.share) await navigator.share({ title: `${theme.brand} Wrapped`, text: `${shareText} ${shareLine}`.trim(), url });
      else {
        await navigator.clipboard.writeText(`${shareText} ${shareLine} ${url}`.trim());
        setCopied(true);
      }
    } catch {
      /* the visitor closed the share sheet */
    }
  };

  return (
    <main className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-black">
      <style>{`
        @keyframes wr-feed{from{opacity:0;transform:translateY(-40px)}}
        @keyframes wr-thump{from{opacity:0;transform:scale(1.7) rotate(8deg)}}
        @keyframes wr-rise{from{opacity:0;transform:translateY(20px)}}
        @keyframes wr-drop{from{opacity:0;transform:translateY(60px) rotate(0)}to{transform:rotate(-2deg)}}
        @keyframes wr-pop{from{transform:scale(0) rotate(-60deg)}}
        .wr-rise{animation:wr-rise .5s ease-out both}
        .wr-drop{transform:rotate(-2deg);animation:wr-drop .6s cubic-bezier(.2,.8,.2,1) both}
        .wr-feed{animation:wr-feed .6s cubic-bezier(.2,.8,.2,1) both}
        .wr-stamp{transform:rotate(-8deg);animation:wr-thump .45s .25s cubic-bezier(.3,1.3,.5,1) both}
        .wr-fan-a{transform:rotate(9deg)}.wr-fan-b{transform:rotate(-7deg)}
        .wr-pop{animation:wr-pop .6s .3s cubic-bezier(.3,1.5,.5,1) both}
        @media(prefers-reduced-motion:reduce){.wr-rise,.wr-drop,.wr-pop,.wr-feed,.wr-stamp{animation:none}}
        /* Hide the native scroll tracks inside story artwork while retaining touch/keyboard scrolling. */
        .wr-editorial,.wr-editorial *{scrollbar-width:none;-ms-overflow-style:none}
        .wr-editorial *::-webkit-scrollbar{display:none;width:0;height:0}
        .wr-editorial{isolation:isolate;animation:wr-editorial-in .72s cubic-bezier(.2,.75,.25,1) both}
        .wr-editorial:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:10;opacity:.13;background-image:radial-gradient(rgba(255,255,255,.48) .55px,transparent .7px);background-size:5px 5px;mix-blend-mode:soft-light}
        .wr-editorial-frame{border:1px solid rgba(255,255,255,.28);border-radius:2px;box-shadow:inset 0 0 0 5px rgba(255,255,255,.035)}
        .wr-editorial-corner{width:19px;height:19px;border-color:rgba(255,255,255,.78);border-style:solid}
        .wr-editorial-corner-tl{border-width:1px 0 0 1px}.wr-editorial-corner-tr{border-width:1px 1px 0 0}.wr-editorial-corner-bl{border-width:0 0 1px 1px}.wr-editorial-corner-br{border-width:0 1px 1px 0}
        .wr-header-brand-dark{color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.72)}.wr-header-brand-light{color:#111827;text-shadow:0 1px 2px rgba(255,255,255,.8)}.wr-header-brand-dark img{filter:brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0,0,0,.55))}.wr-header-brand-light img{filter:brightness(0) saturate(100%) drop-shadow(0 1px 1px rgba(255,255,255,.65))}.wr-header-brand .wr-header-edition{color:inherit;opacity:.82}.wr-editorial-index{font:italic 18px/1 Georgia,serif;color:rgba(255,255,255,.7)}
        .wr-editorial h1{font-family:Georgia,'Times New Roman',serif;font-weight:600;letter-spacing:-.045em}
        .wr-editorial p{text-wrap:pretty}
        .wr-editorial [class*="shadow"]{filter:drop-shadow(0 12px 18px rgba(0,0,0,.12))}
        .wr-editorial[data-slide-kind="intro"] .wr-editorial-frame{border-color:rgba(255,255,255,.4)}
        .wr-editorial[data-slide-kind="persona"] .wr-editorial-frame,.wr-editorial[data-slide-kind="summary"] .wr-editorial-frame{border-color:rgba(10,42,67,.42)}
        .wr-editorial[data-slide-kind="summary"] .wr-editorial-index,.wr-editorial[data-slide-kind="persona"] .wr-editorial-index{color:rgba(10,42,67,.5)}
        @keyframes wr-editorial-in{from{opacity:0;transform:translateY(16px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
        .wr-header{z-index:30}.wr-header-brand> :first-child{flex-shrink:0}.wr-header-actions button,.wr-header-actions a{white-space:nowrap}
        @media(max-width:480px){.wr-header{inset-inline:10px;gap:5px}.wr-header-brand{gap:5px;max-width:34%}.wr-header-edition{display:none!important}.wr-header-actions{gap:5px}.wr-header-actions>button{height:34px;padding-inline:8px;font-size:10px}.wr-header-actions>button .wr-header-music-label{display:none}.wr-header-owner button{height:34px;padding-inline:8px;font-size:10px}.wr-header-actions>a{width:34px;height:34px}}
        @media(prefers-reduced-motion:reduce){.wr-editorial{animation:none}}

      `}</style>
      <div style={{ width: WIDTH * scale, height: HEIGHT * scale }}>
        <section
          aria-roledescription="carousel"
          aria-label={`${theme.brand} Wrapped, story ${index + 1} of ${slides.length}`}
          className="relative touch-manipulation select-none overflow-hidden"
          style={{ width: WIDTH, height: HEIGHT, transform: `scale(${scale})`, transformOrigin: "top left", fontFamily: theme.font } as CSSProperties}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button,a")) return;
            downAt.current = Date.now();
            setHeld(true);
          }}
          onPointerCancel={() => {
            downAt.current = 0;
            setHeld(false);
          }}
          onPointerUp={(event) => {
            const started = downAt.current;
            downAt.current = 0;
            setHeld(false);
            if (!started || Date.now() - started > 300) return;
            const box = event.currentTarget.getBoundingClientRect();
            go(event.clientX - box.left < box.width * 0.3 ? index - 1 : index + 1);
          }}
        >
          <div ref={slideArtworkRef} key={index} aria-live="polite" className="wr-editorial absolute inset-0 overflow-hidden" data-slide-kind={slide.kind}>
            <Slide slide={slide} theme={theme} year={year} />
            <div aria-hidden className="wr-editorial-frame pointer-events-none absolute inset-[13px] z-20" />
            <div aria-hidden className="wr-editorial-corner wr-editorial-corner-tl pointer-events-none absolute left-[20px] top-[20px] z-20" />
            <div aria-hidden className="wr-editorial-corner wr-editorial-corner-tr pointer-events-none absolute right-[20px] top-[20px] z-20" />
            <div aria-hidden className="wr-editorial-corner wr-editorial-corner-bl pointer-events-none absolute bottom-[20px] left-[20px] z-20" />
            <div aria-hidden className="wr-editorial-corner wr-editorial-corner-br pointer-events-none absolute bottom-[20px] right-[20px] z-20" />
            <div aria-hidden className="wr-editorial-index pointer-events-none absolute right-[24px] top-[78px] z-20">✳</div>
          </div>

          <div className={`absolute inset-x-4 top-3 flex gap-1.5 ${onLight ? "text-neutral-900" : "text-white"}`}>
            {slides.map((_, i) => (
              <span key={i} className="relative h-1 flex-1 overflow-hidden rounded-full">
                <span className="absolute inset-0 bg-current opacity-30" />
                <span className="absolute inset-y-0 left-0 bg-current" style={{ width: `${i < index || (i === index && index === last) ? 100 : i === index ? progress : 0}%` }} />
              </span>
            ))}
          </div>
          <div className="wr-header absolute inset-x-3 top-7 flex min-w-0 items-center justify-between gap-2">
            <div className={`wr-header-brand flex min-w-0 items-center gap-2 px-1 py-1 drop-shadow-sm ${onLight ? "wr-header-brand-light" : "wr-header-brand-dark"}`}>{logo}{theme.edition && <span className="wr-header-edition hidden truncate text-[9px] font-bold uppercase tracking-[.12em] sm:inline">{theme.edition}</span>}</div>
            <div className="wr-header-actions flex shrink-0 items-center gap-1.5">
              {ownerButton && <div className="wr-header-owner shrink-0">{ownerButton}</div>}
              <button
                type="button"
                onClick={() => void toggleMusic()}
                aria-label={musicOn ? "Turn Wrapped music off" : "Turn Wrapped music on"}
                aria-pressed={musicOn}
                title={musicOn ? "Music on" : "Music off"}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-extrabold text-neutral-900"
              >
                {musicOn ? <Music2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                {musicOn ? "Music On" : "Music Off"}
              </button>
              <a href="/" aria-label="Close Wrapped" className="grid h-9 w-9 place-items-center rounded-full bg-white text-neutral-900">
                <X className="h-5 w-5" />
              </a>
            </div>
          </div>

          {slide.kind === "summary" ? (
            <div className="wr-action-dock absolute inset-x-5 bottom-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={share} className={`${buttonStyle} bg-white text-neutral-900`}>
                <Share2 className="h-4 w-4" /> {copied ? "Copied" : "Share"}
              </button>
              <button type="button" onClick={() => void downloadCurrentSlide()} disabled={downloadingSlide} className={buttonStyle} style={{ background: theme.deep, color: "#fff" }}>
                <Download className="h-4 w-4" /> {downloadingSlide ? "Preparing…" : "Download slide"}
              </button>
              <button type="button" onClick={() => saveCard(slide, theme, year, fileName, shareLine)} className={buttonStyle} style={{ background: theme.pale, color: theme.deep }}>
                <Download className="h-4 w-4" /> Save summary card
              </button>
              <button type="button" onClick={() => go(0)} aria-label="Replay" className="col-span-2 flex h-10 items-center justify-center gap-2 rounded-full border border-white/60 text-sm font-extrabold text-white">
                <RotateCcw className="h-4 w-4" /> Replay
              </button>
            </div>
          ) : (
            <div className="absolute inset-x-5 bottom-5 flex gap-2">
              <button type="button" onClick={() => void downloadCurrentSlide()} disabled={downloadingSlide} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-sm font-extrabold" style={{ background: theme.pale, color: theme.deep }}>
                <Download className="h-4 w-4" /> {downloadingSlide ? "Preparing…" : "Download slide"}
              </button>
              <button type="button" onClick={() => go(index + 1)} className={`flex h-12 flex-1 items-center justify-center rounded-full text-sm font-bold ${onLight ? "bg-neutral-900 text-white" : "bg-white text-neutral-900"}`}>
                {index === 0 ? "Tap to start" : "Tap to continue"}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
