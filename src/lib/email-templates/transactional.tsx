import * as React from 'react'
import {
  Body, Column, Container, Head, Heading, Hr, Html, Preview,
  Row, Section, Text,
} from '@react-email/components'
import { BUSINESS } from '@/lib/business'

const BLUE = '#38B6FF'
const BLACK = '#000000'
const WHITE = '#FFFFFF'
const PALE_BLUE = '#EAF7FF'
const MUTED = '#667085'
const BORDER = '#E5E7EB'

const shell = {
  backgroundColor: '#F3F6F8',
  color: BLACK,
  fontFamily: 'Arial, Helvetica, sans-serif',
  padding: '28px 12px',
}
const card = {
  backgroundColor: WHITE,
  border: `1px solid ${BORDER}`,
  borderRadius: '14px',
  margin: '0 auto',
  maxWidth: '600px',
  overflow: 'hidden' as const,
}
const bodyPad = { padding: '28px 30px' }
const muted = { color: MUTED, fontSize: '12px', lineHeight: '19px' }
const copy = { color: '#252525', fontSize: '14px', lineHeight: '22px' }
const label = { color: MUTED, fontSize: '10px', fontWeight: '700' as const, letterSpacing: '1px', textTransform: 'uppercase' as const }
const value = { color: BLACK, fontSize: '13px', lineHeight: '20px', margin: '4px 0 0' }

type Item = { name: string; quantity: number; unit_price_kes: number; phone_model?: string; colour?: string }

function money(value: number) {
  return `KES ${Number(value || 0).toLocaleString('en-KE')}`
}

function Layout({ preview, eyebrow, title, children }: {
  preview: string; eyebrow: string; title: string; children: React.ReactNode
}) {
  return <Html>
    <Head />
    <Preview>{preview}</Preview>
    <Body style={shell}>
      <Container style={card}>
        <Section style={{ backgroundColor: BLACK, padding: '25px 30px 22px' }}>
          <Text style={{ color: BLUE, fontSize: '25px', fontWeight: 700, letterSpacing: '-0.7px', margin: 0 }}>
            Accessories &amp; Prints
          </Text>
          <Text style={{ color: WHITE, fontSize: '10px', fontWeight: 700, letterSpacing: '2px', margin: '7px 0 0' }}>
            NGARA TECH HUB
          </Text>
        </Section>
        <Section style={{ backgroundColor: WHITE, padding: '28px 30px 8px' }}>
          <Text style={{ color: BLUE, fontSize: '10px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 8px' }}>{eyebrow.toUpperCase()}</Text>
          <Heading style={{ color: BLACK, fontSize: '25px', lineHeight: '31px', margin: 0 }}>{title}</Heading>
        </Section>
        <Section style={bodyPad}>
          {children}
          <Hr style={{ borderColor: BORDER, margin: '26px 0 16px' }} />
          <Text style={{ color: BLACK, fontSize: '12px', fontWeight: 700, margin: '0 0 5px' }}>NGARA TECH HUB</Text>
          <Text style={muted}>This is an automated email from Ngara Tech Hub. For assistance, contact +254 769 705 399.</Text>
        </Section>
        <Section style={{ backgroundColor: BLACK, padding: '18px 30px' }}>
          <Text style={{ color: BLUE, fontSize: '12px', fontWeight: 700, margin: '0 0 5px' }}>NGARA TECH HUB</Text>
          <Text style={{ color: WHITE, fontSize: '11px', lineHeight: '18px', margin: 0 }}>
            Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi
          </Text>
          <Text style={{ color: '#B8C2CC', fontSize: '11px', margin: '7px 0 0' }}>www.ngaratech.co.ke</Text>
        </Section>
      </Container>
    </Body>
  </Html>
}

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return <Column style={{ width: '50%', verticalAlign: 'top', padding: '12px', border: `1px solid ${BORDER}` }}>
    <Text style={label}>{title}</Text>
    {children}
  </Column>
}

function AddressBlock({ name, phone, email, address, title }: {
  name: string; phone?: string | null | undefined; email?: string | null | undefined; address?: string | null | undefined; title: string
}) {
  return <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '13px 14px', marginBottom: '10px' }}>
    <Text style={label}>{title}</Text>
    <Text style={value}>{name || 'Customer'}</Text>
    {phone ? <Text style={{ ...value, color: MUTED }}>{phone}</Text> : null}
    {email ? <Text style={{ ...value, color: MUTED }}>{email}</Text> : null}
    {address ? <Text style={{ ...value, color: MUTED }}>{address}</Text> : null}
  </Section>
}

function ItemsTable({ items }: { items: Item[] }) {
  return <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '13px 14px', marginTop: '16px' }}>
    <Text style={label}>Order summary</Text>
    {items.map((item, index) => <Row key={index} style={{ borderBottom: index === items.length - 1 ? 'none' : `1px solid ${BORDER}` }}>
      <Column style={{ padding: '10px 0' }}>
        <Text style={{ ...copy, fontWeight: 700, margin: 0 }}>{item.name}</Text>
        <Text style={{ ...muted, margin: '2px 0 0' }}>{item.quantity} × {money(item.unit_price_kes)}</Text>
        {item.phone_model ? <Text style={{ ...muted, margin: '2px 0 0' }}>Phone model: {item.phone_model}</Text> : null}
        {item.colour ? <Text style={{ ...muted, margin: '2px 0 0' }}>Colour: {item.colour}</Text> : null}
      </Column>
      <Column style={{ padding: '10px 0', textAlign: 'right' }}>
        <Text style={{ ...copy, fontWeight: 700, margin: 0 }}>{money(item.quantity * item.unit_price_kes)}</Text>
      </Column>
    </Row>)}
  </Section>
}

function Totals({ subtotal, discountKes = 0, deliveryFeeKes = 0, total, paid }: {
  subtotal?: number; discountKes?: number; deliveryFeeKes?: number; total: number; paid?: boolean
}) {
  return <Section style={{ backgroundColor: PALE_BLUE, borderRadius: '8px', padding: '14px', marginTop: '12px' }}>
    {typeof subtotal === 'number' ? <Row><Column><Text style={{ ...muted, margin: '3px 0' }}>Subtotal</Text></Column><Column style={{ textAlign: 'right' }}><Text style={{ ...copy, margin: '3px 0' }}>{money(subtotal)}</Text></Column></Row> : null}
    {discountKes > 0 ? <Row><Column><Text style={{ ...muted, margin: '3px 0' }}>Discount</Text></Column><Column style={{ textAlign: 'right' }}><Text style={{ ...copy, color: '#16803C', margin: '3px 0' }}>− {money(discountKes)}</Text></Column></Row> : null}
    {deliveryFeeKes > 0 ? <Row><Column><Text style={{ ...muted, margin: '3px 0' }}>Delivery</Text></Column><Column style={{ textAlign: 'right' }}><Text style={{ ...copy, margin: '3px 0' }}>{money(deliveryFeeKes)}</Text></Column></Row> : null}
    <Hr style={{ borderColor: '#CDEBFC', margin: '9px 0' }} />
    <Row>
      <Column><Text style={{ color: BLACK, fontSize: '13px', fontWeight: 700, margin: 0 }}>{paid ? 'AMOUNT PAID' : 'TOTAL DUE'}</Text></Column>
      <Column style={{ textAlign: 'right' }}><Text style={{ color: BLACK, fontSize: '20px', fontWeight: 700, margin: 0 }}>{money(total)}</Text></Column>
    </Row>
    {paid ? <Text style={{ color: '#16803C', fontSize: '11px', fontWeight: 700, margin: '7px 0 0' }}>✓ PAYMENT CONFIRMED</Text> : null}
  </Section>
}

function TrackingLink({ href }: { href?: string | null | undefined }) {
  if (!href) return null;
  return <Section style={{ marginTop: '18px' }}>
    <Text style={{ ...copy, fontWeight: 700, margin: '0 0 7px' }}>Track your order online</Text>
    <Text style={{ ...muted, margin: '0 0 12px' }}>View payment, preparation, delivery or collection progress securely without signing in.</Text>
    <a href={href} style={{ display: 'block', backgroundColor: BLUE, borderRadius: '7px', color: BLACK, fontSize: '13px', fontWeight: 700, padding: '13px 18px', textAlign: 'center', textDecoration: 'none' }}>TRACK YOUR ORDER</a>
  </Section>;
}

function PdfDownloadLink({ href, label }: { href?: string | null | undefined; label: string }) {
  if (!href) return null;
  return <Section style={{ marginTop: '18px' }}>
    <a href={href} style={{ display: 'block', backgroundColor: BLUE, borderRadius: '7px', color: BLACK, fontSize: '13px', fontWeight: 700, padding: '13px 18px', textAlign: 'center', textDecoration: 'none' }}>
      {label}
    </a>
    <Text style={{ ...muted, textAlign: 'center', marginTop: '7px' }}>PDF document · Download, save or print</Text>
  </Section>
}

export function AdminEnquiryNotificationEmail({ customerName, phone, customerEmail, enquiryId, kind, service, message }: {
  customerName: string; phone: string; customerEmail?: string | null;
  enquiryId: string; kind: string; service?: string | null; message: string;
}) {
  return <Layout
    preview={`New ${kind === 'quote' ? 'quote request' : 'website enquiry'} from ${customerName}`}
    eyebrow="Admin notification"
    title={kind === 'quote' ? 'New quote request' : 'New website enquiry'}
  >
    <Text style={copy}>A customer has submitted a new message through the Ngara Tech Hub website. Please review and follow up.</Text>
    <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>CUSTOMER DETAILS</Text>
      <Text style={value}><strong>Name:</strong> {customerName}</Text>
      <Text style={value}><strong>Phone:</strong> {phone}</Text>
      <Text style={value}><strong>Email:</strong> {customerEmail || 'Not provided'}</Text>
      <Text style={value}><strong>Service:</strong> {service || 'Not specified'}</Text>
      <Text style={value}><strong>Reference:</strong> {enquiryId.slice(0, 8).toUpperCase()}</Text>
      <Text style={value}><strong>Type:</strong> {kind === 'quote' ? 'Quote request' : 'General enquiry'}</Text>
    </Section>
    <Section style={{ backgroundColor: PALE_BLUE, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>CUSTOMER MESSAGE</Text>
      <Text style={{ ...copy, whiteSpace: 'pre-wrap' }}>{message}</Text>
    </Section>
    <Text style={muted}>Action required: open the Ngara Tech Hub admin dashboard and respond to this customer.</Text>
  </Layout>
}

export function EnquiryReceivedEmail({ name, enquiryId, kind, service, message }: {
  name: string; enquiryId: string; kind: string; service?: string | null; message: string
}) {
  return <Layout preview="We've received your message and will get back to you." eyebrow="Message received" title={`Thanks, ${name}!`}>
    <Text style={copy}>We've received your {kind === 'quote' ? 'quote request' : 'enquiry'}. Our team will review the details and get back to you.</Text>
    <Text style={copy}><strong>Reference:</strong> {enquiryId.slice(0, 8).toUpperCase()}</Text>
    {service ? <Text style={copy}><strong>Service:</strong> {service}</Text> : null}
    <Text style={copy}><strong>Your message:</strong> {message}</Text>
    <Text style={muted}>This email confirms receipt only; it is not a quote or order confirmation.</Text>
  </Layout>
}

export function OrderConfirmationEmail({ name, orderId, amountKes, items, fulfilmentMethod, deliveryAddress, phone, email, discountKes = 0, deliveryFeeKes = 0, invoicePdfUrl, trackingUrl }: {
  name: string; orderId: string; amountKes: number; items: Item[];
  fulfilmentMethod: string; deliveryAddress?: string | null; phone?: string | null; email?: string | null;
  discountKes?: number; deliveryFeeKes?: number; invoicePdfUrl?: string | null; trackingUrl?: string | null
}) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price_kes, 0)
  return <Layout preview="Your Ngara Tech Hub order confirmation and invoice." eyebrow="Order confirmation · Invoice" title={`Thank you, ${name}!`}>
    <Text style={copy}>We've received your order and sent an M-PESA payment request. This invoice is not proof of payment; your receipt will follow after Safaricom confirms the transaction.</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: '8px', padding: '13px 15px', marginTop: '16px' }}>
      <Text style={{ color: '#AAB5BF', fontSize: '10px', letterSpacing: '1px', margin: 0 }}>ORDER REFERENCE</Text>
      <Text style={{ color: BLUE, fontSize: '17px', fontWeight: 700, margin: '5px 0 0' }}>{orderId.slice(0, 8).toUpperCase()}</Text>
    </Section>
    <Section style={{ marginTop: '16px' }}>
      <AddressBlock title="Bill to" name={name} phone={phone} email={email} />
      {fulfilmentMethod === 'delivery'
        ? <AddressBlock title="Ship to" name={name} phone={phone} address={deliveryAddress} />
        : <AddressBlock title="Collection" name="Ngara Tech Hub — Shop pickup" address="Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi" />}
    </Section>
    <ItemsTable items={items} />
    <Totals subtotal={subtotal} discountKes={discountKes} deliveryFeeKes={deliveryFeeKes} total={amountKes} />
    <PdfDownloadLink href={invoicePdfUrl} label="DOWNLOAD INVOICE PDF" />
    <TrackingLink href={trackingUrl} />
  </Layout>
}

export function PaymentReceiptEmail({ name, orderId, amountKes, receiptNumber, transactionDate, phone, email, items = [], fulfilmentMethod = 'pickup', deliveryAddress, discountKes = 0, deliveryFeeKes = 0, receiptPdfUrl, paymentMethod = 'mpesa', trackingUrl }: {
  name: string; orderId: string; amountKes: number; receiptNumber: string; transactionDate?: string | null;
  phone?: string | null; email?: string | null; items?: Item[]; fulfilmentMethod?: string;
  deliveryAddress?: string | null; discountKes?: number; deliveryFeeKes?: number; receiptPdfUrl?: string | null; paymentMethod?: string; trackingUrl?: string | null
}) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price_kes, 0)
  return <Layout preview="Your Ngara Tech Hub M-PESA payment receipt." eyebrow="Official payment receipt" title={`Payment received, ${name}`}>
    <Text style={copy}>Thank you. Your payment to Ngara Tech Hub has been confirmed. Keep this email for your records.</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: '8px', padding: '15px', marginTop: '16px' }}>
      <Text style={{ color: '#AAB5BF', fontSize: '10px', letterSpacing: '1px', margin: 0 }}>AMOUNT RECEIVED</Text>
      <Text style={{ color: BLUE, fontSize: '27px', fontWeight: 700, margin: '4px 0' }}>{money(amountKes)}</Text>
      <Text style={{ color: WHITE, fontSize: '11px', margin: 0 }}>{paymentMethod.replaceAll('_', ' ').toUpperCase()} · {receiptNumber}</Text>
    </Section>
    <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '13px 14px', marginTop: '14px' }}>
      <Text style={label}>Receipt details</Text>
      <Text style={value}>Order reference: {orderId.slice(0, 8).toUpperCase()}</Text>
      <Text style={value}>M-PESA receipt: {receiptNumber}</Text>
      {transactionDate ? <Text style={value}>Transaction date: {transactionDate}</Text> : null}
    </Section>
    <Section style={{ marginTop: '16px' }}>
      <AddressBlock title="Billed to" name={name} phone={phone} email={email} />
      {fulfilmentMethod === 'delivery'
        ? <AddressBlock title="Shipping address" name={name} phone={phone} address={deliveryAddress} />
        : <AddressBlock title="Collection" name="Ngara Tech Hub — Shop pickup" address="Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi" />}
    </Section>
    {items.length ? <ItemsTable items={items} /> : null}
    {items.length ? <Totals subtotal={subtotal} discountKes={discountKes} deliveryFeeKes={deliveryFeeKes} total={amountKes} paid /> : <Totals total={amountKes} paid />}
    <PdfDownloadLink href={receiptPdfUrl} label="DOWNLOAD PAYMENT RECEIPT PDF" />
    <TrackingLink href={trackingUrl} />
  </Layout>
}


const DELIVERY_ORDER_STEPS = [
  { key: 'paid', label: 'Payment confirmed' },
  { key: 'processing', label: 'Being prepared' },
  { key: 'ready_for_dispatch', label: 'Ready for dispatch' },
  { key: 'shipped', label: 'Dispatched' },
  { key: 'delivered', label: 'Completed' },
];
const PICKUP_ORDER_STEPS = [
  { key: 'paid', label: 'Payment confirmed' },
  { key: 'processing', label: 'Being prepared' },
  { key: 'ready_for_collection', label: 'Ready for collection' },
  { key: 'delivered', label: 'Collected / completed' },
];

export function OrderStatusUpdateEmail({ name, orderId, status, statusTitle, message, fulfilmentMethod, deliveryAddress, trackingUrl }: {
  name: string; orderId: string; status: string; statusTitle: string; message: string;
  fulfilmentMethod?: string | null; deliveryAddress?: string | null; trackingUrl?: string | null;
}) {
  const baseSteps = fulfilmentMethod === 'delivery' ? DELIVERY_ORDER_STEPS : PICKUP_ORDER_STEPS;
  const steps = status === 'cancelled' ? [...baseSteps, { key: 'cancelled', label: 'Cancelled' }] : baseSteps;
  const currentIndex = steps.findIndex((step) => step.key === status);
  return <Layout preview={statusTitle + ' — Ngara Tech Hub order update'} eyebrow="Order progress update" title={`Hello, ${name}`}>
    <Text style={copy}>{message}</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: '8px', padding: '13px 15px', marginTop: '16px' }}>
      <Text style={{ color: '#AAB5BF', fontSize: '10px', letterSpacing: '1px', margin: 0 }}>ORDER REFERENCE</Text>
      <Text style={{ color: BLUE, fontSize: '17px', fontWeight: 700, margin: '5px 0 0' }}>{orderId.slice(0, 8).toUpperCase()}</Text>
    </Section>
    <Section style={{ marginTop: '18px', border: `1px solid ${BORDER}`, borderRadius: '9px', padding: '15px' }}>
      <Text style={{ ...label, marginBottom: '12px' }}>Your order timeline</Text>
      {steps.map((step, index) => {
        const active = index <= currentIndex;
        const current = index === currentIndex;
        return <Row key={step.key}>
          <Column style={{ width: '28px', verticalAlign: 'top', paddingBottom: '12px' }}>
            <Text style={{ color: active ? '#16803C' : '#98A2B3', fontSize: '17px', fontWeight: 700, margin: 0 }}>{active ? '●' : '○'}</Text>
          </Column>
          <Column style={{ verticalAlign: 'top', paddingBottom: '12px' }}>
            <Text style={{ color: active ? BLACK : MUTED, fontSize: '13px', fontWeight: current ? 700 : 400, margin: 0 }}>{step.label}{current ? ' · CURRENT' : ''}</Text>
          </Column>
        </Row>;
      })}
    </Section>
    <Text style={muted}>Fulfilment: {fulfilmentMethod === 'delivery' ? 'Delivery' : 'Store collection'}{deliveryAddress ? ` · ${deliveryAddress}` : ''}</Text>
    <TrackingLink href={trackingUrl} />
    {status === 'delivered' ? <Section style={{ backgroundColor: PALE_BLUE, borderRadius: '9px', padding: '18px', marginTop: '18px' }}>
      <Text style={{ color: BLACK, fontSize: '15px', fontWeight: 700, margin: '0 0 7px' }}>How was your experience?</Text>
      <Text style={copy}>We welcome your honest feedback. Share your experience with Ngara Tech Hub on Google.</Text>
      <a href="https://g.page/r/CUq6XrqORz5SEBM/review" style={{ display: 'block', backgroundColor: BLUE, borderRadius: '7px', color: BLACK, fontSize: '13px', fontWeight: 700, padding: '13px 18px', textAlign: 'center', textDecoration: 'none' }}>LEAVE AN HONEST GOOGLE REVIEW</a>
    </Section> : null}
  </Layout>;
}


export function AdminNewOrderNotificationEmail({ customerName, customerEmail, phone, orderId, amountKes, items, fulfilmentMethod, deliveryAddress, discountKes = 0, deliveryFeeKes = 0 }: {
  customerName: string; customerEmail: string; phone: string; orderId: string; amountKes: number;
  items: Item[]; fulfilmentMethod: string; deliveryAddress?: string | null;
  discountKes?: number; deliveryFeeKes?: number;
}) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unit_price_kes, 0);
  return <Layout
    preview={`New shop order ${orderId.slice(0, 8).toUpperCase()} from ${customerName}`}
    eyebrow="Admin order alert"
    title="New shop order received"
  >
    <Text style={copy}>A customer has placed an order on the Ngara Tech Hub website. An M-PESA payment prompt has been accepted by Safaricom; payment is not yet confirmed.</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: '8px', padding: '13px 15px', marginTop: '16px' }}>
      <Text style={{ color: '#AAB5BF', fontSize: '10px', letterSpacing: '1px', margin: 0 }}>ORDER REFERENCE</Text>
      <Text style={{ color: BLUE, fontSize: '17px', fontWeight: 700, margin: '5px 0 0' }}>{orderId.slice(0, 8).toUpperCase()}</Text>
      <Text style={{ color: '#FFD166', fontSize: '11px', fontWeight: 700, margin: '8px 0 0' }}>PAYMENT PENDING</Text>
    </Section>
    <AddressBlock title="Customer details" name={customerName} phone={phone} email={customerEmail} />
    {fulfilmentMethod === 'delivery'
      ? <AddressBlock title="Delivery address" name={customerName} address={deliveryAddress} />
      : <AddressBlock title="Fulfilment" name="Shop pickup" address="Ngara Tech Hub — Highlands Plaza, Ngara" />}
    <ItemsTable items={items} />
    <Totals subtotal={subtotal} discountKes={discountKes} deliveryFeeKes={deliveryFeeKes} total={amountKes} />
    <Text style={muted}>Action required: monitor payment status in the admin dashboard, then process the order after payment is confirmed.</Text>
  </Layout>;
}

export function CheckoutEmailVerificationEmail({ code, expiresMinutes = 10 }: { code: string; expiresMinutes?: number }) {
  return <Layout preview="Your Ngara Tech Hub checkout verification code." eyebrow="Checkout security" title="Verify your email address">
    <Text style={copy}>Enter this code at checkout to verify your email and check eligibility for the 5% first-order discount.</Text>
    <Section style={{ backgroundColor: PALE_BLUE, borderRadius: '10px', padding: '20px', marginTop: '18px', textAlign: 'center' }}>
      <Text style={{ color: MUTED, fontSize: '10px', fontWeight: 700, letterSpacing: '1px', margin: '0 0 8px' }}>YOUR VERIFICATION CODE</Text>
      <Text style={{ color: BLACK, fontSize: '32px', fontWeight: 700, letterSpacing: '8px', margin: 0 }}>{code}</Text>
    </Section>
    <Text style={muted}>This code expires in {expiresMinutes} minutes. If you did not request it, you can ignore this email. Never share this code with anyone.</Text>
  </Layout>
}

export function AdminPrintOrderEmail({ name, phone, email, service, reference, details, attachmentCount = 0 }: {
  name: string; phone: string; email: string; service: string; reference: string; details: string; attachmentCount?: number;
}) {
  return <Layout preview={`New print order ${reference} from ${name}`} eyebrow="Print order notification" title="A new print order has arrived">
    <Text style={copy}>A customer has submitted a print order through the website. Review the job details and uploaded artwork in the admin dashboard.</Text>
    <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>ORDER DETAILS</Text>
      <Text style={value}><strong>Reference:</strong> {reference}</Text>
      <Text style={value}><strong>Customer:</strong> {name}</Text>
      <Text style={value}><strong>Phone:</strong> {phone}</Text>
      <Text style={value}><strong>Email:</strong> {email}</Text>
      <Text style={value}><strong>Service:</strong> {service}</Text>
      <Text style={value}><strong>Artwork files:</strong> {attachmentCount}</Text>
    </Section>
    <Section style={{ backgroundColor: PALE_BLUE, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>JOB REQUIREMENTS</Text>
      <Text style={{ ...copy, whiteSpace: 'pre-wrap' }}>{details}</Text>
    </Section>
  </Layout>
}


export function PrintOrderReadyEmail({ name, reference, service, quoteKes, depositKes = 0, balanceKes, trackingUrl }: {
  name: string; reference: string; service: string; quoteKes?: number | null;
  depositKes?: number; balanceKes?: number | null; trackingUrl?: string | null;
}) {
  return <Layout preview={`Your print order ${reference} is ready for collection.`} eyebrow="Print order ready" title={`Your prints are ready, ${name}!`}>
    <Text style={copy}>Good news — your custom print order is complete and ready for collection at Ngara Tech Hub.</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: '8px', padding: '15px', marginTop: '16px' }}>
      <Text style={{ color: '#AAB5BF', fontSize: '10px', letterSpacing: '1px', margin: 0 }}>PRINT ORDER REFERENCE</Text>
      <Text style={{ color: BLUE, fontSize: '20px', fontWeight: 700, margin: '5px 0 0' }}>{reference}</Text>
      <Text style={{ color: WHITE, fontSize: '12px', margin: '8px 0 0' }}>{service}</Text>
    </Section>
    <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>COLLECTION DETAILS</Text>
      <Text style={value}>Ngara Tech Hub</Text>
      <Text style={value}>Highlands Plaza, Ngara, opposite Qwetu Parklands, Nairobi</Text>
      <Text style={value}>Please quote your reference when you arrive.</Text>
    </Section>
    {typeof quoteKes === 'number' ? <Section style={{ backgroundColor: PALE_BLUE, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>PAYMENT SUMMARY</Text>
      <Row><Column><Text style={{ ...muted, margin: '4px 0' }}>Quoted total</Text></Column><Column style={{ textAlign: 'right' }}><Text style={{ ...copy, margin: '4px 0' }}>{money(quoteKes)}</Text></Column></Row>
      <Row><Column><Text style={{ ...muted, margin: '4px 0' }}>Deposit received</Text></Column><Column style={{ textAlign: 'right' }}><Text style={{ ...copy, margin: '4px 0' }}>{money(depositKes)}</Text></Column></Row>
      {typeof balanceKes === 'number' && balanceKes > 0 ? <Row><Column><Text style={{ color: BLACK, fontSize: '13px', fontWeight: 700, margin: '5px 0' }}>Balance due</Text></Column><Column style={{ textAlign: 'right' }}><Text style={{ color: BLACK, fontSize: '15px', fontWeight: 700, margin: '5px 0' }}>{money(balanceKes)}</Text></Column></Row> : null}
    </Section> : null}
    <TrackingLink href={trackingUrl} />
    <Text style={copy}>Thank you for choosing Ngara Tech Hub. We look forward to seeing you.</Text>
  </Layout>;
}


export function CollectionReminderEmail({ name, reference, kind, service, reminderHours = 24, trackingUrl }: {
  name: string; reference: string; kind: string; service?: string | null; reminderHours?: number; trackingUrl?: string | null;
}) {
  const isSecondReminder = reminderHours >= 48;
  return <Layout preview={isSecondReminder ? `Second reminder: your ${kind} is still waiting for collection.` : `A friendly reminder: your ${kind} is waiting for collection.`} eyebrow={isSecondReminder ? "Second collection reminder" : "Collection reminder"} title={isSecondReminder ? `Please collect your order, ${name}` : `Your order is waiting, ${name}`}>
    <Text style={copy}>{isSecondReminder ? `Your ${kind} has been ready for collection for 48 hours and is still waiting at Ngara Tech Hub.` : `Just a friendly reminder that your ${kind} is still waiting for collection at Ngara Tech Hub.`}</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: '8px', padding: '15px', marginTop: '16px' }}>
      <Text style={{ color: '#AAB5BF', fontSize: '10px', letterSpacing: '1px', margin: 0 }}>REFERENCE</Text>
      <Text style={{ color: BLUE, fontSize: '20px', fontWeight: 700, margin: '5px 0 0' }}>{reference}</Text>
      {service ? <Text style={{ color: WHITE, fontSize: '12px', margin: '8px 0 0' }}>{service}</Text> : null}
    </Section>
    <Section style={{ border: `1px solid ${BORDER}`, borderRadius: '8px', padding: '14px', marginTop: '14px' }}>
      <Text style={label}>COLLECTION DETAILS</Text>
      <Text style={value}>Ngara Tech Hub — Ground Floor, Highlands Plaza, Ngara (opposite Qwetu Parklands), Nairobi.</Text>
      <Text style={value}>Open daily, 9:00 AM – 7:00 PM.</Text>
      <Text style={value}><a href={BUSINESS.directions}>Get directions on Google Maps</a></Text>
    </Section>
    <Text style={copy}>Can't make it to the shop? Reply to this email or message us on WhatsApp at +254 769 705 399 to arrange rider or courier delivery to your doorstep.</Text>
    <TrackingLink href={trackingUrl} />
    <Text style={copy}>Thank you for choosing Ngara Tech Hub. We look forward to seeing you.</Text>
  </Layout>;
}


export function PrivacyRequestCustomerEmail({ name, reference, requestType, status, adminNotes, accountUrl, responseWindow }: {
  name: string; reference: string; requestType: string; status: string; adminNotes?: string | null;
  accountUrl: string; responseWindow?: string;
}) {
  const isVerification = status === "identity_verification_required";
  const isCompleted = status === "completed";
  const isDeclined = status === "declined";
  const title = isVerification ? "We need to verify your identity" : isCompleted ? "Your data request is complete" : isDeclined ? "An update about your data request" : "We received your data request";
  const intro = isVerification
    ? "Before we can proceed, we need to confirm that you are the person entitled to this information. Please follow the instructions below."
    : isCompleted
      ? "We have completed the review and processing of your data request."
      : isDeclined
        ? "We are unable to fulfil this request. The reason and any applicable retention explanation are included below."
        : "Your privacy request has been safely received by Ngara Tech Hub. We will review it and keep you updated.";
  return <Layout preview={title + " — Ngara Tech Hub"} eyebrow="Privacy request update" title={title}>
    <Text style={copy}>Hello {name || "there"},</Text>
    <Text style={copy}>{intro}</Text>
    <Section style={{ backgroundColor: BLACK, borderRadius: "8px", padding: "14px", marginTop: "16px" }}>
      <Text style={{ color: "#AAB5BF", fontSize: "10px", letterSpacing: "1px", margin: 0 }}>REQUEST REFERENCE</Text>
      <Text style={{ color: BLUE, fontSize: "19px", fontWeight: 700, margin: "5px 0 0" }}>{reference}</Text>
      <Text style={{ color: WHITE, fontSize: "12px", margin: "7px 0 0" }}>Request type: {requestType.replaceAll("_", " ")}</Text>
    </Section>
    {responseWindow && !isVerification && !isCompleted && !isDeclined ? <Text style={copy}>We aim to respond within 30 days, in line with the applicable data protection requirements. If a lawful extension or exception applies, we will let you know.</Text> : null}
    {adminNotes ? <Section style={{ backgroundColor: PALE_BLUE, borderRadius: "8px", padding: "14px", marginTop: "14px" }}>
      <Text style={label}>{isVerification ? "WHAT YOU NEED TO DO" : isDeclined ? "REASON / EXPLANATION" : "NOTE FROM NGARA TECH HUB"}</Text>
      <Text style={{ ...copy, whiteSpace: "pre-wrap" }}>{adminNotes}</Text>
    </Section> : null}
    {isCompleted ? <Section style={{ marginTop: "18px" }}>
      <a href={accountUrl} style={{ display: "block", backgroundColor: BLUE, borderRadius: "7px", color: BLACK, fontSize: "14px", fontWeight: 700, padding: "14px 18px", textAlign: "center", textDecoration: "none" }}>SIGN IN TO YOUR ACCOUNT</a>
      <Text style={muted}>If a data export was generated for your access request, sign in and download it from your privacy requests section. We never attach sensitive personal data to ordinary email.</Text>
    </Section> : null}
    <Text style={copy}>If you need help, contact us on WhatsApp at +254 769 705 399 or visit Ngara Tech Hub, Highlands Plaza, Ngara, Nairobi.</Text>
  </Layout>;
}

export function AdminPrivacyRequestEmail({ customerEmail, reference, requestType, status, details, adminNotes, accountUrl }: {
  customerEmail: string; reference: string; requestType: string; status: string;
  details?: string | null; adminNotes?: string | null; accountUrl: string;
}) {
  const isNew = status === "received";
  const title = isNew ? "New privacy request received" : status === "export_generated" ? "Customer data export generated" : "Privacy request status changed";
  return <Layout preview={title + " — Ngara Tech Hub"} eyebrow="Admin privacy alert" title={title}>
    <Text style={copy}>A privacy request requires your attention in the Ngara Tech Hub admin portal.</Text>
    <Section style={{ border: `1px solid ${BORDER}`, borderRadius: "8px", padding: "14px", marginTop: "14px" }}>
      <Text style={value}><strong>Reference:</strong> {reference}</Text>
      <Text style={value}><strong>Customer:</strong> {customerEmail}</Text>
      <Text style={value}><strong>Request type:</strong> {requestType.replaceAll("_", " ")}</Text>
      <Text style={value}><strong>Status:</strong> {status.replaceAll("_", " ")}</Text>
    </Section>
    {details ? <Section style={{ backgroundColor: PALE_BLUE, borderRadius: "8px", padding: "14px", marginTop: "14px" }}>
      <Text style={label}>CUSTOMER DETAILS</Text>
      <Text style={{ ...copy, whiteSpace: "pre-wrap" }}>{details}</Text>
    </Section> : null}
    {adminNotes ? <Text style={copy}>Admin note: {adminNotes}</Text> : null}
    <Section style={{ marginTop: "18px" }}>
      <a href={accountUrl.replace("/account", "/admin/privacy-requests")} style={{ display: "block", backgroundColor: BLUE, borderRadius: "7px", color: BLACK, fontSize: "14px", fontWeight: 700, padding: "14px 18px", textAlign: "center", textDecoration: "none" }}>OPEN PRIVACY REQUESTS</a>
    </Section>
  </Layout>;
}
