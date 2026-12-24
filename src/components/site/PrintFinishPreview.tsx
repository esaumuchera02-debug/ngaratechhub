import { useEffect, useRef, useState } from "react";

type Props = {
  compact?: boolean;
  size: string;
  paper: string;
  finish: string;
  sides: string;
  printedSides: number;
  physicalSheets: number;
  documents: number;
  type: string;
  documentPreviewUrl?: string | undefined;
  documentPreviewType?: string | undefined;
  documentName?: string | undefined;
};

type PdfPage = {
  getViewport: (options: { scale: number }) => { width: number; height: number };
  render: (options: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }) => { promise: Promise<void>; cancel?: () => void };
};
type PdfDocument = { getPage: (page: number) => Promise<PdfPage> };
type PdfJs = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument: (source: { url: string }) => { promise: Promise<PdfDocument>; destroy?: () => void };
};

function FirstPagePreview({ url, type, name }: { url?: string | undefined; type?: string | undefined; name?: string | undefined }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<PdfDocument>; destroy?: () => void } | undefined;
    let renderTask: { cancel?: () => void } | undefined;
    const canvas = canvasRef.current;
    if (!url || !canvas) { setStatus("idle"); return; }
    if (type?.startsWith("image/")) { setStatus("ready"); return; }
    if (type !== "application/pdf" && !name?.toLowerCase().endsWith(".pdf")) { setStatus("idle"); return; }
    setStatus("loading");
    void (async () => {
      try {
        const moduleUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";
        const pdfjs = await import(/* @vite-ignore */ moduleUrl) as unknown as PdfJs;
        if (cancelled) return;
        pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
        loadingTask = pdfjs.getDocument({ url });
        const pdf = await loadingTask.promise;
        if (cancelled) return;
        const page = await pdf.getPage(1);
        if (cancelled || !canvasRef.current) return;
        const viewport = page.getViewport({ scale: 1.5 });
        const target = canvasRef.current;
        target.width = Math.ceil(viewport.width);
        target.height = Math.ceil(viewport.height);
        const context = target.getContext("2d");
        if (!context) throw new Error("Canvas is unavailable");
        renderTask = page.render({ canvasContext: context, viewport });
        await (renderTask as unknown as { promise: Promise<void> }).promise;
        if (!cancelled) setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      renderTask?.cancel?.();
      void loadingTask?.destroy?.();
    };
  }, [url, type, name]);

  if (url && type?.startsWith("image/")) {
    return <img src={url} alt={name ? `First page of ${name}` : "Uploaded document preview"} className="absolute inset-0 h-full w-full object-contain" />;
  }
  return <div className="absolute inset-0 bg-white">
    <canvas ref={canvasRef} aria-label={name ? `First page preview of ${name}` : "First page PDF preview"} className="absolute inset-0 h-full w-full object-contain" />
    {(!url || status === "idle") && <div className="absolute inset-0 grid place-items-center bg-white p-2 text-center text-[9px] font-medium text-slate-400">Your document’s first page will appear here</div>}
    {status === "loading" && <div className="absolute inset-0 grid place-items-center bg-white/90 p-2 text-center text-[9px] font-medium text-slate-500">Rendering first page…</div>}
    {status === "error" && <div className="absolute inset-0 grid place-items-center bg-white/90 p-2 text-center text-[9px] text-slate-500">Couldn’t render this PDF preview. The file is still attached to your order.</div>}
  </div>;
}

export function PrintFinishPreview({ compact = false, size, paper, finish, sides, printedSides, physicalSheets, documents, type, documentPreviewUrl, documentPreviewType, documentName }: Props) {
  const key = finish.toLowerCase(), spiral = key.includes("spiral"), staple = key.includes("staple"), tape = key.includes("tape"), thread = key.includes("thread");
  const cream = paper.toLowerCase().includes("cream"), glossy = paper.toLowerCase().includes("glossy");
  const depth = Math.max(2, Math.min(22, Math.round(Math.log2(Math.max(1, physicalSheets)) * 3)));
  const layers = Array.from({ length: Math.min(8, Math.max(2, Math.ceil(depth / 3))) }, (_, i) => i);
  return <section aria-label="Live 3D document preview" className={`w-full overflow-hidden rounded-lg border bg-card ${compact ? "p-2" : "p-4 md:p-5"}`}>
    <div className={`flex items-center justify-center overflow-hidden rounded-md bg-gradient-to-br from-muted/70 via-background to-muted/40 [perspective:1000px] ${compact ? "min-h-[190px] p-3" : "min-h-[300px] p-6 md:min-h-[360px] md:p-8"}`}>
      <div className={`relative [transform-style:preserve-3d] ${compact ? "h-36 w-28" : "h-56 w-40 md:h-64 md:w-44"}`} style={{ transform: "rotateY(-22deg) rotateX(7deg)" }}>
        {layers.map(i => <div key={i} className="print-stack-layer absolute inset-0 rounded-sm border border-slate-300 shadow-sm" style={{ backgroundColor: cream ? "#f2e6c9" : "#fff", transform: "translateZ(" + (-i * depth / layers.length) + "px) translate(" + i * .5 + "px," + i * .45 + "px)" }} />)}
        <div className="print-stack-cover absolute inset-0 overflow-hidden rounded-sm border border-slate-300 shadow-xl" style={{ backgroundColor: cream ? "#f2e6c9" : "#fff", transform: "translateZ(3px)" }}>
          <div
            data-paper={paper}
            data-print-colour={type}
            className={`absolute inset-[5%] overflow-hidden rounded-[2px] border border-slate-200 shadow-inner bg-white ${type === "Black & white" ? "[&_canvas]:grayscale [&_img]:grayscale" : "[&_canvas]:saturate-[1.2] [&_img]:saturate-[1.2]"}`}
            style={{ backgroundColor: cream ? "#f2e6c9" : "#ffffff" }}
          >
            <FirstPagePreview url={documentPreviewUrl} type={documentPreviewType} name={documentName} />
            {cream && <div className="pointer-events-none absolute inset-0 bg-amber-300/35 mix-blend-multiply" />}
            {glossy && <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/70 via-transparent to-transparent" />}
          </div>
        </div>
        {spiral && <div className="print-binding-spine absolute -left-2 -top-1 bottom-0 flex w-3 flex-col justify-around" style={{ transform: "translateZ(8px)" }}>{Array.from({ length: 9 }, (_, i) => <span key={i} className="h-2 w-3 rounded-full border-2 border-slate-500 bg-transparent" />)}</div>}
        {staple && <span className="absolute left-2 top-2 h-1.5 w-4 rounded-sm border border-slate-500 bg-slate-300" style={{ transform: "translateZ(9px) rotate(-18deg)" }} />}
        {tape && <div className="print-binding-spine absolute -left-1 inset-y-0 w-2 rounded-l-sm border border-slate-400 bg-slate-500/80" style={{ transform: "translateZ(8px)" }} />}
        {thread && <div className="absolute -left-1 inset-y-0 flex w-2 flex-col justify-around rounded-l-sm bg-amber-800/90 px-[2px]" style={{ transform: "translateZ(8px)" }}>{Array.from({ length: 7 }, (_, i) => <span key={i} className="h-px w-full bg-amber-100/90" />)}</div>}
      </div>
    </div>
    <div className={`mt-3 grid grid-cols-2 gap-2 text-xs ${compact ? "hidden" : ""}`}>
      <div className="rounded-md bg-background p-2"><span className="text-muted-foreground">Printed sides</span><p className="font-semibold">{(printedSides ?? 0).toLocaleString("en-KE")}</p></div>
      <div className="rounded-md bg-background p-2"><span className="text-muted-foreground">Physical sheets</span><p className="font-semibold">{(physicalSheets ?? 0).toLocaleString("en-KE")}</p></div>
      <div className="rounded-md bg-background p-2"><span className="text-muted-foreground">Documents</span><p className="font-semibold">{(documents ?? 0).toLocaleString("en-KE")}</p></div>
      <div className="rounded-md bg-background p-2"><span className="text-muted-foreground">Finish</span><p className="font-semibold">{finish}</p></div>
    </div>
    <p className={`mt-2 text-[10px] text-muted-foreground ${compact ? "sr-only" : ""}`}>{size} · {paper} · {type} · {sides}. Preview uses your uploaded first page; stack depth is illustrative.</p>
  </section>;
}
