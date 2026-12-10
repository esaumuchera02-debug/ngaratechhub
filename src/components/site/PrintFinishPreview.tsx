type Props = {
  size: string;
  paper: string;
  finish: string;
  lamination: string;
  sides: string;
};

/** Live, illustrative 3D-style preview of the selected print and finishing setup. */
export function PrintFinishPreview({ size, paper, finish, lamination, sides }: Props) {
  const finishKey = finish.toLowerCase();
  const isBound = finishKey.includes("spiral");
  const isStapled = finishKey.includes("staple");
  const hasTapeBinding = finishKey.includes("tape");
  const hasThreadBinding = finishKey.includes("thread");
  const isGlossy = lamination !== "No lamination" || paper.toLowerCase().includes("glossy");
  const paperTone = paper.toLowerCase().includes("cream") ? "#f2e6c9" : "#fff";
  return (
    <section aria-label="Live print finishing preview" className="overflow-hidden rounded-xl border bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="eyebrow">Interactive print studio</p><h3 className="mt-1 font-bold">Your finishing preview</h3></div>
        <span className="rounded-full border bg-card px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">Illustrative · updates live</span>
      </div>
      <div className="mt-5 flex min-h-52 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-muted/70 via-background to-muted/40 p-5 [perspective:900px]">
        <div className="relative h-40 w-32 transition-transform duration-500 [transform-style:preserve-3d] hover:[transform:rotateY(-12deg)_rotateX(4deg)]" style={{ transform: "rotateY(-18deg) rotateX(5deg)" }}>
          <div className="absolute inset-0 translate-x-3 translate-y-2 rounded-sm border border-border bg-muted shadow-md" />
          <div className="absolute inset-0 translate-x-1.5 translate-y-1 rounded-sm border border-border bg-card shadow-md" />
          <div className="absolute inset-0 overflow-hidden rounded-sm border border-border shadow-xl" style={{ backgroundColor: paperTone, transform: "translateZ(8px)" }}>
            <div className="absolute inset-x-3 top-4 h-2 rounded-full bg-slate-300/80" />
            <div className="absolute inset-x-3 top-9 h-1 rounded-full bg-slate-300/70" />
            <div className="absolute inset-x-3 top-12 h-1 rounded-full bg-slate-300/70" />
            <div className="absolute inset-x-3 top-[4.5rem] h-10 rounded-sm border border-slate-300/70 bg-slate-200/60" />
            <div className="absolute inset-x-3 bottom-4 h-1 rounded-full bg-slate-300/70" />
            {isGlossy && <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/70 via-transparent to-transparent" />}
          </div>
          {isBound && <div className="absolute -left-2 -top-1 bottom-0 flex w-3 flex-col justify-around" style={{ transform: "translateZ(14px)" }}>{Array.from({ length: 9 }, (_, i) => <span key={i} className="h-2 w-3 rounded-full border-2 border-slate-500 bg-transparent shadow-sm" />)}</div>}
          {isStapled && <span className="absolute left-2 top-2 h-1.5 w-4 rounded-sm border border-slate-500 bg-slate-300 shadow" style={{ transform: "translateZ(16px) rotate(-18deg)" }} />}
          {hasTapeBinding && <div className="absolute -left-1 inset-y-0 w-2 rounded-l-sm border border-slate-400 bg-slate-500/80 shadow" style={{ transform: "translateZ(12px)" }} />}
          {hasThreadBinding && <div className="absolute -left-1 inset-y-2 flex w-2 flex-col justify-around" style={{ transform: "translateZ(13px)" }}>{Array.from({ length: 6 }, (_, i) => <span key={i} className="h-1 w-1 rounded-full bg-slate-600" />)}</div>}
          {lamination !== "No lamination" && <div className="absolute -inset-1 rounded-sm border border-sky-300/80 bg-sky-200/10 shadow-[0_0_14px_rgba(56,189,248,0.18)]" style={{ transform: "translateZ(12px)" }} />}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-md bg-card p-2.5"><span className="text-muted-foreground">Format</span><p className="mt-0.5 font-semibold">{size}</p></div>
        <div className="rounded-md bg-card p-2.5"><span className="text-muted-foreground">Paper</span><p className="mt-0.5 font-semibold">{paper}</p></div>
        <div className="rounded-md bg-card p-2.5"><span className="text-muted-foreground">Finishing</span><p className="mt-0.5 font-semibold">{finish}</p></div>
        <div className="rounded-md bg-card p-2.5"><span className="text-muted-foreground">Surface</span><p className="mt-0.5 font-semibold">{lamination === "No lamination" ? (isGlossy ? "Glossy paper" : "Unlaminated") : lamination + " lamination"}</p></div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{sides} · The preview is a visual guide; final appearance depends on the supplied artwork and confirmed materials.</p>
    </section>
  );
}
