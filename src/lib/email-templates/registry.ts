import type { ComponentType } from 'react'
import { AdminEnquiryNotificationEmail, AdminNewOrderNotificationEmail, EnquiryReceivedEmail, OrderConfirmationEmail, OrderStatusUpdateEmail, PaymentReceiptEmail, CheckoutEmailVerificationEmail, AdminPrintOrderEmail, PrintOrderReadyEmail, CollectionReminderEmail, PrivacyRequestCustomerEmail, AdminPrivacyRequestEmail } from './transactional'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {

  privacy_request_customer: {
    component: PrivacyRequestCustomerEmail,
    subject: (data) => data["status"] === "identity_verification_required" ? "Action required: verify your privacy request — Ngara Tech Hub" : data["status"] === "completed" ? "Your data request is complete — Ngara Tech Hub" : data["status"] === "declined" ? "An update about your data request — Ngara Tech Hub" : "We received your data request — Ngara Tech Hub",
    displayName: "Customer privacy request update",
  },
  admin_privacy_request: {
    component: AdminPrivacyRequestEmail,
    subject: (data) => data["status"] === "received" ? "New privacy request — Ngara Tech Hub" : data["status"] === "export_generated" ? "Customer data export generated — Ngara Tech Hub" : "Privacy request updated — Ngara Tech Hub",
    displayName: "Admin privacy request alert",
  },
  collection_reminder: { component: CollectionReminderEmail, subject: (data) => data['reminderHours'] === 48 ? 'Second reminder: please collect your order — Ngara Tech Hub' : 'Reminder: your order is waiting for collection — Ngara Tech Hub', displayName: 'Collection reminder' },
  print_order_ready: {
    component: PrintOrderReadyEmail,
    subject: (data) => `Your print order ${String(data['reference'] || '')} is ready for collection — Ngara Tech Hub`,
    displayName: 'Print order ready for collection',
  },
  admin_print_order: {
    component: AdminPrintOrderEmail,
    subject: (data) => `New print order — ${String(data['reference'] || '')} — Ngara Tech Hub`,
    displayName: 'Admin print order notification',
  },
  checkout_email_verification: { component: CheckoutEmailVerificationEmail, subject: "Your Ngara Tech Hub verification code", displayName: "Checkout email verification" },
  enquiry_received: {
    component: EnquiryReceivedEmail,
    subject: 'We received your message — Ngara Tech Hub',
    displayName: 'Enquiry received',
  },
  admin_enquiry_notification: {
    component: AdminEnquiryNotificationEmail,
    subject: (data) => `New ${data['kind'] === 'quote' ? 'quote request' : 'website enquiry'} — ${String(data['customerName'] || 'Customer')}`,
    displayName: 'Admin enquiry notification',
  },
  admin_new_order: {
    component: AdminNewOrderNotificationEmail,
    subject: (data) => `New shop order — ${String(data['orderId'] || '').slice(0, 8).toUpperCase()} — Ngara Tech Hub`,
    displayName: 'Admin new order notification',
  },
  order_confirmation: {
    component: OrderConfirmationEmail,
    subject: (data) => `Order confirmation & invoice — ${String(data['orderId'] || '').slice(0, 8).toUpperCase()} — Ngara Tech Hub`,
    displayName: 'Order confirmation & invoice',
  },
  order_status_update: {
    component: OrderStatusUpdateEmail,
    subject: (data) => `${String(data['statusTitle'] || 'Order update')} — ${String(data['orderId'] || '').slice(0, 8).toUpperCase()} — Ngara Tech Hub`,
    displayName: 'Order status update',
  },
  payment_receipt: {
    component: PaymentReceiptEmail,
    subject: (data) => `Payment receipt — ${String(data['receiptNumber'] || '')} — Ngara Tech Hub`,
    displayName: 'M-PESA payment receipt',
  },
}
