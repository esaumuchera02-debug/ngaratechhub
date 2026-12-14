import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/terms")({
  head: () => ({
    ...pageHead(
      "/terms",
      "Terms of Service — Ngara Tech Hub",
      "Terms for using the Ngara Tech Hub website, shopping for phone accessories and requesting printing services in Nairobi.",
    ),
  }),
  component: Terms,
});

const sections = [
  {
    title: "Using this website",
    paragraphs: [
      "These terms apply when you browse or use the Ngara Tech Hub website. By using the website, you agree to use it lawfully, provide accurate information when placing an order or enquiry, and not interfere with the website, its security or other customers.",
      "If you do not agree with these terms, do not use the website. Nothing in these terms limits rights that cannot lawfully be excluded under Kenyan law.",
    ],
  },
  {
    title: "Products, descriptions and availability",
    paragraphs: [
      "We take reasonable care to keep product descriptions, images, variant details, stock information and prices accurate. Colours and appearance may vary between screens and physical products. Product availability can change before an order is accepted.",
      "If we identify a pricing, stock or description error, we will contact you before taking payment or fulfilling the affected order. You may choose whether to proceed at the corrected details or cancel for a refund where payment has already been made.",
    ],
  },
  {
    title: "Orders and payment",
    paragraphs: [
      "Submitting checkout details is an offer to purchase. An order is not treated as paid until the payment provider confirms the transaction and our system records the confirmation. For M-PESA STK Push, approve the request on your own device and never share your M-PESA PIN with us.",
      "The amount shown at the final checkout step is the amount requested for payment. Any delivery charge or other applicable charge must be shown before you confirm payment. We do not ask customers to send an M-PESA PIN, password or one-time authentication code to staff.",
      "Order updates may be sent using the contact details supplied for the order. These service messages are separate from optional marketing messages.",
    ],
  },
  {
    title: "Pickup and delivery",
    paragraphs: [
      "For shop pickup, no delivery fee applies. For delivery, the checkout identifies that the delivery fee is separate from the M-PESA amount for products. We confirm the exact fee and timing with you before dispatch; the rider collects the agreed delivery fee separately. We will not dispatch at a fee you have not agreed to. You may contact us to cancel before dispatch if you do not accept the quoted fee, subject to applicable law. Delivery estimates are not guarantees unless expressly confirmed as such.",
      `Pickup is from Ngara Tech Hub at ${BUSINESS.location}. Please wait for a ready-for-collection notification before travelling to collect an order.`,
    ],
  },
  {
    title: "Printing and customised work",
    paragraphs: [
      "Printing prices and turnaround depend on the specifications, quantity, materials, finishing and deadline. Where a job requires a quotation or file review, production begins only after the specifications and any required payment or deposit have been agreed.",
      "You are responsible for ensuring that you have the rights and permissions needed to reproduce submitted text, images, logos and other material. Do not submit unlawful, infringing or harmful content. We may decline work that we reasonably believe is unlawful.",
      "Please check proofs and specifications carefully before approving production. This does not remove your legal rights where the service is faulty, not as described or otherwise fails to meet applicable consumer requirements.",
    ],
  },
  {
    title: "Accounts, reviews and website content",
    paragraphs: [
      "Keep your account credentials confidential and notify us if you suspect unauthorised access. You are responsible for activity carried out through your account unless applicable law provides otherwise.",
      "Reviews should reflect genuine experiences and must not contain unlawful, abusive, misleading or private information. We may moderate content against clear rules, but will not remove a review merely because it is negative.",
      "Website text, branding, graphics and other content belong to their respective rights holders. You may not copy or commercially reuse them without permission, except where the law allows.",
    ],
  },
  {
    title: "Cancellations, returns and complaints",
    paragraphs: [
      "Please contact us promptly if you need to change or cancel an order. Whether an order can be changed depends on its fulfilment stage and, for customised printing, whether production has started. Statutory rights relating to defective, incorrect or misdescribed goods and services remain unaffected.",
      "Read our Returns & Refunds Policy for the process. If you have a complaint, contact us using the details below so we can investigate and respond.",
    ],
  },
  {
    title: "Privacy and third-party services",
    paragraphs: [
      "Our Privacy Policy explains how personal information is handled. External services such as payment providers, email services, maps and WhatsApp may apply their own terms and privacy notices when you use them.",
    ],
  },
  {
    title: "Governing law and updates",
    paragraphs: [
      "These terms are governed by the laws of Kenya. Disputes are subject to the jurisdiction of the competent Kenyan courts, without limiting any consumer dispute-resolution rights available under law.",
      "We may update these terms when our services or legal obligations change. The effective date shown on this page identifies the current published version. Material changes will be communicated where required.",
    ],
  },
];

function Terms() {
  return (
    <section className="container-site pb-16 pt-16 md:pt-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-3 text-4xl md:text-5xl">Terms of Service</h1>
      <p className="mt-4 max-w-2xl text-sm text-muted-foreground">Effective date: 14 December 2026. These terms explain the basic rules for using Ngara Tech Hub online shopping and printing services. They do not limit mandatory rights under Kenyan law.</p>
      <div className="mt-10 max-w-3xl space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-bold">{section.title}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph} className="mt-2 text-sm leading-relaxed text-muted-foreground">{paragraph}</p>)}
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm text-muted-foreground">Questions? Contact <a className="font-semibold underline" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a> or <a className="font-semibold underline" href={`https://wa.me/${BUSINESS.whatsapp}`}>WhatsApp {BUSINESS.phoneDisplay}</a>.</p>
      <p className="mt-5 text-sm"><Link to="/privacy" className="font-semibold underline">Privacy Policy</Link> · <Link to="/refunds" className="font-semibold underline">Returns & Refunds</Link></p>
    </section>
  );
}
