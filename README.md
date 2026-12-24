# EcoCollect — Smart Waste Collection & Recycling Platform

EcoCollect helps households and businesses request waste pickups, lets a waste management company approve, schedule and collect them, and tracks how the collected waste is sorted and recycled.

> 🚧 Work in progress. Live links, demo credentials and screenshots will be added before submission.

## Roles

| Role | What they do |
|---|---|
| **Customer** | Requests waste collection, tracks requests, pays the final fee, sees recycling results |
| **Operator** | Schedules assigned pickups, records actual weights, records recycling |
| **Admin** | Manages categories, pricing, areas, recycling centers, operators and all requests |

## Repository structure

```
.
├── client/   # Next.js (App Router) frontend + Better Auth
└── server/   # Express + MongoDB REST API
```

## Tech stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Motion, Recharts
- **Auth:** Better Auth (MongoDB adapter, JWT plugin, Google sign-in), role-based access control
- **Backend:** Node.js, Express, TypeScript, MongoDB, Mongoose
- **Payments:** Stripe (Checkout + webhook verification)
- **AI:** Google Gemini
- **Images:** Cloudinary

## Getting started

Setup instructions are in [`client/README.md`](client/README.md) and [`server/README.md`](server/README.md).
