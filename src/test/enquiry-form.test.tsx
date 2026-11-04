import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EnquiryForm } from "@/components/site/EnquiryForm";

// jsdom blocks real navigation, so the popup call is what we assert on.
const open = vi.fn();

beforeEach(() => {
  open.mockReset();
  vi.spyOn(window, "open").mockImplementation(open);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function fill(values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) {
    const el = document.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLSelectElement;
    fireEvent.change(el, { target: { value } });
  }
}

describe("Enquiry form → WhatsApp", () => {
  it("opens the configured WhatsApp number with the typed details pre-filled", () => {
    render(<EnquiryForm services={["Stickers & Labels"]} />);

    fill({
      name: "Jane Wanjiru",
      phone: "0712 345 678",
      email: "jane@example.com",
      service: "Stickers & Labels",
      message: "I need 500 roll stickers",
    });

    fireEvent.click(screen.getByRole("button", { name: /send enquiry via whatsapp/i }));

    expect(open).toHaveBeenCalledTimes(1);
    const url = open.mock.calls[0]![0]! as string;
    expect(url.startsWith("https://wa.me/254769705399?text=")).toBe(true);

    const text = decodeURIComponent(url.split("?text=")[1]!);
    expect(text).toContain("Name: Jane Wanjiru");
    expect(text).toContain("Phone: 0712 345 678");
    expect(text).toContain("Email: jane@example.com");
    expect(text).toContain("Service: Stickers & Labels");
    expect(text).toContain("Message: I need 500 roll stickers");
  });

  it("omits the email line when no email is given", () => {
    render(<EnquiryForm />);

    fill({ name: "Jane Wanjiru", phone: "0712 345 678", message: "Do you have chargers?" });

    fireEvent.click(screen.getByRole("button", { name: /send enquiry via whatsapp/i }));

    const text = decodeURIComponent((open.mock.calls[0]![0]! as string).split("?text=")[1]!);
    expect(text).not.toContain("Email:");
    expect(text).toContain("Message: Do you have chargers?");
  });

  it("keeps the visitor on the page when a required field is missing", () => {
    render(<EnquiryForm />);

    fill({ name: "", phone: "abc", message: "" });

    fireEvent.click(screen.getByRole("button", { name: /send enquiry via whatsapp/i }));

    expect(open).not.toHaveBeenCalled();
    expect(screen.getByText("Please enter your name")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number")).toBeInTheDocument();
    expect(screen.getByText("Please add a message")).toBeInTheDocument();
  });

  it("labels a quote request differently and still sends it to WhatsApp", () => {
    render(<EnquiryForm kind="quote" services={["Stickers & Labels"]} defaultService="Stickers & Labels" />);

    fill({ name: "Jane Wanjiru", phone: "0712 345 678", message: "500 A5 stickers, Friday" });

    fireEvent.click(screen.getByRole("button", { name: /send quote request via whatsapp/i }));

    const url = open.mock.calls[0]![0]! as string;
    expect(url.startsWith("https://wa.me/254769705399?text=")).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1]!)).toContain("Quote request — Ngara Tech Hub");
  });
});
