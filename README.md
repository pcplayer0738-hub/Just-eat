# Just Eat ¹⁸

Three React Native (Expo + TypeScript + Expo Router) apps on one Supabase backend.

| App | Folder | Who uses it |
|---|---|---|
| Customer | `customer-app/` | Browse, order, pay, track |
| Restaurant | `restaurant-app/` | Register, manage menu, accept and prepare orders |
| Delivery Partner | `delivery-app/` | Go online, accept deliveries, deliver, get paid |

```
just-eat-18/
├── customer-app/  restaurant-app/  delivery-app/   # separate Expo apps (own package.json, app.config.ts, .env)
├── shared/        # types, theme, status machine, UI components, hooks, Supabase client, payment interface
├── supabase/      # migrations (schema, functions, RLS, realtime), seed, edge functions
└── package.json   # npm workspaces
```

## How the apps talk to each other

All state changes go through the same Supabase project. Clients can **read** orders (filtered by Row Level Security) but can **not** update them directly. Every change goes through a SQL function that checks who you are and which transitions are allowed:

```
Customer  place_order()            -> order "placed"            (prices computed on the server from the cart)
Restaurant update_order_status()   -> accepted -> preparing -> ready_for_pickup
   trigger                         -> creates a delivery request (delivery_assignments)
Partner   accept_delivery()        -> only if online + approved, one active delivery at a time, race-safe
Partner   update_delivery_status() -> arrived_at_restaurant -> picked_up -> out_for_delivery -> delivered
   (also updates the order status, and marks Cash on Delivery as paid)
```
Supabase Realtime pushes every change to the other apps (RLS applies to realtime too). Partners only see delivery requests while `is_online` and `verification_status = 'approved'`.

## Setup

Requirements: Node 20+, a Supabase project, the [Supabase CLI](https://supabase.com/docs/guides/cli), Expo Go or a development build.

1. **Install**
   ```bash
   npm install            # at the repo root (workspaces)
   ```
2. **Database**
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   npm run db:push        # applies supabase/migrations/0001..0004
   ```
   Then paste `supabase/seed/seed.sql` into the SQL editor (categories + coupons `WELCOME50`, `JUST18`).
3. **Auth settings** (Dashboard → Authentication): enable Email; for the "email code" login, make the email template include `{{ .Token }}`. Turn on *Confirm email* for production.
4. **Environment variables.** In each app folder: `cp .env.example .env` and fill in:

   | Variable | Apps | Notes |
   |---|---|---|
   | `EXPO_PUBLIC_SUPABASE_URL` | all | Project URL |
   | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | all | Public anon key. Never put the service-role key in an app |
   | `GOOGLE_MAPS_API_KEY` | customer, delivery | Needed for Android maps in builds. Create a key in Google Cloud (Maps SDK for Android/iOS) |
   | `EXPO_PUBLIC_SUPPORT_EMAIL` | customer | Help & Support mailto |

   `.env` files are git-ignored.
5. **Run**
   ```bash
   npm run customer       # or restaurant / delivery
   ```
   Expo may ask you to align package versions: run `npx expo install --fix` inside each app once.
6. **Demo data**
   1. In the Restaurant app, register a restaurant account. It starts as `pending`.
   2. Approve it (SQL editor): `update restaurants set verification_status='approved', is_open=true where name='Your name';`
   3. `select public.seed_demo_menu('<restaurant_id>');`
   4. In the Delivery app, register a partner, then: `update delivery_partners set verification_status='approved' where id='<user id>';`
   5. Place an order in the Customer app and watch it move through all three apps.

   Verification is approved by an admin by hand (SQL editor or your own admin tool). There is no admin UI yet.

## Payments

* **Cash on Delivery**: works end to end. The partner confirms cash collection and the server marks it paid.
* **Online**: the architecture is in place but **not connected to a provider**, and nothing is faked:
  * `shared/payments/provider.ts` defines the `PaymentProvider` interface.
  * `supabase/functions/create-payment` creates a Razorpay order. `supabase/functions/payment-webhook` verifies Razorpay's signature and is the **only** thing that sets an online payment to `paid` or `failed`.
  * Needed from you: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
    ```bash
    supabase secrets set RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=...
    supabase functions deploy create-payment
    supabase functions deploy payment-webhook --no-verify-jwt
    ```
  * Add the webhook URL in the Razorpay dashboard (events `payment.captured`, `payment.failed`).
  * Install `react-native-razorpay` in a development build and implement `openRazorpayCheckout` in `customer-app/lib/payments.ts`. Until then online orders stay "payment pending".

## Security model

* Row Level Security on every table; `anon` has no access; the app only holds the anon key.
* Roles come from signup metadata but `admin` can never be self-assigned. Users cannot update their own `role`, `verification_status`, ratings or any money column (column-level grants).
* Orders, payments and delivery assignments are written only by `SECURITY DEFINER` functions with explicit authorization and state-machine checks.
* Payout details (UPI / bank) live in `payout_accounts`, readable only by their owner.
* Storage: `food-images` (public read, write only in your own `<user id>/` folder) and `partner-documents` (private).
* Inputs are validated in the apps and again in the database (constraints, functions).

## Build

```bash
npm i -g eas-cli && eas login
cd customer-app && eas build -p android --profile preview     # same for restaurant-app / delivery-app
```
Each app has its own bundle id (`in.justeat18.customer`, `.restaurant`, `.delivery`). Change them in `app.config.ts` before publishing.

## Status of this foundation (please read)

This code was written without being able to install packages or run a device here, so **it has not been compiled or run yet**. Expect to fix small type or version issues on first run (`npm run typecheck`, `npx expo install --fix`). The SQL has not been executed against Postgres yet either: run the migrations on a fresh project first and fix anything the CLI reports.

**Implemented (real Supabase calls):** auth (password + email code), role gating, customer home / search / restaurant menu / cart in DB / coupons / addresses with GPS / checkout (COD) / orders list / live tracking with map, rider info and ETA / cancel / reviews / favorites / notifications / profile; restaurant registration with payout details + verification gate, live incoming orders, accept / reject / preparing / ready, order details, menu CRUD with gallery photo upload, availability, categories, open/close, earnings, reviews, profile; delivery registration with vehicle, payout and documents, verification gate, online/offline with live location, real-time requests, accept / reject, full status flow, navigation link, COD confirmation, history, earnings.

**Not built yet / only scaffolded:**
* Customer: onboarding carousel, dedicated food-details screen, location search / map picker (addresses are saved at your current GPS position), Settings screen (dark/light follows the phone), order-details screen separate from tracking.
* Restaurant: Offers & Discounts (coupons are global and created by admin), staff management UI (`restaurant_staff` table and RLS exist), opening hours editor (column exists).
* Delivery: background location tracking (needs `expo-task-manager` + background permission), in-app turn-by-turn (opens Google Maps instead), Settings screen.
* Push notifications (in-app notifications only), admin dashboard, automated tests, refunds.
