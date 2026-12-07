import type { ComponentType } from 'react'
import { EnquiryReceivedEmail, OrderConfirmationEmail, OrderStatusUpdateEmail, PaymentReceiptEmail } from './transactional'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  enquiry_received: {
    component: EnquiryReceivedEmail,
    subject: 'We received your message — Ngara Tech Hub',
    displayName: 'Enquiry received',
  },
  order_confirmation: {
    component: OrderConfirmationEmail,
    subject: (data) => `Order confirmation & invoice — ${String(data.orderId || '').slice(0, 8).toUpperCase()} — Ngara Tech Hub`,
    displayName: 'Order confirmation & invoice',
  },
  order_status_update: {\n    component: OrderStatusUpdateEmail,\n    subject: (data) => `${String(data.statusTitle || 'Order update')} — ${String(data.orderId || '').slice(0, 8).toUpperCase()} — Ngara Tech Hub`,\n    displayName: 'Order status update',\n  },\n  payment_receipt: {
    component: PaymentReceiptEmail,
    subject: (data) => `Payment receipt — ${String(data.receiptNumber || '')} — Ngara Tech Hub`,
    displayName: 'M-PESA payment receipt',
  },
}
