// Business contact details. Replace placeholders with the real ones.
export const BUSINESS = {
  name: "Ngara Tech Hub",
  tagline: "Accessories and Prints",
  location: "Highlands Plaza, Ground Floor, Opposite Qwetu Parklands, Ngara, Nairobi",
  // International format, digits only (no +).
  whatsapp: "254769705399",
  phoneDisplay: "+254 769 705 399",
  email: "ngaratechhub18@gmail.com",
  hours: [{ days: "Every day", time: "9:00 AM – 7:00 PM" }],
  // 24h opening window in Nairobi time (EAT, UTC+3).
  openHour: 9,
  closeHour: 19,
  payments: ["M-PESA", "Card", "Cash"],
  mpesaTill: "3393370",
  directions: "https://maps.app.goo.gl/MT26hwy7cs2oDkgE9",
  mapEmbed: "https://www.google.com/maps?q=Highlands+Plaza,+Ngara,+Nairobi,+Kenya&output=embed",
};

export function waLink(message?: string) {
  const base = `https://wa.me/${BUSINESS.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function formatKES(price: number | null | undefined) {
  if (price == null) return "Price on request";
  return `KES ${Number(price).toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;
}

export const PRODUCT_CATEGORIES = [
  "Chargers",
  "Earbuds & Earphones",
  "Screen Protectors",
  "Phone Cases",
  "Cables",
  "Oraimo",
  "Other",
];
