import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BUSINESS } from "@/lib/business";
import { CollectionReminderEmail } from "@/lib/email-templates/transactional";

describe("customer transactional email", () => {
  it("uses the shop's verified directions link in collection reminders", () => {
    const html = renderToStaticMarkup(
      <CollectionReminderEmail name="Customer" reference="NTH-TEST" kind="order" />,
    );

    expect(html).toContain(`href="${BUSINESS.directions}"`);
    expect(html).not.toContain("google.com/maps/search");
  });
});
