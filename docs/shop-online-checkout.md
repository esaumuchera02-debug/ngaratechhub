# Shop online checkout setup

The shop cart offers two independent order paths:

- **Order on WhatsApp** sends the existing cart message to Ngara Tech Hub.
- **Order online** collects customer details, lets the customer choose free shop pickup or delivery, and uses the existing Daraja sandbox STK Push flow.

## Delivery pricing

Delivery distance is calculated as driving distance from:

`Highlands Plaza, Ground Floor, Opposite Qwetu Parklands, Ngara, Nairobi`

The server calculates the fee and repeats the calculation immediately before initiating the STK Push. Client-submitted delivery fees are never trusted.

Server-side Lovable Cloud secrets required for delivery pricing:

- `GOOGLE_MAPS_API_KEY` — Google Maps Distance Matrix API key with billing and the Distance Matrix API enabled.
- `DELIVERY_BASE_FEE_KES` — base delivery fee; defaults to `150` and cannot be set below KSh 150.
- `DELIVERY_PER_KM_KES` — additional rate per kilometre; defaults to `30`. The distance is rounded up to the next whole kilometre for pricing.

Formula: `delivery fee = base fee + (ceil(driving distance in km) × per-km rate)`.

Pickup has a zero delivery fee. These defaults are configurable and should be confirmed by the shop before live customer payments are enabled.

## Database

Apply `drizzle/migrations/0005_order_fulfilment_delivery.sql` to the connected Supabase database before testing. It adds the fulfilment method, delivery address, road distance and delivery fee to `public.orders`.

## M-PESA

The existing M-PESA integration remains sandbox-only. Keep the existing Daraja secrets server-side in Lovable Cloud. Do not expose credentials through `VITE_*` variables or commit them to the repository.

The checkout cannot calculate delivery until `GOOGLE_MAPS_API_KEY` is configured. Online payment should remain in sandbox until the database migration, Maps billing/API setup and a full sandbox transaction have all been verified.
