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
npm run seed:admin           # create the first admin from ADMIN_* in .env.local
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
| `ADMIN_PHONE`                                   | Optional phone number for the seeded admin                                           |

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
| `npm run seed:admin`              | Create or repair the initial admin     |

## Authentication and roles

- **Better Auth** runs inside this app (`src/lib/auth.ts`, served at `/api/auth/*`) and stores users, sessions and accounts in MongoDB.
- **Sign-up** asks for full name, email, phone and password. It always creates a **Customer**: `role` and `isActive` cannot be set from the browser. Users can also sign in with **Google**.
- **Admin** is created only by `npm run seed:admin`. **Operators** are created only by an admin, from the dashboard.
- Passwords are hashed with **bcrypt**. Deactivated accounts cannot sign in.
- To call the Express API, the browser gets a 15-minute JWT from `/api/auth/token` and sends it as `Authorization: Bearer <token>` (`src/lib/api.ts`). Express verifies it against `/api/auth/jwks`.

Route protection happens in three layers:

1. `src/proxy.ts`: visitors without a session cookie who open `/dashboard`, `/operator` or `/admin` are sent to `/login?callbackUrl=…`.
2. Each area's layout checks the session and role on the server (`RoleGate`). The wrong role sees the **Access denied** page; an admin or operator who opens another area is sent to their own dashboard.
3. The Express API checks the token, role and ownership again on every request.

| Role     | Dashboard             |
| -------- | --------------------- |
| Customer | `/dashboard`          |
| Operator | `/operator/dashboard` |
| Admin    | `/admin/dashboard`    |
