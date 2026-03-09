# Diff

Portfolio-grade multi-vendor commerce platform with customer storefront, vendor operations, and admin control panel.

## Highlights

- Cinematic storefront with GSAP motion and one-time `DIFF` intro splash (per browser tab)
- Multi-vendor cart and reservation-aware checkout flow
- Stripe payment intents + reconciliation endpoint + idempotent webhook handling
- Vendor onboarding lifecycle (apply, review, approve/reject, reapply cooldown)
- Customer address book (Thailand-first, max 3 addresses, default support)
- Role-specific workspaces: customer, vendor, admin

## Tech Stack

- Frontend: Next.js 14, React 18, TypeScript, Tailwind CSS, shadcn-style UI primitives, GSAP
- API: NestJS, TypeScript, Prisma
- Database: PostgreSQL
- Payments: Stripe (test mode)
- Tooling: pnpm workspace + Turbo

## Monorepo Layout

- `apps/web` - Next.js app (storefront + vendor/admin UIs)
- `apps/api` - NestJS API (auth, catalog, inventory, orders, payments, admin)
- `packages/*` - shared libs/contracts (workspace-level)
- `docs/api.md` - endpoint index

## Prerequisites

- Node.js 20+
- Corepack enabled
- pnpm `10.x`
- Docker (for local Postgres)
- Stripe CLI (optional but recommended for webhook testing)

## Environment Setup

1. Create env files from the example:

```bash
cp .env.example .env
```

On Windows (cmd), use:

```bash
copy .env.example .env
```

2. If you run the API package directly, also copy env into `apps/api/.env`.

Required keys are documented in `.env.example`.

## Local Development

### 1) Install deps

```bash
corepack pnpm install
```

### 2) Start Postgres

```bash
docker compose up -d
```

### 3) Run Prisma setup

```bash
corepack pnpm --filter @apps/api prisma:migrate --name init
corepack pnpm --filter @apps/api prisma:constraints
corepack pnpm --filter @apps/api prisma:seed
```

### 4) Run both apps

```bash
corepack pnpm dev
```

- Web: `http://localhost:3000`
- API: `http://localhost:4000`

## Stripe Webhooks (Local)

```bash
stripe listen --events payment_intent.succeeded,payment_intent.payment_failed,payment_intent.canceled,payment_intent.processing,payment_intent.requires_action,charge.refunded,refund.updated,charge.dispute.created,charge.dispute.closed --forward-to http://localhost:4000/api/payments/stripe/webhook
```

Copy the generated `whsec_...` value into `STRIPE_WEBHOOK_SECRET`.

## Demo Accounts

- Customer: `customer@demo.local` / `Password123!`
- Vendor: `vendor@demo.local` / `Password123!`
- Admin: `admin@demo.local` / `Password123!`

## Useful Scripts

At repo root:

```bash
corepack pnpm dev
corepack pnpm build
corepack pnpm lint
corepack pnpm typecheck
```

Per app:

```bash
corepack pnpm -C apps/web dev
corepack pnpm -C apps/web build
corepack pnpm -C apps/api dev
corepack pnpm -C apps/api typecheck
```

## Troubleshooting

- Intro splash is once per browser tab; to replay it:

```js
sessionStorage.removeItem("diff-intro-seen");
```

- If Prisma client behaves inconsistently, regenerate:

```bash
corepack pnpm --filter @apps/api prisma:generate
```

- If Stripe checkout status looks stale, use the reconcile flow (`POST /api/payments/orders/:orderId/reconcile`).

## API Index

See `docs/api.md` for endpoint coverage.
