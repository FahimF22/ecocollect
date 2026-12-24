# EcoCollect — Client

The EcoCollect frontend: public website, Customer / Operator / Admin dashboards, and authentication (Better Auth).

Built with **Next.js 16 (App Router, Cache Components)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui** (Radix) and **Better Auth**.

## Requirements

- Node.js 22 or newer
- The [EcoCollect server](../server/README.md) running locally (default `http://localhost:5000`)
- A MongoDB database (the same one the server uses)

## Setup

```bash
cd client
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

## Environment variables

| Variable                                        | Description                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| `BETTER_AUTH_URL`                               | Public URL of this app (`http://localhost:3000` locally)                             |
| `BETTER_AUTH_SECRET`                            | Long random string used to sign sessions                                             |
| `MONGODB_URI`                                   | MongoDB connection string including the database name                                |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`     | Google OAuth credentials. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google` |
| `NEXT_PUBLIC_API_URL`                           | Express API base URL, e.g. `http://localhost:5000/api`                               |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Initial admin account, used only by the seed script                                  |

Variables starting with `NEXT_PUBLIC_` are bundled into the browser, so they must never contain secrets.

## Scripts

| Script                            | What it does                           |
| --------------------------------- | -------------------------------------- |
| `npm run dev`                     | Start the development server           |
| `npm run build`                   | Production build                       |
| `npm start`                       | Serve the production build             |
| `npm run lint`                    | ESLint                                 |
| `npm run typecheck`               | TypeScript type check                  |
| `npm run format` / `format:check` | Prettier (with Tailwind class sorting) |
