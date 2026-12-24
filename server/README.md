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
| `GEMINI_MODEL`                                                           | —        | Gemini model (default `gemini-2.5-flash`)                                                      |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | uploads  | Cloudinary credentials                                                                         |

The server validates these at startup and exits with a clear message if a required one is missing or malformed.

## Scripts

| Script                            | What it does                  |
| --------------------------------- | ----------------------------- |
| `npm run dev`                     | Start with hot reload (tsx)   |
| `npm run build`                   | Compile TypeScript to `dist/` |
| `npm start`                       | Run the compiled build        |
| `npm run lint`                    | ESLint                        |
| `npm run typecheck`               | TypeScript type check         |
| `npm run format` / `format:check` | Prettier                      |

## API response format

Every response uses the same shape:

```json
{ "success": true, "message": "OK", "data": {} }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Invalid email" }] }
```
