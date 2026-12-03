import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BULK_MIN_PAGES, documentPages, bulkOrderValid, type BulkDocument } from "@/lib/service-details";
import { formatKES } from "@/lib/business";

export function BulkDocumentEditor({ documents, onChange, unitPrice, subtotal }: { documents: BulkDocument[]; onChange: (docs: BulkDocument[]) => void; unitPrice: number | undefined; subtotal: number | undefined }) {
  const total = documentPages(documents);
  const valid = bulkOrderValid(documents);
  const change = (index: number, field: keyof BulkDocument, value: string) => {
    onChange(documents.map((doc, i) => i === index ? { ...doc, [field]: Math.min(100000, Math.max(0, Math.floor(Number(value) || 0))) } : doc));
  };
  return (
    <div className="space-y-4">
      {documents.map((doc, i) => (
        <div key={i} className="border-b pb-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Document {i + 1}</p>
            <Button variant="ghost" size="icon" disabled={documents.length === 1} aria-label={`Remove document ${i + 1}`} title="Remove document" onClick={() => onChange(documents.filter((_, n) => n !== i))}><Trash2 /></Button>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3">
            <label className="min-w-0 text-xs text-muted-foreground">Pages per copy<Input className="mt-1 h-11" type="number" min={1} step={1} inputMode="numeric" aria-label={`Document ${i + 1} pages per copy`} value={doc.pages || ""} onChange={(e) => change(i, "pages", e.target.value)} /></label>
            <span className="pb-3 text-muted-foreground">×</span>
            <label className="min-w-0 text-xs text-muted-foreground">Copies<Input className="mt-1 h-11" type="number" min={1} step={1} inputMode="numeric" aria-label={`Document ${i + 1} copies`} value={doc.copies || ""} onChange={(e) => change(i, "copies", e.target.value)} /></label>
          </div>
          <p className="mt-2 text-right text-xs text-muted-foreground">{documentPages([doc]).toLocaleString("en-KE")} pages</p>
        </div>
      ))}
      <Button variant="outline" onClick={() => onChange([...documents, { pages: 1, copies: 1 }])}><Plus /> Add another document</Button>
      <div className="flex items-baseline justify-between border-t pt-4" aria-live="polite">
        <span className="text-sm font-semibold">Total pages</span><strong className="text-2xl text-brand" data-testid="bulk-total">{total.toLocaleString("en-KE")}</strong>
      </div>
      {subtotal !== undefined && unitPrice !== undefined && <div className="flex flex-wrap items-baseline justify-between gap-2" aria-live="polite"><span className="text-sm text-muted-foreground">Pages subtotal · {formatKES(unitPrice)} / page</span><strong className="text-lg text-brand">{formatKES(subtotal)}</strong></div>}
      <p className={valid ? "text-xs text-muted-foreground" : "text-xs text-destructive"} role={valid ? undefined : "status"}>{valid ? "Binding, design and delivery fees confirmed on WhatsApp" : total < BULK_MIN_PAGES ? `Minimum ${BULK_MIN_PAGES} pages · add ${(BULK_MIN_PAGES - total).toLocaleString("en-KE")} more pages` : "Enter at least 1 page and 1 copy for every document"}</p>
    </div>
  );
}