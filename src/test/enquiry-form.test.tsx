import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnquiryForm } from "@/components/site/EnquiryForm";

const { submitEnquiry } = vi.hoisted(() => ({ submitEnquiry: vi.fn() }));
vi.mock("@/lib/enquiries.functions", () => ({ submitEnquiry }));

afterEach(() => {
  cleanup();
  submitEnquiry.mockReset();
});

function fill(values: Record<string, string>) {
  const ageConsent = document.querySelector('input[type="checkbox"][required]') as HTMLInputElement | null;
  if (ageConsent && !ageConsent.checked) fireEvent.click(ageConsent);
  for (const [name, value] of Object.entries(values)) {
    const el = document.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    fireEvent.change(el, { target: { value } });
  }
}

describe("website enquiry form", () => {
  it("submits the enquiry to the website and shows confirmation", async () => {
    submitEnquiry.mockResolvedValue({ success: true, enquiryId: "enquiry-123" });
    render(<EnquiryForm services={["Stickers & Labels"]} />);
    fill({
      name: "Jane Wanjiru",
      phone: "0712 345 678",
      email: "jane@example.com",
      service: "Stickers & Labels",
      message: "I need 500 roll stickers",
    });
    fireEvent.click(screen.getByRole("button", { name: /submit enquiry/i }));
    await waitFor(() => expect(submitEnquiry).toHaveBeenCalledTimes(1));
    expect(submitEnquiry).toHaveBeenCalledWith({
      data: {
        name: "Jane Wanjiru",
        phone: "0712 345 678",
        email: "jane@example.com",
        service: "Stickers & Labels",
        message: "I need 500 roll stickers",
        kind: "enquiry",
        ageGuardianConfirmed: true,
        etimsRequested: false,
        companyName: "",
        kraPin: "",
      },
    });
    expect(await screen.findByText(/we've received your enquiry/i)).toBeInTheDocument();
  });

  it("allows an enquiry without an email address", async () => {
    submitEnquiry.mockResolvedValue({ success: true, enquiryId: "enquiry-456" });
    render(<EnquiryForm />);
    fill({ name: "Jane Wanjiru", phone: "0712 345 678", message: "Do you have chargers?" });
    fireEvent.click(screen.getByRole("button", { name: /submit enquiry/i }));
    await waitFor(() => expect(submitEnquiry).toHaveBeenCalledTimes(1));
    expect(submitEnquiry.mock.calls[0]?.[0].data.email).toBe("");
  });

  it("keeps the visitor on the form when required fields are missing", () => {
    render(<EnquiryForm />);
    fill({ name: "", phone: "abc", message: "" });
    fireEvent.click(screen.getByRole("button", { name: /submit enquiry/i }));
    expect(submitEnquiry).not.toHaveBeenCalled();
    expect(screen.getByText("Please enter your name")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number")).toBeInTheDocument();
    expect(screen.getByText("Please add a message")).toBeInTheDocument();
  });

  it("submits quote requests with quote kind", async () => {
    submitEnquiry.mockResolvedValue({ success: true, enquiryId: "quote-123" });
    render(<EnquiryForm kind="quote" defaultService="Stickers & Labels" services={["Stickers & Labels"]} />);
    fill({ name: "Jane Wanjiru", phone: "0712 345 678", message: "500 A5 stickers, Friday" });
    fireEvent.click(screen.getByRole("button", { name: /submit quote request/i }));
    await waitFor(() => expect(submitEnquiry).toHaveBeenCalledTimes(1));
    expect(submitEnquiry.mock.calls[0]?.[0].data.kind).toBe("quote");
  });
});
