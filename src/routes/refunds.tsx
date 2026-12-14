import { createFileRoute, Link } from "@tanstack/react-router";
import { pageHead } from "@/lib/seo";
import { BUSINESS } from "@/lib/business";

export const Route = createFileRoute("/refunds")({
  head: () => ({
    ...pageHead(
      "/refunds",
      "Returns & Refunds Policy — Ngara Tech Hub",
      "How to report faulty or incorrect products, request order cancellation, and discuss refunds for Ngara Tech Hub purchases and printing services.",
    ),
  }),
  component: Refunds,
});

const sections = [
  {
    title: "Your consumer rights",
    body: "This policy is intended to explain our process, not remove rights provided by Kenyan consumer and other applicable laws. If a product is faulty, damaged, incorrect or not as described, contact us promptly so we can assess an appropriate remedy. Applicable statutory rights take priority over anything inconsistent in this policy.",
  },
  {
    title: "Report a problem",
    body: "Contact us with your order number, the phone number or email used at checkout, a description of the issue and, where useful, clear photographs. Please keep the product and its packaging while we review the issue. We may ask reasonable questions to establish what happened; do not send payment PINs or passwords.",
  },
  {
    title: "Faulty, damaged or incorrect products",
    body: "If we supplied a faulty, damaged or incorrect item, we will review the issue and explain the available remedy, which may include repair, replacement, exchange or refund as appropriate under the circumstances and applicable law. Do not assume that opening packaging automatically removes your legal rights.",
  },
  {
    title: "Change-of-mind returns",
    body: "For a change-of-mind request where the product is not faulty, contact us before returning it. Eligibility depends on the product, its condition, whether it has been used or altered, and any applicable statutory rights. We will explain any applicable conditions before you incur return costs.",
  },
  {
    title: "Printing and customised orders",
    body: "Printing jobs are often produced to customer-supplied files and specifications. Contact us immediately if you spot an error. If production has not started, we will explain whether the job can be changed or cancelled. Once customised production has started, cancellation or change may not be possible without costs already reasonably incurred. This does not exclude remedies where our work is defective, materially different from the approved specification or otherwise fails to meet legal requirements.",
  },
  {
    title: "Order cancellation",
    body: "Contact us as soon as possible with your order reference. We will check the fulfilment and production stage and confirm whether cancellation is possible. For delivery orders, the delivery fee is agreed separately before dispatch; if you do not accept the quoted fee, contact us before dispatch and we will not send the order out at that fee. If payment has been taken for an order that is cancelled or cannot be supplied, any refund due will be handled in accordance with applicable law.",
  },
  {
    title: "Refund method and timing",
    body: "Where a refund is due, we will confirm the amount, method and expected processing steps with you. M-PESA refunds are subject to the payment provider's supported process and verification. We do not promise an instant or automatic reversal unless that functionality is available and confirmed for your transaction. Any statutory refund deadline takes precedence over an estimate provided by us.",
  },
  {
    title: "Contact us",
    body: `Send your request to ${BUSINESS.email} or WhatsApp ${BUSINESS.phoneDisplay}. Include your order reference and tell us whether your request concerns a product, delivery or printing job. Our shop is at ${BUSINESS.location}.`,
  },
];

function Refunds() {
  return (
    <section className="container-site pb-16 pt-16 md:pt-24">
      <p className="eyebrow">Customer care</p>
      <h1 className="display mt-3 text-4xl md:text-5xl">Returns & Refunds</h1>
      <p className="mt-4 max-w-2xl text-sm text-muted-foreground">Effective date: 14 December 2026. We want you to receive the product or printing service you ordered. This policy explains how to raise a concern and how we review returns, cancellations and refunds.</p>
      <div className="mt-10 max-w-3xl space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-bold">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm"><Link to="/terms" className="font-semibold underline">Terms of Service</Link> · <Link to="/privacy" className="font-semibold underline">Privacy Policy</Link></p>
    </section>
  );
}
