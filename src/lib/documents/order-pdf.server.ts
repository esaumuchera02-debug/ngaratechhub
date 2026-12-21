import { createHmac, timingSafeEqual } from "node:crypto";
import { THERMAL_LOGO } from "./receipt-logo";
import { getDeliveryArea } from "@/lib/delivery-rates";

const SITE_ORIGIN = "https://www.ngaratech.co.ke";
type DocumentClaims = { type: "invoice" | "receipt"; orderId: string; paymentId?: string; paper?: "a4" | "thermal"; exp: number };

function signingSecret() {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Document signing is not configured.");
  return secret;
}
function encode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}
function signature(payload: string) {
  return createHmac("sha256", signingSecret()).update(payload).digest("base64url");
}
export function createDocumentUrl(claims: Omit<DocumentClaims, "exp">, lifetimeDays = 90) {
  const payload = encode(JSON.stringify({ ...claims, exp: Math.floor(Date.now() / 1000) + lifetimeDays * 86400 }));
  return `${SITE_ORIGIN}/api/public/documents/${payload}.${signature(payload)}`;
}
export function verifyDocumentToken(token: string): DocumentClaims | null {
  const [payload, supplied, extra] = token.split(".");
  if (!payload || !supplied || extra) return null;
  try {
    const expected = signature(payload);
    const a = Buffer.from(supplied);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as DocumentClaims;
    if (!claims.orderId || !Number.isInteger(claims.exp) || claims.exp < Math.floor(Date.now() / 1000)) return null;

    if (claims.type !== "invoice" && claims.type !== "receipt") return null;
    return claims;
  } catch {
    return null;
  }
}

type PdfOrder = {
  id: string; customer_name: string; customer_email?: string | null; customer_phone?: string | null;
  amount_kes: number; items?: Array<{ name: string; quantity: number; unit_price_kes: number; phone_model?: string; colour?: string; sale_type?: string }>;
  fulfilment_method?: string | null; delivery_method?: string | null; parcel_destination?: string | null; parcel_service?: string | null; delivery_address?: string | null; delivery_zone?: string | null; delivery_distance_km?: number | null; delivery_fee_kes?: number | null;
  discount_kes?: number | null; online_printing_discount_kes?: number | null; created_at?: string | null; status?: string | null; paid_at?: string | null;
  payment_method?: string | null; payment_reference?: string | null;
  company_name?: string | null; kra_pin?: string | null; billing_contact_person?: string | null;
  billing_email?: string | null; billing_address?: string | null;
};
type PdfPayment = { amount_kes: number; mpesa_receipt_number?: string | null; transaction_date?: string | null; payment_method?: string | null; payment_reference?: string | null; allocations?: Array<{ payment_method: string; amount_kes: number; payment_reference?: string | null; status: string }> };
type PdfLoyalty = { pointsEarned: number; pointsRedeemed: number; previousBalance: number; newBalance: number };
const BLUE = "0.22 0.71 1";
const BLACK = "0 0 0";
const GREY = "0.38 0.42 0.46";
const money = (v: number) => `KES ${Math.round(Number(v || 0)).toLocaleString("en-KE")}`;
function formatDocumentDate(value?: string | null) {
  const parsed = value ? new Date(value) : new Date();
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  try {
    return new Intl.DateTimeFormat("en-KE", {
      timeZone: "Africa/Nairobi",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(safeDate);
  } catch {
    return safeDate.toISOString();
  }
}
const clean = (s: unknown) => Array.from(String(s ?? "").normalize("NFKD")).map((ch) => {
  const code = ch.charCodeAt(0);
  return code >= 32 && code <= 126 ? ch : " ";
}).join("").split(/\s+/).join(" ").trim();
const esc = (s: string) => clean(s).split("\\").join("\\\\").split("(").join("\\(").split(")").join("\\)");
function wrap(s: string, max = 82) {
  const words = clean(s).split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > max && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function text(x: number, y: number, size: number, value: string, color = BLACK, bold = false) {
  return `BT /${bold ? "F2" : "F1"} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${esc(value)}) Tj ET\n`;
}
function rect(x: number, y: number, w: number, h: number, color: string) {
  return `q ${color} rg ${x} ${y} ${w} ${h} re f Q\n`;
}
function line(x1: number, y1: number, x2: number, y2: number, color = "0.88 0.9 0.92") {
  return `q ${color} RG 0.7 w ${x1} ${y1} m ${x2} ${y2} l S Q\n`;
}
function buildPage(order: PdfOrder, kind: "invoice" | "receipt", payment?: PdfPayment, loyalty?: PdfLoyalty) {
  let c = "";
  c += rect(0, 692, 612, 100, BLACK);
  c += text(42, 750, 24, "Accessories & Prints", BLUE, true);
  c += text(42, 729, 9, "NGARA TECH HUB", "1 1 1", true);
  c += text(325, 729, 9, "+254 769 705 399  |  www.ngaratech.co.ke", "1 1 1");
  const isPaidInvoice = kind === "invoice" && (order.status === "paid" || Boolean(order.paid_at));
  const isPendingInvoice = kind === "invoice" && !isPaidInvoice;
  c += text(42, 673, 10, kind === "receipt" ? "OFFICIAL COUNTER PAYMENT RECEIPT" : isPendingInvoice ? "PROFORMA INVOICE" : "OFFICIAL CUSTOMER INVOICE", BLUE, true);
  c += text(42, 642, 22, kind === "receipt" ? "PAYMENT RECEIVED" : isPendingInvoice ? "PAYMENT REQUEST" : "INVOICE", BLACK, true);
  const isWalkIn = (order.items ?? []).some((item) => item.sale_type?.startsWith("walk_in"));
  c += text(42, 620, 10, `Order reference: ${isWalkIn ? "NTH-WI-" : ""}${order.id.slice(0, 8).toUpperCase()}`, GREY);
  const dateValue = kind === "receipt" ? payment?.transaction_date || order.created_at || new Date().toISOString() : order.created_at || new Date().toISOString();
  c += text(42, 604, 10, `Date: ${formatDocumentDate(dateValue)}`, GREY);
  const invoiceNumber = `NTH-INV-${new Intl.DateTimeFormat("en-KE", { timeZone: "Africa/Nairobi", year: "numeric" }).format(order.created_at ? new Date(order.created_at) : new Date())}-${order.id.slice(0, 8).toUpperCase()}`;
  if (kind === "invoice") {
    const created = order.created_at ? new Date(order.created_at) : new Date();
    const due = new Date(created.getTime() + 14 * 86400000);
    c += text(325, 620, 10, `Invoice No: ${invoiceNumber}`, GREY, true);
    c += text(325, 604, 9, `Due: ${formatDocumentDate(due.toISOString()).split(",")[0]} (14 days)`, GREY);
  }
  if (kind === "receipt" && payment) {
    c += rect(42, 540, 528, 48, BLACK);
    c += text(56, 569, 9, "AMOUNT RECEIVED", "0.7 0.75 0.8", true);
    c += text(56, 548, 20, money(payment.amount_kes), BLUE, true);
    c += text(325, 557, 10, `${payment.payment_method === "cash" ? "CASH" : payment.payment_method === "direct_till" ? "DIRECT TILL 3393370" : payment.payment_method === "split" ? "M-PESA + CASH" : "M-PESA"}: ${payment.mpesa_receipt_number || payment.payment_reference || "Verified"}`, "1 1 1", true);
    if (payment.mpesa_receipt_number) c += text(42, 520, 10, `Safaricom receipt: ${payment.mpesa_receipt_number}`, GREY);
    if (payment.allocations?.length) {
      payment.allocations.slice(0, 2).forEach((allocation, index) => {
        const method = allocation.payment_method === "cash" ? "Cash" : "M-PESA STK";
        const ref = allocation.payment_reference ? " · " + allocation.payment_reference : "";
        c += text(42, 505 - index * 12, 8, method + ": " + money(allocation.amount_kes) + ref, GREY);
      });
    }
  }
  const startY = kind === "receipt" ? (payment?.allocations?.length ? 470 : 494) : 572;
  c += text(42, startY, 10, "BILL TO", BLUE, true);
  c += text(42, startY - 18, 11, order.customer_name || "Walk-in Customer", BLACK, true);
  c += text(42, startY - 34, 9, order.customer_phone || "", GREY);
  c += text(42, startY - 49, 9, order.customer_email || "", GREY);
  if (kind === "invoice") {
    if (order.company_name) c += text(42, startY - 64, 9, `Company: ${order.company_name}`, GREY);
    if (order.billing_contact_person) c += text(42, startY - 77, 9, `Attn: ${order.billing_contact_person}`, GREY);
    if (order.kra_pin) c += text(42, startY - 90, 9, `KRA PIN: ${order.kra_pin}`, GREY);
    if (order.billing_email) c += text(42, startY - 103, 9, `Billing email: ${order.billing_email}`, GREY);
    if (order.billing_address) wrap(`Billing address: ${order.billing_address}`, 42).slice(0, 2).forEach((l, i) => { c += text(42, startY - 116 - i * 11, 8, l, GREY); });
  }
  const shipY = startY - (kind === "invoice" ? 126 : 74);
  if (kind === "invoice") {
    const fulfilment = order.fulfilment_method === "delivery" ? (order.delivery_method === "matatu_parcel" ? `MATATU STAGE PARCEL: ${order.parcel_destination || ""} — ${order.parcel_service || ""}` : order.delivery_address || "Delivery address not supplied") : "Ngara Tech Hub shop pickup, Highlands Plaza, Ngara";
    c += text(42, 432, 8, order.fulfilment_method === "delivery" ? (order.delivery_method === "matatu_parcel" ? "MATATU PARCEL STAGE" : "DELIVERY TO") : "COLLECTION", BLUE, true);
    wrap(fulfilment, 43).slice(0, 2).forEach((l, i) => { c += text(42, 419 - i * 10, 7, l, GREY); });
    c += rect(315, 415, 255, 157, "0.95 0.96 0.97");
    c += rect(315, 552, 255, 20, BLACK);
    c += text(328, 559, 9, isPendingInvoice ? "HOW TO PAY  |  LIPA NA M-PESA" : "PAYMENT CONFIRMED", "1 1 1", true);
    if (isPendingInvoice) {
      c += text(328, 535, 8, "BUY GOODS AND SERVICES", GREY, true);
      c += text(328, 508, 21, "TILL 3393370", BLUE, true);
      c += text(328, 491, 8, "Store name: Ngara Tech Hub", BLACK, true);
      c += text(328, 478, 8, `Amount due: ${money(order.amount_kes)}`, BLACK, true);
      c += text(328, 462, 8, "1. Open M-PESA > Lipa na M-PESA", GREY);
      c += text(328, 449, 8, "2. Choose Buy Goods and Services", GREY);
      c += text(328, 436, 8, "3. Enter Till 3393370 and amount", GREY);
      c += text(328, 423, 7, `Reference: ${invoiceNumber}  |  Help: +254 769 705 399`, GREY);
    } else {
      c += text(328, 530, 16, "PAID IN FULL", BLUE, true);
      const method = order.payment_method === "cash" ? "Cash" : order.payment_method === "direct_till" ? "M-PESA Till 3393370" : order.payment_method === "split" ? "M-PESA + Cash" : payment?.mpesa_receipt_number ? "M-PESA STK Push" : "M-PESA / recorded payment";
      c += text(328, 509, 8, `Method: ${method}`, BLACK, true);
      const receiptRef = payment?.mpesa_receipt_number || order.payment_reference || "Verified";
      c += text(328, 493, 8, `Receipt / reference: ${receiptRef}`.slice(0, 48), GREY);
      c += text(328, 477, 8, `Paid: ${formatDocumentDate(payment?.transaction_date || order.paid_at || order.created_at)}`, GREY);
      c += text(328, 454, 9, "BALANCE DUE: KES 0.00", BLUE, true);
    }
  } else {
    c += text(325, startY, 10, order.fulfilment_method === "delivery" ? (order.delivery_method === "matatu_parcel" ? "MATATU PARCEL" : "SHIP TO") : "COLLECTION", BLUE, true);
    c += text(325, startY - 18, 10, order.fulfilment_method === "delivery" ? order.customer_name : "Ngara Tech Hub - Shop pickup", BLACK, true);
    const address = order.fulfilment_method === "delivery" ? order.delivery_address || "" : "Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi";
    wrap(address, 42).slice(0, 3).forEach((l, i) => { c += text(325, shipY - i * 13, 9, l, GREY); });
  }
  const tableY = startY - (kind === "invoice" ? 172 : 120);
  c += line(42, tableY, 570, tableY, BLUE);
  c += text(42, tableY - 17, 9, "ITEM", GREY, true);
  c += text(370, tableY - 17, 9, "QTY", GREY, true);
  c += text(430, tableY - 17, 9, "UNIT", GREY, true);
  c += text(510, tableY - 17, 9, "TOTAL", GREY, true);
  let y = tableY - 38;
  const items = Array.isArray(order.items) ? order.items : [];
  for (const item of items.slice(0, 12)) {
    c += text(42, y, 9, clean(item.name).slice(0, 48), BLACK);
    c += text(375, y, 9, String(item.quantity), BLACK);
    c += text(430, y, 9, money(item.unit_price_kes), BLACK);
    c += text(510, y, 9, money(item.quantity * item.unit_price_kes), BLACK);
    if (item.phone_model) c += text(42, y - 11, 7, `Model: ${clean(item.phone_model)}`, GREY);
    if (item.colour) c += text(42, y - (item.phone_model ? 20 : 11), 7, `Colour: ${clean(item.colour)}`, GREY);
    y -= item.phone_model && item.colour ? 34 : (item.phone_model || item.colour ? 28 : 22);
    c += line(42, y + 8, 570, y + 8);
  }
  y -= 8;
  const subtotal = items.reduce((sum, item) => sum + Number(item.unit_price_kes) * Number(item.quantity), 0);
  c += text(360, y, 9, `Subtotal: ${money(subtotal)}`, GREY);
  y -= 16;
  if (Number(order.online_printing_discount_kes || 0) > 0) { c += text(330, y, 9, `First online print order discount (10%): -${money(Number(order.online_printing_discount_kes))}`, "0.08 0.48 0.25", true); y -= 16; }
  if (Number(order.discount_kes || 0) > 0) { c += text(360, y, 9, `Discount: -${money(Number(order.discount_kes))}`, GREY); y -= 16; }
  if (Number(order.delivery_fee_kes || 0) > 0) { const area = getDeliveryArea(order.delivery_zone || ""); const label = area ? "Delivery: " + area.label + (order.delivery_distance_km ? " (" + order.delivery_distance_km + " km)" : "") + " — " + money(Number(order.delivery_fee_kes)) : "Delivery: " + money(Number(order.delivery_fee_kes)); c += text(360, y, 9, label, GREY); y -= 16; }
  c += rect(350, y - 20, 220, 42, BLACK);
  c += text(362, y + 5, 9, kind === "receipt" ? "AMOUNT PAID" : isPendingInvoice ? "AMOUNT DUE" : "INVOICE TOTAL", "1 1 1", true);
  c += text(455, y - 11, 14, money(kind === "receipt" ? order.amount_kes : order.amount_kes), BLUE, true);
  if (kind === "receipt" && loyalty && (loyalty.pointsEarned > 0 || loyalty.pointsRedeemed > 0 || loyalty.newBalance > 0)) {
    const rewardsY = Math.max(112, y - 48);
    c += rect(42, rewardsY - 8, 528, 38, "0.96 0.97 0.98");
    c += text(54, rewardsY + 17, 9, "NGARA REWARDS", BLUE, true);
    c += text(54, rewardsY + 3, 8, `Earned: +${loyalty.pointsEarned} pts   Redeemed: ${loyalty.pointsRedeemed} pts`, GREY);
    c += text(335, rewardsY + 3, 8, `Balance: ${loyalty.newBalance} pts (KES ${(loyalty.newBalance / 10).toFixed(2)})`, BLACK, true);
    c += text(54, rewardsY - 3, 7, `Previous balance: ${loyalty.previousBalance} pts  |  10 points = KES 1`, GREY);
  }
  c += text(42, 70, 9, "NGARA TECH HUB  |  Highlands Plaza, Ngara, Nairobi, Kenya", BLUE, true);
  c += text(42, 54, 9, "www.ngaratech.co.ke  |  Thank you for shopping with us!", GREY);
  c += text(42, 35, 8, "This document was generated electronically by Ngara Tech Hub.", GREY);
  return c;
}
function buildThermalPage(order: PdfOrder, payment: PdfPayment, loyalty?: PdfLoyalty) {
  const width = 226.77;
  const items = Array.isArray(order.items) ? order.items : [];
  const linesPerItem = items.reduce((sum, item) => sum + wrap(item.name, 30).length + 2, 0);
  const rewardsLines = loyalty && (loyalty.pointsEarned > 0 || loyalty.pointsRedeemed > 0 || loyalty.newBalance > 0) ? 5 : 0;
  const height = Math.max(500, 470 + linesPerItem * 11 + rewardsLines * 12);
  const logoWidth = 96;
  const logoHeight = logoWidth * THERMAL_LOGO.height / THERMAL_LOGO.width;
  const logoX = (width - logoWidth) / 2;
  const logoY = height - logoHeight - 16;
  let y = logoY - 12;
  let c = `q ${logoWidth} 0 0 ${logoHeight} ${logoX} ${logoY} cm /Logo Do Q\n`;
  const put = (value: string, size = 8, bold = false, x = 12) => { c += text(x, y, size, value, BLACK, bold); y -= size + 5; };
  const rule = () => { c += line(12, y, width - 12, y); y -= 10; };
  const isWalkIn = items.some((item) => item.sale_type?.startsWith("walk_in"));
  const dateValue = payment.transaction_date || order.created_at || new Date().toISOString();
  put("Highlands Plaza, Ground Floor", 7);
  put("Opposite Qwetu Parklands, Ngara", 7);
  put("+254 769 705 399", 7);
  put("OFFICIAL PAYMENT RECEIPT", 9, true);
  rule();
  put(`Ref: ${isWalkIn ? "NTH-WI-" : ""}${order.id.slice(0, 8).toUpperCase()}`, 8, true);
  put(formatDocumentDate(dateValue), 7);
  put(`Customer: ${order.customer_name || "Walk-in Customer"}`, 7);
  if (order.customer_phone) put(`Phone: ${order.customer_phone}`, 7);
  rule();
  for (const item of items) {
    for (const nameLine of wrap(item.name, 30)) put(nameLine, 8, true);
    put(`${item.quantity} x ${money(item.unit_price_kes)}   ${money(item.quantity * item.unit_price_kes)}`, 7);
  }
  rule();
  const subtotal = items.reduce((sum, item) => sum + Number(item.unit_price_kes) * Number(item.quantity), 0);
  put(`Subtotal: ${money(subtotal)}`, 8, false, 80);
  if (Number(order.delivery_fee_kes || 0) > 0) { const area = getDeliveryArea(order.delivery_zone || ""); put("Delivery: " + (area ? area.label + (order.delivery_distance_km ? " (" + order.delivery_distance_km + " km)" : "") + " — " : "") + money(Number(order.delivery_fee_kes)), 8, false, 80); }
  if (Number(order.online_printing_discount_kes || 0) > 0) put(`First online print order discount (10%): -${money(Number(order.online_printing_discount_kes))}`, 8, true, 80);
  if (Number(order.discount_kes || 0) > 0) put(`Discount: -${money(Number(order.discount_kes))}`, 8, false, 80);
  put(`TOTAL PAID: ${money(order.amount_kes)}`, 11, true, 55);
  rule();
  const method = payment.payment_method === "cash" ? "CASH" : payment.payment_method === "direct_till" ? "DIRECT TILL 3393370" : payment.payment_method === "split" ? "M-PESA + CASH" : "M-PESA";
  put(`Payment: ${method}`, 8, true);
  const reference = payment.mpesa_receipt_number || payment.payment_reference;
  if (reference) put(`Ref: ${reference}`, 8);
  if (payment.allocations?.length) {
    for (const allocation of payment.allocations) {
      const methodLabel = allocation.payment_method === "cash" ? "Cash" : "M-PESA STK";
      put(methodLabel + ": " + money(allocation.amount_kes) + (allocation.payment_reference ? " (" + allocation.payment_reference + ")" : ""), 7);
    }
    put("BALANCE DUE: KES 0.00", 8, true);
  }
  if (loyalty && (loyalty.pointsEarned > 0 || loyalty.pointsRedeemed > 0 || loyalty.newBalance > 0)) {
    rule();
    put("NGARA REWARDS", 9, true);
    put(`Earned: +${loyalty.pointsEarned} pts  Redeemed: ${loyalty.pointsRedeemed} pts`, 7);
    put(`Previous balance: ${loyalty.previousBalance} pts`, 7);
    put(`New balance: ${loyalty.newBalance} pts`, 8, true);
    put(`Value: KES ${(loyalty.newBalance / 10).toFixed(2)}  |  10 points = KES 1`, 7);
  }
  put("Thank you for shopping with us!", 8, true, 18);
  put("www.ngaratech.co.ke", 7, false, 55);
  return { stream: c, width, height };
}
export function createOrderPdf(order: PdfOrder, kind: "invoice" | "receipt", payment?: PdfPayment, paper: "a4" | "thermal" = "a4", loyalty?: PdfLoyalty) {
  const thermal = kind === "receipt" && paper === "thermal" && payment ? buildThermalPage(order, payment, loyalty) : null;
  const stream = thermal?.stream ?? buildPage(order, kind, payment, loyalty);
  const pageBox = thermal ? `[0 0 ${thermal.width} ${thermal.height}]` : "[0 0 612 792]";
  const imageResource = thermal ? " /XObject << /Logo 7 0 R >>" : "";
  const logoData = `${THERMAL_LOGO.jpegHex.replace(/\s/g, "")}>`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox ${pageBox} /Resources << /Font << /F1 4 0 R /F2 5 0 R >>${imageResource} >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${Buffer.byteLength(stream, "ascii")} >>\nstream\n${stream}endstream`,
    ...(thermal ? [`<< /Type /XObject /Subtype /Image /Width ${THERMAL_LOGO.width} /Height ${THERMAL_LOGO.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${Buffer.byteLength(logoData, "ascii")} >>\nstream\n${logoData}\nendstream`] : []),
  ];
  let pdf = "%PDF-1.4\n% NTH PDF\n";
  const offsets = [0];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, "ascii"));
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "ascii");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Uint8Array(Buffer.from(pdf, "ascii"));
}
