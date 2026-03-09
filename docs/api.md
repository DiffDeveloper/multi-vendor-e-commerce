# API

## Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `PATCH /api/auth/me`
- `GET /api/auth/me/addresses`
- `POST /api/auth/me/addresses`
- `PATCH /api/auth/me/addresses/:addressId`
- `POST /api/auth/me/addresses/:addressId/default`
- `DELETE /api/auth/me/addresses/:addressId`

## Catalog (protected)

- `GET /api/catalog/products` (public)
- `GET /api/catalog/products/:productId` (public)
- `GET /api/catalog/vendors/:vendorId/products`
- `GET /api/catalog/vendors/:vendorId/products/:productId`
- `POST /api/catalog/products`
- `PATCH /api/catalog/products/:productId`
- `POST /api/catalog/products/:productId/images`
- `PATCH /api/catalog/products/:productId/images/reorder`
- `DELETE /api/catalog/products/:productId/images/:imageId`
- `POST /api/catalog/products/:productId/variants`
- `PATCH /api/catalog/variants/:variantId`

## Inventory (protected)

- `PUT /api/inventory/variants/:variantId`

## Carts (protected)

- `GET /api/carts/me`
- `PUT /api/carts/items/:variantId`
- `DELETE /api/carts/items/:variantId`

## Orders (protected)

- `POST /api/orders/checkout`
  - body: `{ "shippingAddressId"?: "uuid" }` (uses default address when omitted)
- `GET /api/orders/me`
- `GET /api/orders/me/:orderId`
- `GET /api/orders/vendors/:vendorId`
- `GET /api/orders/vendors/:vendorId/groups/:orderGroupId`
- `PATCH /api/orders/vendors/:vendorId/groups/:orderGroupId/fulfillment`
- `POST /api/orders/jobs/release-expired-reservations`

## Payments

- `POST /api/payments/orders/:orderId/intent` (protected)
- `POST /api/payments/orders/:orderId/reconcile` (protected)
- `POST /api/payments/stripe/webhook` (Stripe webhook)
- `POST /api/payments/jobs/retry-failed-webhooks` (admin)

## Vendors (protected)

- `GET /api/vendors/me`
- `GET /api/vendors/application/me`
- `POST /api/vendors/apply`
- `POST /api/vendors/reapply`
- `GET /api/vendors/:vendorId/dashboard`

## Admin (admin only)

- `GET /api/admin/dashboard`
- `GET /api/admin/vendors`
- `PATCH /api/admin/vendors/:vendorId/status`
- `PATCH /api/admin/vendors/:vendorId/review`
- `GET /api/admin/products`
- `PATCH /api/admin/products/:productId/status`
- `GET /api/admin/webhooks`
- `GET /api/admin/audit-logs`
