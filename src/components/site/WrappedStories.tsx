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
        className="absolute inset-x-3 bottom-[148px] top-[78px] p-[22px]"
        style={{ backgroundColor: theme.sun, backgroundImage: pindo(theme.deep, theme.pale) }}
      >
        <div className="flex h-full flex-col items-center justify-between border-[5px] p-3 text-center" style={{ background: theme.pale, borderColor: theme.deep }}>
          <p className="text-2xl font-extrabold">You are</p>
          <div className="wr-pop relative grid h-[232px] w-[232px] shrink-0 place-items-center">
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
            <h1 className="relative w-[170px] text-[27px] font-extrabold leading-[1.1] text-white">{slide.name}</h1>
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
      <div className="wr-feed absolute inset-x-7 bottom-[162px] top-[176px] overflow-y-auto overscroll-contain bg-white shadow-[8px_10px_0_rgba(0,0,0,.25)]">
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
      <p className="absolute inset-x-7 bottom-[104px] text-center text-base font-extrabold leading-snug">{slide.tip}</p>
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
      <div className="absolute left-10 right-10 bottom-[178px] top-[190px] text-neutral-900">
        <div aria-hidden className="wr-fan-a absolute inset-0" style={{ background: theme.pop }} />
        <div aria-hidden className="wr-fan-b absolute inset-0" style={{ background: theme.accent }} />
        <div className="wr-feed absolute inset-0 flex flex-col items-center justify-center gap-1 overflow-y-auto bg-white px-4 py-5 text-center shadow-2xl">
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
      <p className="absolute inset-x-7 bottom-[104px] text-center text-base font-extrabold leading-snug" style={{ color: theme.pale }}>{slide.tip}</p>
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
      <div className="wr-stamp absolute left-[50px] top-[198px] h-[290px] w-[290px]">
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
    <div className="absolute inset-x-7 top-[230px] bottom-[158px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
      <div className="flex h-[205px] items-end gap-1.5">{slide.months.map(([month, value]) => <div key={month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] font-bold text-white/75">{value || ""}</span><div className="w-full rounded-t-md" style={{ height: `${Math.max(value ? 7 : 2, value / max * 190)}px`, background: slide.busiestMonth === month ? theme.sun : theme.accent, opacity: value ? 1 : .2 }} /><span className="text-[9px] font-semibold text-white/65">{month}</span></div>)}</div>
      <p className="mt-5 border-t border-white/15 pt-4 text-sm font-extrabold" style={{ color: theme.sun }}>Busiest month: {slide.busiestMonth ?? "Still to come"}</p>
    </div>
    <p className="absolute inset-x-7 bottom-[104px] text-center text-base font-extrabold leading-snug" style={{ color: theme.pale }}>{slide.tip}</p>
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

/** Export the actual rendered story artwork as a crisp, scalable SVG. */
async function downloadRenderedSlide(element: HTMLElement, fileName: string) {
  const clone = element.cloneNode(true) as HTMLElement;
  const inlineComputedStyles = (sourceRoot: HTMLElement, cloneRoot: HTMLElement) => {
    const sources = [sourceRoot, ...Array.from(sourceRoot.querySelectorAll<HTMLElement>("*"))];
    const targets = [cloneRoot, ...Array.from(cloneRoot.querySelectorAll<HTMLElement>("*"))];
    sources.forEach((source, index) => {
      const target = targets[index];
      if (!target) return;
      const computed = window.getComputedStyle(source);
      // A remote image or CSS image URL inside the cloned SVG taints the
      // raster canvas and makes toBlob() fail. Keep self-contained data URLs
      // (including the inline kanga pattern), but omit external image paints.
      target.setAttribute("style", Array.from(computed).map((property) => {
        const value = computed.getPropertyValue(property);
        if (/url\\(/i.test(value) && !/url\\(\\s*["']?data:image\\//i.test(value)) {
          if (/^(background|background-image|border-image|list-style-image|mask|mask-image)$/i.test(property)) return `${property}:none;`;
        }
        return `${property}:${value};`;
      }).join(""));
    });
  };
  inlineComputedStyles(element, clone);

  // Strip any cross-origin raster assets from the export-only clone. The live
  // story remains unchanged; the download still contains all vector artwork
  // and text, without allowing third-party image hosts to taint its canvas.
  clone.querySelectorAll<HTMLImageElement>("img").forEach((image) => {
    const source = image.getAttribute("src") ?? "";
    if (source && !source.startsWith("data:image/") && !source.startsWith("blob:")) {
      const replacement = document.createElement("span");
      replacement.textContent = image.alt || "";
      replacement.setAttribute("style", image.getAttribute("style") ?? "");
      image.replaceWith(replacement);
    }
  });
  clone.querySelectorAll<SVGImageElement>("image").forEach((image) => {
    const href = image.getAttribute("href") ?? image.getAttributeNS("http://www.w3.org/1999/xlink", "href") ?? "";
    if (href && !href.startsWith("data:image/") && !href.startsWith("blob:")) image.remove();
  });

  const brand = element.parentElement?.querySelector<HTMLElement>(".wr-header-brand");
  if (brand) {
    const brandClone = brand.cloneNode(true) as HTMLElement;
    inlineComputedStyles(brand, brandClone);
    brandClone.style.position = "absolute";
    brandClone.style.top = "28px";
    brandClone.style.left = "16px";
    brandClone.style.zIndex = "40";
    brandClone.style.maxWidth = "70%";
    clone.appendChild(brandClone);
  }

  clone.style.position = "relative";
  clone.style.inset = "auto";
  clone.style.width = `${WIDTH}px`;
  clone.style.height = `${HEIGHT}px`;
  clone.style.transform = "none";
  clone.style.animation = "none";
  clone.querySelectorAll<HTMLElement>(".wr-rise,.wr-feed,.wr-pop,.wr-stamp,.wr-editorial").forEach((node) => {
    node.style.animation = "none";
    node.style.transform = "none";
  });

  // Rasterise the complete slide before downloading. SVG files containing
  // foreignObject markup are not reliably previewed by Android gallery apps.
  const serialized = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" width="1170" height="2160" viewBox="0 0 1170 2160"><foreignObject width="390" height="720" transform="scale(3)"><div xmlns="http://www.w3.org/1999/xhtml" style="width:390px;height:720px;overflow:hidden">${serialized}</div></foreignObject></svg>`;
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const image = new Image();
    image.decoding = "async";
    image.src = svgUrl;
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("This browser could not render the Wrapped slide. Please try Chrome or Safari."));
    });

    const canvas = document.createElement("canvas");
    canvas.width = 1170;
    canvas.height = 2160;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not prepare the PNG image. Please try again.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The PNG could not be created. Please try again or use another browser."));
      }, "image/png");
    });
    const pngUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = fileName.replace(/\.svg$/i, ".png");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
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
      await downloadRenderedSlide(slideArtworkRef.current, `${safeName}-slide-${String(index + 1).padStart(2, "0")}.png`);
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
            <div aria-hidden className="wr-editorial-index pointer-events-none absolute right-[35px] top-[88px] z-20">✳</div>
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
