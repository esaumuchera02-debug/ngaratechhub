// Business contact details. Replace placeholders with the real ones.
export const BUSINESS = {
  name: "Ngara Tech Hub",
  tagline: "Accessories and Prints",
  location: "Ngara, Nairobi, Kenya",
  // International format, digits only (no +). PLACEHOLDER — replace with the real WhatsApp number.
  whatsapp: "254700000000",
  phoneDisplay: "+254 700 000 000",
  email: "hello@ngaratechhub.co.ke",
  hours: [
    { days: "Monday – Friday", time: "8:00 AM – 7:00 PM" },
    { days: "Saturday", time: "9:00 AM – 6:00 PM" },
    { days: "Sunday", time: "Closed" },
  ],
  mapEmbed: "https://www.google.com/maps?q=Ngara,+Nairobi,+Kenya&output=embed",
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
