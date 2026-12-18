import { BUSINESS, formatKES } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";

type InvoiceItem = {
  id: string;
  name: string;
  qty: number;
  price: number | null;
  details?: string[];
  pending?: string[];
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}

/** Customer-facing proforma print view. The browser's print dialog can save it as PDF. */
export function CartProformaInvoice({ items, total }: { items: InvoiceItem[]; total: number }) {
  const unavailable = items.some((item) => item.price == null || item.pending?.length);
  const createProforma = () => {
    if (unavailable || !items.length) return;
    const reference = `NTH-PF-${new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14)}`;
    const issued = new Intl.DateTimeFormat("en-KE", { dateStyle: "long", timeZone: "Africa/Nairobi" }).format(new Date());
    const rows = items.map((item) => {
      const amount = (item.price ?? 0) * item.qty;
      return `<tr><td>${escapeHtml(item.name)}${item.details?.length ? `<small>${escapeHtml(item.details.join(" · "))}</small>` : ""}</td><td>${item.qty}</td><td>${formatKES(item.price).replace("KES ", "KES ")}</td><td>${formatKES(amount)}</td></tr>`;
    }).join("");
    const documentHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${reference} · Proforma · Ngara Tech Hub</title><style>
      *{box-sizing:border-box}body{font:14px/1.5 Arial,sans-serif;color:#171717;margin:0;padding:40px}main{max-width:800px;margin:auto}.top{display:flex;justify-content:space-between;gap:24px;border-bottom:2px solid #222;padding-bottom:22px}.muted{color:#666}.ref{font-size:12px;color:#555}h1{font-size:26px;margin:28px 0 8px}table{width:100%;border-collapse:collapse;margin-top:28px}th,td{text-align:left;padding:12px 8px;border-bottom:1px solid #ddd}th{font-size:11px;text-transform:uppercase;color:#555}td:nth-child(n+2),th:nth-child(n+2){text-align:right}small{display:block;color:#666;margin-top:3px}.total{margin:24px 0 0 auto;max-width:300px;display:flex;justify-content:space-between;font-size:19px;font-weight:bold;border-top:2px solid #222;padding-top:14px}.notice{margin-top:32px;padding:16px;background:#f5f5f5;border:1px solid #ddd;font-size:12px}.footer{margin-top:38px;border-top:1px solid #ddd;padding-top:14px;font-size:11px;color:#666}@media print{body{padding:20px}@page{size:A4;margin:14mm}}</style></head><body><main>
      <div class="top"><div><strong style="font-size:20px">${escapeHtml(BUSINESS.name)}</strong><div class="muted">${escapeHtml(BUSINESS.location)}</div><div class="muted">${escapeHtml(BUSINESS.phoneDisplay)} · ${escapeHtml(BUSINESS.email)}</div></div><div style="text-align:right"><strong>PROFORMA INVOICE</strong><div class="ref">${reference}</div><div class="muted">Issued: ${issued}</div></div></div>
      <h1>Order estimate</h1><p class="muted">Prepared from the items currently in your online cart.</p>
      <table><thead><tr><th>Item / specification</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="total"><span>Estimated total</span><span>${formatKES(total)}</span></div>
      <div class="notice"><strong>Important:</strong> This document is a proforma estimate only, not a tax invoice or proof of payment. Prices and stock are subject to final verification by Ngara Tech Hub. Delivery, where applicable, is confirmed separately; eligible Nairobi orders of KES 10,000 or more qualify for free Nairobi delivery under the current promotion. Please contact us to confirm the final quotation and payment instructions before making payment. No payment has been received or order marked as paid by generating this document.</div>
      <div class="footer">Thank you for considering Ngara Tech Hub. KRA PIN and bank-transfer instructions are not displayed because verified business details have not yet been configured for customer documents.</div>
      </main><script>window.addEventListener("load",()=>window.print());</script></body></html>`;
    const popup = window.open("", "_blank");
    if (!popup) return;
    popup.opener = null;
    popup.document.open();
    popup.document.write(documentHtml);
    popup.document.close();
  };
  return (
    <div className="mt-4 rounded-xl border border-border bg-card p-3">
      <Button type="button" variant="outline" className="w-full" disabled={unavailable || !items.length} onClick={createProforma}>
        <FileDown className="mr-2 h-4 w-4" /> Download proforma invoice (PDF)
      </Button>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Opens a print-ready proforma; choose “Save as PDF” in your browser. {unavailable ? "Confirm all item prices before generating it." : "This does not initiate payment or mark your order as paid."}
      </p>
    </div>
  );
}
