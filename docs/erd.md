# ERD

## Core Domains

- Identity: `users`, `roles`, `user_roles`, `refresh_tokens`
- Vendor: `vendors`, `vendor_members`
- Catalog: `products`, `product_variants`, `product_images`, `inventory`
- Cart: `carts`, `cart_items`
- Orders: `orders`, `order_groups`, `order_items`, `order_status_events`
- Payments: `payments`, `refunds`, `stripe_webhook_events`
- Operations: `inventory_reservations` (linked to `orders`), `reviews`, `notifications`, `audit_logs`

## Key Invariants

- Vendor SKU uniqueness: `product_variants(vendor_id, sku)` unique
- Webhook idempotency: `stripe_webhook_events.stripe_event_id` unique
- Multi-vendor grouping: `order_groups(order_id, vendor_id)` unique
- One review per purchased line: `reviews.order_item_id` unique
- THB-only v1: check constraints on `orders`, `payments`, `product_variants`
- Paid-order totals immutable via trigger on `orders`

## Migration Notes

1. Generate/apply Prisma migration from `apps/api/prisma/schema.prisma`
2. Run post-migration hard constraints script:

```bash
corepack pnpm --filter @apps/api exec prisma db execute --schema prisma/schema.prisma --file prisma/sql/post_migrate_constraints.sql
```
