import * as React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'

const shell = {
  backgroundColor: '#f6f7f9',
  color: '#243447',
  fontFamily: 'Arial, sans-serif',
  padding: '32px 16px',
}
const card = {
  backgroundColor: '#ffffff',
  border: '1px solid #e7e9ed',
  borderRadius: '12px',
  margin: '0 auto',
  maxWidth: '560px',
  padding: '32px',
}
const muted = { color: '#667085', fontSize: '13px', lineHeight: '20px' }
const line = { fontSize: '14px', lineHeight: '23px' }

function Layout({ preview, children }: { preview: string; children: React.ReactNode }) {
  return <Html><Head /><Preview>{preview}</Preview><Body style={shell}>
    <Container style={card}>
      <Text style={{ color: '#ff6f61', fontSize: '13px', fontWeight: 700, letterSpacing: '1px' }}>NGARA TECH HUB</Text>
      {children}
      <Section style={{ borderTop: '1px solid #e7e9ed', marginTop: '28px', paddingTop: '16px' }}>
        <Text style={muted}>Highlands Plaza, Ground Floor, opposite Qwetu Parklands, Ngara, Nairobi</Text>
        <Text style={muted}>WhatsApp support: +254 769 705 399 · ngaratech.co.ke</Text>
      </Section>
    </Container>
  </Body></Html>
}

export function EnquiryReceivedEmail({ name, enquiryId, kind, service, message }: {
  name: string; enquiryId: string; kind: string; service?: string | null; message: string
}) {
  return <Layout preview="We've received your message and will get back to you.">
    <Heading style={{ fontSize: '24px' }}>Thanks, {name}!</Heading>
    <Text style={line}>We've received your {kind === 'quote' ? 'quote request' : 'enquiry'}. Our team will review the details and get back to you.</Text>
    <Text style={line}><strong>Reference:</strong> {enquiryId.slice(0, 8).toUpperCase()}</Text>
    {service ? <Text style={line}><strong>Service:</strong> {service}</Text> : null}
    <Text style={line}><strong>Your message:</strong><br />{message}</Text>
    <Text style={muted}>This email confirms receipt only; it is not a quote or order confirmation.</Text>
  </Layout>
}

export function OrderConfirmationEmail({ name, orderId, amountKes, items, fulfilmentMethod, deliveryAddress }: {
  name: string; orderId: string; amountKes: number; items: Array<{ name: string; quantity: number; unit_price_kes: number }>;
  fulfilmentMethod: string; deliveryAddress?: string | null
}) {
  return <Layout preview="Your Ngara Tech Hub order has been received.">
    <Heading style={{ fontSize: '24px' }}>Order confirmation & invoice</Heading>
    <Text style={line}>We've received your order. Your M-PESA payment is still awaiting confirmation unless you've already completed it.</Text>
    <Text style={line}><strong>Order reference:</strong> {orderId.slice(0, 8).toUpperCase()}</Text>
    {items.map((item, i) => <Text key={i} style={line}>{item.quantity} × {item.name} — KES {(item.quantity * item.unit_price_kes).toLocaleString('en-KE')}</Text>)}
    <Text style={line}><strong>Total due:</strong> KES {amountKes.toLocaleString('en-KE')}</Text>
    <Text style={line}><strong>Collection:</strong> {fulfilmentMethod === 'delivery' ? 'Delivery' : 'Pickup'}{deliveryAddress ? ` — ${deliveryAddress}` : ''}</Text>
    <Text style={muted}>This is your order confirmation and payment invoice, not proof of payment. A receipt is sent only after Safaricom confirms payment.</Text>
  </Layout>
}

export function PaymentReceiptEmail({ name, orderId, amountKes, receiptNumber, transactionDate }: {
  name: string; orderId: string; amountKes: number; receiptNumber: string; transactionDate?: string | null
}) {
  return <Layout preview="Your M-PESA payment has been confirmed.">
    <Heading style={{ fontSize: '24px' }}>Payment received, {name}</Heading>
    <Text style={line}>Thank you. Safaricom has confirmed your payment to Ngara Tech Hub.</Text>
    <Text style={line}><strong>Order reference:</strong> {orderId.slice(0, 8).toUpperCase()}</Text>
    <Text style={line}><strong>Amount paid:</strong> KES {amountKes.toLocaleString('en-KE')}</Text>
    <Text style={line}><strong>M-PESA receipt:</strong> {receiptNumber}</Text>
    {transactionDate ? <Text style={line}><strong>Transaction date:</strong> {transactionDate}</Text> : null}
    <Text style={muted}>Please keep this email as proof of payment.</Text>
  </Layout>
}
