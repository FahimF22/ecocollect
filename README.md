# EcoCollect — Smart Waste Collection & Recycling Platform

EcoCollect lets households and businesses book waste pickups online. Admins approve requests and assign operators. Operators schedule the pickup, weigh the waste and record how each category was recycled. Customers pay the final fee with Stripe and can follow every step.

## Live demo

|             |                                                                     |
| ----------- | ------------------------------------------------------------------- |
| Frontend    | https://ecocollect-web-gamma.vercel.app                             |
| Backend API | https://ecocollect-api-six.vercel.app (health check: `/api/health`) |
| Repository  | https://github.com/FahimF22/ecocollect                              |

### Demo accounts

| Role     | Email                     | Password           |
| -------- | ------------------------- | ------------------ |
| Admin    | `admin@ecocollect.com`    | `EcoAdmin@2026`    |
| Operator | `operator@ecocollect.com` | `EcoOperator@2026` |
| Customer | `customer@ecocollect.com` | `EcoCustomer@2026` |

Each role is sent to its own dashboard after signing in: `/admin/dashboard`, `/operator/dashboard` or `/dashboard`.

**Paying in test mode:** the demo customer has a pickup waiting for payment. Use card `4242 4242 4242 4242` with any future expiry date and any CVC. Card `4000 0000 0000 0002` shows a declined payment.

The database is seeded with about eight months of demo history so the charts have data. Seeded payments are marked as demo records (their ids start with `demo_`). Payments you make in the app go through Stripe test mode.

## Features

**Customer**

- Request a pickup in four steps: waste categories with estimated weights and optional photos, pickup details, a review with the estimated fee, then submit
- Follow each request through a status timeline, cancel before collection, and pay the final fee with Stripe Checkout
- Payment history with receipts, a dashboard with recycling impact, in-app notifications and a profile with a photo
- EcoBot, an AI recycling assistant powered by Google Gemini

**Operator**

- Dashboard cards and charts: collection statistics, waste by category, total collected weight and the share recycled
- Confirm pickup schedules, record the measured weight of each category with an optional proof photo, record which recycling center received each category, then mark the request as completed

**Admin**

- Dashboard with nine summary cards and five charts: monthly requests, monthly revenue, waste by category, recycled vs non-recycled, and request status. Also area-wise and recycling-center tables
- Manage pickup requests (approve and assign, reassign, reject), operators, waste categories with images, pricing with history, service areas and recycling centers
- All payments, with search, filters and details

**Across the app**

- Better Auth with email/password and Google sign-in. Role-based access is checked in the Next.js app and again on every API call
- Search, filtering, sorting and pagination on admin and operator lists, kept in the URL
- Stripe payments are verified on the server through Checkout sessions and signed webhooks; the success page is never trusted. Retries are allowed, duplicates are refunded automatically, and a request can have at most one paid payment
- Dashboard figures come from MongoDB aggregation pipelines over real records
- Skeleton loaders, and 404, 500, 401 and 403 pages. Responsive from phones to desktops

### Request workflow

```
REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED
     └──────────┴───────────┴──→ REJECTED (by an admin) or CANCELLED (by the customer)
```

The request status and the payment status are stored separately: `UNPAID`, `PENDING`, `PAID` or `FAILED`.

## Tech stack

| Layer    | Technology                                                                                                                        |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Motion, TanStack Query, React Hook Form + Zod, Recharts |
| Auth     | Better Auth (MongoDB adapter, JWT plugin, Google OAuth)                                                                           |
| Backend  | Node.js, Express 5, TypeScript, MongoDB Atlas, Mongoose, Zod                                                                      |
| Payments | Stripe Checkout and webhooks (test mode)                                                                                          |
| AI       | Google Gemini (`@google/genai`)                                                                                                   |
| Images   | Cloudinary                                                                                                                        |
| Quality  | Vitest, Supertest, ESLint, Prettier, GitHub Actions                                                                               |
| Hosting  | Vercel (frontend and API)                                                                                                         |

## Repository structure

```
.
├── client/              Next.js app: website, dashboards and Better Auth
├── server/              Express REST API
└── .github/workflows/   CI: lint, typecheck and tests for both apps
```

More detail: [`client/README.md`](client/README.md) and [`server/README.md`](server/README.md).

## Run it locally

Requirements: Node.js 22+, a MongoDB database, and Stripe test, Google OAuth, Gemini and Cloudinary keys.

```bash
# 1. API
cd server
npm install
cp .env.example .env          # fill in the values
npm run seed                  # categories, service areas, recycling centers
npm run dev                   # http://localhost:5000

# 2. Web app (second terminal)
cd client
npm install
cp .env.example .env.local    # fill in the values
npm run seed:admin            # the first admin account
npm run dev                   # http://localhost:3000

# 3. Optional: demo accounts and history
cd server
npm run seed:demo
```

To test Stripe webhooks locally, run `stripe listen --forward-to localhost:5000/api/payments/webhook` and put the printed secret in `STRIPE_WEBHOOK_SECRET`.

## Tests and CI

```bash
cd server && npm test        # Vitest + Supertest, runs offline
cd client && npm run typecheck && npm run lint
```

GitHub Actions runs lint, typecheck, tests and the format check for both apps on every push.

## Deployment

The two apps are deployed as two Vercel projects from this repository, with root directories `client` and `server`. Every push to `main` deploys both; each app's `vercel.json` turns off deployments from `dev`.

- **Server env:** everything in `server/.env.example`, with `NODE_ENV=production`, and `CLIENT_URL` and `AUTH_URL` set to the frontend URL
- **Client env:** everything in `client/.env.example`, with `BETTER_AUTH_URL` set to the frontend URL and `NEXT_PUBLIC_API_URL` set to `<API URL>/api`
- **Better Auth secret:** use the same `BETTER_AUTH_SECRET` wherever the same database is used. Better Auth encrypts its JWT signing keys with it
- **Stripe:** a webhook endpoint at `<API URL>/api/payments/webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `payment_intent.payment_failed`
- **Google OAuth:** add `<frontend URL>/api/auth/callback/google` as an authorised redirect URI
- **MongoDB Atlas:** allow connections from Vercel (`0.0.0.0/0`)
