# EcoCollect — Server

The EcoCollect REST API: waste categories, service areas, collection requests, payments, recycling records, notifications, dashboard statistics and the AI assistant.

Built with **Express 5**, **TypeScript** (ES modules), **MongoDB** and **Mongoose**. Requests are authenticated with JWTs issued by Better Auth on the client and verified here against its JWKS endpoint.

## Requirements

- Node.js 22 or newer
- A MongoDB database (the same one the client uses)

## Setup

```bash
cd server
npm install
cp .env.example .env   # then fill in the values
npm run dev            # http://localhost:5000
```

Check it is running: `GET http://localhost:5000/api/health`

## Environment variables

| Variable                                                                 | Required | Description                                                                                    |
| ------------------------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                               | —        | `development`, `production` or `test` (default `development`)                                  |
| `PORT`                                                                   | —        | Port to listen on (default `5000`)                                                             |
| `CLIENT_URL`                                                             | ✅       | Frontend origin(s), comma-separated. Used for CORS and payment redirects                       |
| `MONGODB_URI`                                                            | ✅       | MongoDB connection string including the database name                                          |
| `AUTH_URL`                                                               | ✅       | Better Auth base URL (the client app). Tokens are verified against `${AUTH_URL}/api/auth/jwks` |
| `STRIPE_SECRET_KEY`                                                      | payments | Stripe secret key (test mode)                                                                  |
| `STRIPE_WEBHOOK_SECRET`                                                  | payments | Stripe webhook signing secret                                                                  |
| `GEMINI_API_KEY`                                                         | AI       | Google Gemini API key                                                                          |
| `GEMINI_MODEL`                                                           | —        | Gemini model (default `gemini-3.5-flash-lite`)                                                 |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | uploads  | Cloudinary credentials                                                                         |

The server validates these at startup and exits with a clear message if a required one is missing or malformed.

## Scripts

| Script                            | What it does                                                             |
| --------------------------------- | ------------------------------------------------------------------------ |
| `npm run dev`                     | Start with hot reload (tsx)                                              |
| `npm run build`                   | Compile TypeScript to `dist/`                                            |
| `npm start`                       | Run the compiled build                                                   |
| `npm test`                        | Vitest + Supertest suites (offline, no database needed)                  |
| `npm run seed`                    | Categories, service areas and recycling centers                          |
| `npm run seed:demo`               | Demo logins and eight months of demo pickups (`-- --clean-test` as well) |
| `npm run lint`                    | ESLint                                                                   |
| `npm run typecheck`               | TypeScript type check                                                    |
| `npm run format` / `format:check` | Prettier                                                                 |

## Project structure

```
src/
├── app.ts                 Express app: security headers, CORS, JSON, routes, error handling
├── index.ts               Connects to MongoDB, then starts listening
├── config/                Environment validation (zod) and the MongoDB connection
├── constants/             Roles, request/payment statuses, time slots
├── middlewares/           authenticate, authorize, rateLimit, ensureDb, notFound, errorHandler
├── modules/<feature>/     One folder per feature: model, validation, service, controller, routes
│   ├── user/              Users created by Better Auth (collection `user`)
│   ├── category/          Waste categories with price per kg and price history
│   ├── area/              Service areas
│   ├── recyclingCenter/   Recycling centers
│   ├── request/           Collection requests and the status workflow
│   ├── payment/           Payment attempts, Stripe Checkout and webhooks
│   ├── notification/      In-app notifications
│   ├── stats/             Dashboard aggregations
│   └── ai/                EcoBot assistant (Google Gemini)
├── routes/                Mounts every module under /api
├── seed/                  Starter catalogue and demo data
└── utils/                 ApiError, response helpers, shared zod schemas, ownership checks
test/                      Vitest + Supertest suites
```

## Authentication and roles

1. The user signs in on the client, where Better Auth runs (email/password or Google).
2. The client asks Better Auth for a short-lived JWT and sends it as `Authorization: Bearer <token>`.
3. `authenticate` verifies the signature against `${AUTH_URL}/api/auth/jwks` and checks the issuer and audience. It then reloads the user from MongoDB, so role changes and deactivated accounts take effect immediately.
4. `authorize('admin')`, `authorize('operator')` and so on restrict a route to certain roles. Services also check ownership: customers only see their own requests, and operators only see requests assigned to them.

| Status | Meaning                                                       |
| ------ | ------------------------------------------------------------- |
| 401    | Missing, invalid or expired token                             |
| 403    | Signed in, but the role is not allowed or account is inactive |
| 404    | Record does not exist or belongs to someone else              |

## Request workflow

```
REQUESTED → APPROVED → SCHEDULED → COLLECTED → AWAITING_PAYMENT → PAID → COMPLETED
     └──────────┴───────────┴──→ REJECTED (admin) / CANCELLED (customer, before collection)
```

The payment status (`UNPAID`, `PENDING`, `PAID`, `FAILED`) is stored separately from the request status. Every allowed move is defined in `modules/request/request.workflow.ts`, and each one is recorded in the request's timeline.

## API response format

Every response uses the same shape:

```json
{ "success": true, "message": "OK", "data": {}, "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Invalid email" }] }
```

`meta` is only present on paginated lists.
