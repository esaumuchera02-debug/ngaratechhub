/**
 * Licensed stock photography (Pexels License — free for commercial use, no
 * attribution required). Every photo here is a real camera photograph; no
 * AI-generated images. The owner's own shop photos live as separate
 * `.asset.json` pointers in src/assets/ and are always preferred where the
 * page shows the shop itself (About "Our space", "Jobs we've done").
 */
import heroDesktop from "@/assets/stock/hero-desktop.jpg.asset.json";
import heroMobile from "@/assets/stock/hero-mobile.jpg.asset.json";
import bulk from "@/assets/stock/svc-bulk.jpg.asset.json";
import bulkCopy from "@/assets/stock/svc-bulk-copy.jpg.asset.json";
import photocopy from "@/assets/stock/svc-photocopy.jpg.asset.json";
import documents from "@/assets/stock/svc-document.jpg.asset.json";
import photoPrints from "@/assets/stock/svc-photo-prints.jpg.asset.json";
import envelopes from "@/assets/stock/svc-envelopes.jpg.asset.json";
import certificates from "@/assets/stock/svc-certificates.jpg.asset.json";
import letterheads from "@/assets/stock/svc-letterheads.jpg.asset.json";
import posters from "@/assets/stock/svc-posters.jpg.asset.json";
import brochures from "@/assets/stock/svc-brochures.jpg.asset.json";
import campaign from "@/assets/stock/svc-campaign.jpg.asset.json";
import corporate from "@/assets/stock/svc-corporate.jpg.asset.json";
import campaignPosters from "@/assets/stock/campaign-posters-press.jpg.asset.json";
import campaignFlyers from "@/assets/stock/campaign-flyers.jpg.asset.json";
import campaignStickers from "@/assets/stock/campaign-stickers.jpg.asset.json";
import campaignPromo from "@/assets/stock/campaign-promo-rally.jpg.asset.json";
import audPrintStudents from "@/assets/stock/aud-print-students.jpg.asset.json";
import audPrintOffice from "@/assets/stock/aud-print-office.jpg.asset.json";
import audPrintCorporate from "@/assets/stock/aud-print-corporate.jpg.asset.json";
import audPrintPublic from "@/assets/stock/aud-print-public.jpg.asset.json";
import audCopyStudents from "@/assets/stock/aud-copy-students.jpg.asset.json";
import audCopyOffice from "@/assets/stock/aud-copy-office.jpg.asset.json";
import audCopyCorporate from "@/assets/stock/aud-copy-corporate.jpg.asset.json";
import audCopyPublic from "@/assets/stock/aud-copy-public.jpg.asset.json";
import bulkReports from "@/assets/stock/bulk-printed-reports.jpg.asset.json";
import copyPages from "@/assets/stock/copy-printed-pages.jpg.asset.json";
import a3Printing from "@/assets/stock/svc-a3-printing.jpg.asset.json";
import lamination from "@/assets/stock/svc-lamination.jpg.asset.json";
import bulkScanning from "@/assets/stock/svc-bulk-scanning.jpg.asset.json";

// Pexels commercial-use stock portrait for the Shop lifestyle hero.
const audioLifestyle = "https://images.pexels.com/photos/36081251/pexels-photo-36081251.jpeg?auto=compress&cs=tinysrgb&w=1400";

export const PHOTOS = {
  heroDesktop: heroDesktop.url,
  heroMobile: heroMobile.url,
  heroDesktopWebp: "https://images.pexels.com/photos/9550363/pexels-photo-9550363.jpeg?auto=compress&cs=tinysrgb&w=1280&fm=webp 1280w, https://images.pexels.com/photos/9550363/pexels-photo-9550363.jpeg?auto=compress&cs=tinysrgb&w=1920&fm=webp 1920w",
  heroMobileWebp: "https://images.pexels.com/photos/9550363/pexels-photo-9550363.jpeg?auto=compress&cs=tinysrgb&w=640&fm=webp 640w, https://images.pexels.com/photos/9550363/pexels-photo-9550363.jpeg?auto=compress&cs=tinysrgb&w=900&fm=webp 900w",
  bulk: bulk.url,
  bulkCopy: bulkCopy.url,
  photocopy: photocopy.url,
  documents: documents.url,
  photoPrints: photoPrints.url,
  envelopes: envelopes.url,
  certificates: certificates.url,
  letterheads: letterheads.url,
  posters: posters.url,
  brochures: brochures.url,
  campaign: campaign.url,
  corporate: corporate.url,
  campaignPosters: campaignPosters.url,
  campaignFlyers: campaignFlyers.url,
  campaignStickers: campaignStickers.url,
  campaignPromo: campaignPromo.url,
  audPrintStudents: audPrintStudents.url,
  audPrintOffice: audPrintOffice.url,
  audPrintCorporate: audPrintCorporate.url,
  audPrintPublic: audPrintPublic.url,
  audCopyStudents: audCopyStudents.url,
  audCopyOffice: audCopyOffice.url,
  audCopyCorporate: audCopyCorporate.url,
  audCopyPublic: audCopyPublic.url,
  bulkReports: bulkReports.url,
  copyPages: copyPages.url,
  a3Printing: a3Printing.url,
  lamination: lamination.url,
  bulkScanning: bulkScanning.url,
  audioLifestyle,
} as const;

/** Source record for each stock photo (kept for licensing reference). */
export const PHOTO_CREDITS: Record<keyof typeof PHOTOS, { pexelsId: number; by?: string }> = {
  heroDesktop: { pexelsId: 9550363, by: "Criiv India" },
  heroMobile: { pexelsId: 9550363, by: "Criiv India" },
  heroDesktopWebp: { pexelsId: 9550363, by: "Criiv India" },
  heroMobileWebp: { pexelsId: 9550363, by: "Criiv India" },
  bulk: { pexelsId: 357514, by: "Pixabay" },
  bulkCopy: { pexelsId: 9301904, by: "Mikhail Nilov" },
  photocopy: { pexelsId: 9301887, by: "Mikhail Nilov" },
  documents: { pexelsId: 9052597, by: "SHVETS production" },
  photoPrints: { pexelsId: 9219065, by: "PNW Production" },
  envelopes: { pexelsId: 190295, by: "Lum3n" },
  certificates: { pexelsId: 37012315, by: "Nacho Gomez" },
  letterheads: { pexelsId: 8970679, by: "Leeloo The First" },
  posters: { pexelsId: 10897656, by: "Mathilde Langevin" },
  brochures: { pexelsId: 7648514, by: "RDNE Stock project" },
  campaign: { pexelsId: 15904364, by: "Miguel González" },
  corporate: { pexelsId: 7598009, by: "Leeloo The First" },
  campaignPosters: { pexelsId: 40241484, by: "Yara Solis Fuentes" },
  campaignFlyers: { pexelsId: 6565761, by: "cottonbro studio" },
  campaignStickers: { pexelsId: 2783837, by: "Javon Swaby" },
  campaignPromo: { pexelsId: 9566142, by: "Ethan Strunk" },
  audPrintStudents: { pexelsId: 6238045, by: "Monstera Production" },
  audPrintOffice: { pexelsId: 3861077, by: "Andrea Piacquadio" },
  audPrintCorporate: { pexelsId: 7841477, by: "RDNE Stock project" },
  audPrintPublic: { pexelsId: 8475161, by: "Kampus Production" },
  audCopyStudents: { pexelsId: 9158721, by: "Mikhail Nilov" },
  audCopyOffice: { pexelsId: 3791246, by: "Andrea Piacquadio" },
  audCopyCorporate: { pexelsId: 9429549, by: "Monstera Production" },
  audCopyPublic: { pexelsId: 7964541, by: "Felicity Tai" },
  bulkReports: { pexelsId: 6693647, by: "Tima Miroshnichenko" },
  copyPages: { pexelsId: 8512133, by: "Artem Podrez" },
  a3Printing: { pexelsId: 9574509 },
  lamination: { pexelsId: 8761297 },
  bulkScanning: { pexelsId: 9301891, by: "Mikhail Nilov" },
  audioLifestyle: { pexelsId: 36081251 },
};
