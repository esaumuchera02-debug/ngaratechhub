# Remaining security findings — deployment checklist

This change set addresses the nine reported findings across rewards, M-PESA callbacks, print artwork, privacy exports, print administration and logging.

## Required production configuration

Before deploying the callback-authentication change:

1. Generate a high-entropy random secret (at least 32 random bytes).
2. Add it to the Cloudflare Worker secrets as `MPESA_CALLBACK_SECRET`.
3. Keep `MPESA_CALLBACK_URL` set to the base URL only:
   `https://www.ngaratech.co.ke/api/public/mpesa/callback`
4. Redeploy the Worker. The application appends the secret as a query parameter when creating each Daraja STK request. Do not paste the secret into source control, a client-side setting, or a public issue.
5. Confirm a real STK callback reaches the endpoint and that a request without the token receives HTTP 401.

The secret must be configured before deployment. The payment server intentionally refuses to start a new STK request when it is missing, rather than issuing callbacks that cannot be authenticated.

## Database migration

Apply `drizzle/migrations/0050_print_order_security_guards.sql` to the production Supabase database. It fixes the trigger to use `auth.uid()` for the JWT caller identity and blocks authenticated direct updates that reassign a print customer's email or let staff edit their own print quote/status.

## Behaviour changes

- Ngara Rewards redemption now requires a signed, short-lived authorization minted only for the signed-in account's confirmed phone number. Email OTP remains an additional checkout verification step.
- Print artwork uploads require a short-lived server-issued token bound to a server-generated upload folder. A caller cannot claim another uploader's folder by guessing its path.
- Customer artwork is streamed through an authenticated route that checks the confirmed account email, print-order ownership and exact attachment path on every download. No storage signed URL is issued to the customer portal.
- Privacy export links are reduced to a 30-second lifetime. The download action still checks the signed-in user and their own privacy request before issuing the link.
- Print-order customer email addresses cannot be changed in the quote/status update flow.
- Privacy notification suppression logs mask the recipient email address.

## Verification

Run the repository CI build, lint and tests after applying the migration and configuring the callback secret. Perform a test checkout, a verified-phone rewards redemption, a print upload/download from the owning account, a denied download from a different account, and a Daraja callback with and without the token.
