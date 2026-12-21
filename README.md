# CrimsonTrendz

CrimsonTrendz is a TypeScript wholesale storefront built with the Next.js App Router, React, Tailwind CSS, Supabase Auth, Supabase Postgres and the Supabase JavaScript client. It has original brand styling and custom SVG catalog art; no reference-site code, logos, photography or protected copy are used.

## Included

- Responsive homepage, database-backed catalog, product/category routes, search, filters, sorting and pagination.
- Guest inquiry cart persisted in browser storage; cart contents can be sent to the inquiry form.
- Contact inquiries require a signed-in customer account, are validated with Zod, rate limited, stored against the customer's account, and optionally emailed to administrators through Resend. Rate limits use Upstash Redis when configured and fall back to process-local limits otherwise.
- Customers can submit pending orders before payment integration is configured. The order and inventory reservation are recorded for admin review; payment is not collected, and unpriced shipping is confirmed separately.
- Supabase Auth email/password sign-in, instantly confirmed customer account creation without a signup verification email, password recovery, optional Google OAuth, customer order history and role-based admin protection. A database trigger links Supabase identities to customer records.
- Admin dashboard for customer accounts, email-verification status and linked orders/inquiries, plus product/category management, inquiry status, order status, flat shipping methods and business/contact settings.
- Stripe Checkout session creation from server-read prices, server-side tax/shipping totals, product sales/destination guards, inventory reservation, and signed webhook reconciliation.
- Supabase schema setup with row-level security, customer/admin policies, account-sync triggers and transactional payment functions.
- Signed-in customers' orders and inquiries are linked to their account. Inquiry email is taken from the authenticated account, not trusted from the form. Admins can review customer activity at `/admin/customers`.
- Customers can review only products included in their own paid, processing, or completed orders. The API and database policies both enforce purchase eligibility.
- XML sitemap, robots.txt, metadata, structured product data, WhatsApp chat links and legal starter pages.
- Vitest unit tests and Playwright browser tests for desktop and mobile Chromium.

## Commercial data starts disabled

The setup SQL creates 3 categories and 11 sample lots with no prices, no verified inventory and online sales disabled. These are configuration examples, not verified inventory or offers for sale. Admins must verify product data, set pricing and inventory, and explicitly enable online sales before checkout can proceed. Country restrictions are configurable per product.

Confirm business identity, product specifications, lawful distribution and labeling for every destination, tax treatment, shipping rates and returns terms before launch. The legal pages are original starter copy and need local legal review. Do not add unverified approvals, certifications, manufacturer claims, expiry dates or medical claims.

## Requirements and local setup

- Node.js 24 LTS (or another version supported by the pinned Next.js release)
- A Supabase project
- npm

1. Add the Supabase values to `.env.local`:
   ```text
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   SUPABASE_SECRET_KEY=your-server-only-secret-key
   ```
2. In the Supabase SQL Editor, run the complete [`supabase/setup.sql`](./supabase/setup.sql) file once. It creates the tables, row-level security policies, auth triggers, payment functions, and disabled sample catalog.
3. Install dependencies with `npm install`.
4. Start the application with `npm run dev` and open http://localhost:3000.

In Supabase Auth, allow the local callback URL `http://localhost:3000/auth/callback` and the matching production callback URL. The application uses the Supabase JavaScript client for database reads and writes; it does not need a PostgreSQL connection URI.

If Supabase reports that `public.WebsiteSettings` is missing, first check whether the table exists in the Supabase Table Editor. If it does not, run the complete [`supabase/setup.sql`](./supabase/setup.sql) file once in the SQL Editor. If the table exists but is missing from the API schema cache (including the old `PublicWebsiteSettings` view error), run [`supabase/refresh-website-settings.sql`](./supabase/refresh-website-settings.sql) instead. The refresh script updates safe column access and reloads the API schema cache; it does not create the database schema.

For an existing database where registration fails with `duplicate key value violates unique constraint "User_email_key"`, run [`supabase/fix-auth-user-email-conflict.sql`](./supabase/fix-auth-user-email-conflict.sql) in the SQL Editor. It updates the auth trigger to link verified Supabase identities to existing customer rows without replacing their role. Do not rerun the full setup script for this issue.

For an existing database, run [`supabase/product-reviews.sql`](./supabase/product-reviews.sql) once to add customer reviews, moderation policies, and account-visible inquiry matching. Approved reviews appear on product pages. New databases already get these objects from `setup.sql`.

For an existing database, run [`supabase/purchased-reviews-account-required.sql`](./supabase/purchased-reviews-account-required.sql) after the base setup and after `product-reviews.sql` (if that file is needed). It restricts reviews to products from the customer's own confirmed orders and requires an authenticated account to insert inquiries. New databases already get these policies from `setup.sql`.

For an existing database, run [`supabase/manual-orders.sql`](./supabase/manual-orders.sql) after the base setup to enable order submissions when Stripe is not configured. Orders remain pending and do not collect payment; the migration lets the order RPC record whether payment is manual or Stripe. New databases already include this support in `setup.sql`.

For an existing database, run [`supabase/catalog-commercial-details.sql`](./supabase/catalog-commercial-details.sql) after the base setup. It adds database-backed lot pricing details, updates the seeded lot records, and inserts UPS, FedEx, and NEX as quote-based shipping methods. New databases already get these fields and methods from `setup.sql`.

If saving Website settings fails with a database permission error, run [`supabase/fix-website-settings-save.sql`](./supabase/fix-website-settings-save.sql) in the Supabase SQL Editor. Row-level security still limits settings changes to administrators.

For an existing database, run [`supabase/rename-brand.sql`](./supabase/rename-brand.sql) to change the default website name from Crimson Trade to CrimsonTrendz.

The `SUPABASE_SECRET_KEY` is required for server-side account creation and the optional `db:seed` command; the setup SQL already inserts the sample catalog. Keep it server-only and never use a `NEXT_PUBLIC_` prefix.

## First administrator

Create the account through `/my-account/register`, then promote it in the Supabase SQL Editor before using `/admin`:

```sql
UPDATE public."User"
SET role = 'ADMIN'
WHERE email = LOWER('admin@yourdomain.example')
  AND "emailVerified" IS NOT NULL;
```

Use the exact registered account email. Admin role changes are intentionally unavailable through public registration or customer-facing account screens.

## Optional service credentials

- Set `EMAIL_PROVIDER=resend`, `EMAIL_API_KEY`, `EMAIL_FROM` and `ADMIN_NOTIFICATION_EMAIL` for inquiry alerts. Supabase Auth sends password recovery emails; account registration does not send verification emails.
- Stripe payments are disabled by default so customers can submit pending orders without paying online. Set `PAYMENT_PROCESSING_ENABLED=true`, `PAYMENT_PROVIDER=stripe`, `PAYMENT_SECRET_KEY` and `PAYMENT_WEBHOOK_SECRET` when ready to activate Stripe Checkout. Configure a Stripe webhook at `/api/payments/stripe/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, and `checkout.session.expired`.
- Set the server-only `SUPABASE_SECRET_KEY` for instant-confirmed account creation and Stripe checkout/webhooks. Set `NEXT_PUBLIC_SITE_URL` when enabling Stripe checkout.
- Configure Google as an Auth provider in Supabase, then set `NEXT_PUBLIC_SUPABASE_GOOGLE_ENABLED=true` to show the Google sign-in option.
- Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for distributed rate limiting across application instances.
- Set the WhatsApp number and message in Admin → Website settings (or use the environment fallback).

Without these credentials, the associated features remain disabled and the storefront uses quote requests. Payment state changes only after a signed webhook is verified by the server.

## Checks

```text
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

Playwright uses Chromium. Install it with `npx playwright install chromium` if it is not already installed on the machine.

## Production deployment

Deploy to a Node.js host that supports the pinned Next.js 16 release. Set the Supabase URL and publishable key, apply `supabase/setup.sql` once in the Supabase SQL Editor, and run `npm run build`. Configure HTTPS, DNS, database backups, service monitoring and production callback URLs. For online payments, also configure the server-only Supabase secret key, Stripe test credentials and `NEXT_PUBLIC_SITE_URL`; verify order recording, stock reservation and webhook reconciliation before enabling any product for online sale.

Image upload/gallery storage, carrier rating/tracking integrations, invoice/export tools, customer account editing, homepage content editing and jurisdiction-specific tax calculation still need production-specific implementation/configuration. Without Upstash credentials, the rate limiter falls back to process-local storage. Flat shipping rates must be supplied by the business.
