import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    ...pageHead(
      "/privacy",
      "Privacy Policy — Ngara Tech Hub, Ngara, Nairobi",
      "How Ngara Tech Hub collects, uses, stores and shares personal information when you shop, order printing, contact us or use a customer account.",
    ),
  }),
  component: Privacy,
});

const sections = [
  {
    title: "Who we are and how to contact us",
    paragraphs: [
      `This notice applies to the Ngara Tech Hub website and the phone accessories, online ordering and printing services offered through it. Our shop is at ${BUSINESS.location}. For privacy questions or to exercise your data rights, contact ${BUSINESS.email} or WhatsApp ${BUSINESS.phoneDisplay}.`,
      "This website identifies the trading name Ngara Tech Hub. It does not publish a company registration number or separate legal-entity name; we will provide verified entity details through the appropriate business channel where required.",
    ],
  },
  {
    title: "Personal information we may collect",
    paragraphs: [
      "Depending on how you use the site, information may include your name, email address, phone number, account and authentication identifiers, order details, products and quantities, billing and delivery details, payment status and M-PESA transaction references, customer support messages, printing specifications and files you choose to upload.",
      "We may also process product reviews, loyalty and rewards activity, referral or discount eligibility records, consent preferences, and technical information needed to operate and secure the website, such as device, browser, log and security-event information.",
      "Do not send us your M-PESA PIN, account password, one-time passcode or other authentication secret. We do not need these to process an order.",
    ],
  },
  {
    title: "Why we use information",
    paragraphs: [
      "We use information to create and manage customer accounts; process orders and payments; send payment, collection, delivery and receipt updates; arrange printing work; respond to enquiries; provide customer support; administer loyalty rewards and discounts; moderate reviews; prevent fraud and protect the website; maintain business and accounting records; and meet legal obligations.",
      "Marketing is optional and is not a condition of buying from us. The current customer-facing marketing opt-in is for WhatsApp messages; you can withdraw it through your account WhatsApp preferences or by contacting us. Order confirmations, receipts, payment notices and other service emails are transactional, not marketing. We do not currently operate an email newsletter or marketing email campaign.",
    ],
  },
  {
    title: "Lawful grounds for processing",
    paragraphs: [
      "Depending on the purpose, we rely on taking steps to enter into or perform a contract with you, compliance with legal obligations, legitimate interests such as securing and improving the service and handling customer enquiries, or your consent where consent is the appropriate legal basis. We do not treat every processing activity as consent-based.",
    ],
  },
  {
    title: "Payments and service providers",
    paragraphs: [
      "M-PESA payments are initiated and confirmed through the payment services and Safaricom Daraja integration. We receive transaction and payment-status information needed to reconcile your order; we do not receive or store your M-PESA PIN.",
      "The website uses Supabase/Lovable Cloud services for application data, authentication and private file handling, and Lovable’s managed email service for account and transactional messages. When an authorised staff member requests an AI-assisted draft reply to a printing enquiry, the customer name, service and enquiry message are sent to Lovable’s AI Gateway and the configured OpenAI model to generate a draft; staff must review and edit it, and it is not sent automatically. Google Ads technology may be used for advertising measurement only after marketing consent. Google Fonts is requested for typography. The Contact page loads the Google Map only after you select the map-loading control. WhatsApp is opened when you choose a WhatsApp link.",
      "These providers process information under their own terms and, where applicable, our service arrangements. Some providers may process information outside Kenya. We take steps to use appropriate safeguards for cross-border transfers where required by applicable data protection law.",
      "We do not sell personal information. We may disclose information where necessary to provide a service, comply with law, protect rights or respond to a lawful request.",
    ],
  },
  {
    title: "Printing files and customer documents",
    paragraphs: [
      "Files submitted for printing are used to review, quote, produce and fulfil the requested job, and to provide related support. Access should be limited to personnel who need the files to perform the work. Do not upload identity documents or other sensitive material unless it is necessary for the service you requested.",
      "Printing files are not intended for public display. Contact us if you believe a file has been exposed or accessed improperly.",
    ],
  },
  {
    title: "Cookies and browser storage",
    paragraphs: [
      "The site uses essential browser storage for core functions such as the shopping cart, theme and recent order convenience features. Optional Google Ads marketing technology is controlled by your cookie preferences. You can review or change those preferences using Cookie Settings in the footer.",
      "The Cookie Policy describes the browser storage and third-party resources identified in the current website implementation.",
    ],
  },
  {
    title: "How long we keep information",
    paragraphs: [
      "We keep personal information only for as long as it is reasonably needed for the purpose for which it was collected, including order fulfilment, customer support, security, accounting, tax and other legal obligations, and the establishment or defence of legal claims. Retention periods vary by record type. We are reviewing and documenting a formal retention schedule; please contact us if you need information about a particular record.",
      "When information is no longer required, we take reasonable steps to delete it or remove identifying details, subject to legal retention duties and other lawful exceptions.",
    ],
  },
  {
    title: "Your data protection rights",
    paragraphs: [
      "Subject to applicable law, you may ask for access to your personal data, correction of inaccurate or incomplete information, deletion where erasure is available, restriction of processing, objection to processing, or withdrawal of consent. You may also raise a complaint with the Office of the Data Protection Commissioner in Kenya.",
      `To make a request, email ${BUSINESS.email} with the subject “Privacy request” and describe what you need. We may need to verify your identity before disclosing or changing information. We will respond within the time required by applicable law. Some records may need to be retained where the law requires it.`,
    ],
  },
  {
    title: "Children's personal data",
    paragraphs: [
      "The website is not designed to profile children or market products directly to them. Account registration and online checkout require an adult declaration; a parent or guardian may submit an account or order on a child's behalf and confirm consent to the processing needed for that service. Children should not create independent accounts or submit personal details or files without a parent or guardian. We will seek additional verification where the circumstances or risk require it, and will consider the child's best interests. Please contact us if you believe a child has provided personal information without the necessary permission.",
    ],
  },
  {
    title: "Security and changes to this notice",
    paragraphs: [
      "We use access controls and technical and organisational measures intended to protect personal information. No internet service can guarantee absolute security. If you suspect a privacy or security issue, contact us promptly.",
      "We may update this notice when our services, providers or legal obligations change. The effective date below identifies the version currently published.",
    ],
  },
];

function Privacy() {
  return (
    <section className="container-site pb-16 pt-16 md:pt-24">
      <p className="eyebrow">Legal</p>
      <h1 className="display mt-3 text-4xl md:text-5xl">Privacy Policy</h1>
      <p className="mt-4 max-w-3xl text-sm text-muted-foreground">Effective date: 14 December 2026. This notice explains how personal information is handled when you browse, shop, create an account, request printing or contact Ngara Tech Hub. It is written for transparency and should be reviewed by a qualified Kenyan privacy adviser before being treated as a final legal opinion.</p>
      <div className="mt-10 max-w-3xl space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-bold">{section.title}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-sm leading-relaxed text-muted-foreground">{paragraph}</p>
            ))}
          </section>
        ))}
      </div>
      <p className="mt-8 max-w-3xl text-sm leading-relaxed text-muted-foreground">Signed-in customers can submit and track an access, correction, deletion or other privacy request from the Data Rights section of their <Link to="/account" className="font-semibold underline">account</Link>. You can also contact us by email if you cannot sign in.</p>
      <p className="mt-10 text-sm"><Link to="/cookies" className="font-semibold underline">Cookie Policy</Link> · <Link to="/terms" className="font-semibold underline">Terms of Service</Link> · <Link to="/refunds" className="font-semibold underline">Returns & Refunds</Link></p>
    </section>
  );
}
