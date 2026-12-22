import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BUSINESS } from "@/lib/business";
import { CollectionReminderEmail, PaymentReceiptEmail } from "@/lib/email-templates/transactional";

describe("customer transactional email", () => {
  it("adds a private guest tracking link to the confirmed payment receipt email", () => {
    const html = renderToStaticMarkup(
      <PaymentReceiptEmail name="Customer" orderId="123e4567-e89b-42d3-a456-426614174001" amountKes={600} receiptNumber="TEST123" trackingUrl="https://www.ngaratech.co.ke/track/test-token" />,
    );

    expect(html).toContain('href="https://www.ngaratech.co.ke/track/test-token"');\n    expect(html).not.toContain('href="https://www.ngaratech.co.ke/account"');
    expect(html).toContain("TRACK YOUR ORDER");
  });

  it("uses the shop's verified directions link in collection reminders", () => {
    const html = renderToStaticMarkup(
      <CollectionReminderEmail name="Customer" reference="NTH-TEST" kind="order" />,
    );

    expect(html).toContain(`href="${BUSINESS.directions}"`);
    expect(html).not.toContain("google.com/maps/search");
  });
});
