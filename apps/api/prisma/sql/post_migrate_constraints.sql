-- Run this script after the first Prisma migration is applied.
-- Example:
-- corepack pnpm --filter @apps/api exec prisma db execute --schema prisma/schema.prisma --file prisma/sql/post_migrate_constraints.sql

CREATE UNIQUE INDEX IF NOT EXISTS carts_one_active_per_user_idx
  ON carts (user_id)
  WHERE status = 'ACTIVE';

ALTER TABLE inventory
  ADD CONSTRAINT inventory_stock_non_negative_chk
    CHECK (stock_on_hand >= 0 AND stock_reserved >= 0),
  ADD CONSTRAINT inventory_reserved_not_over_hand_chk
    CHECK (stock_reserved <= stock_on_hand);

ALTER TABLE cart_items
  ADD CONSTRAINT cart_items_qty_positive_chk
    CHECK (qty > 0);

ALTER TABLE order_items
  ADD CONSTRAINT order_items_qty_positive_chk
    CHECK (qty > 0);

ALTER TABLE inventory_reservations
  ADD CONSTRAINT inventory_reservations_qty_positive_chk
    CHECK (qty > 0);

ALTER TABLE reviews
  ADD CONSTRAINT reviews_rating_range_chk
    CHECK (rating >= 1 AND rating <= 5);

ALTER TABLE product_variants
  ADD CONSTRAINT product_variants_currency_thb_chk
    CHECK (currency = 'THB');

ALTER TABLE orders
  ADD CONSTRAINT orders_currency_thb_chk
    CHECK (currency = 'THB');

ALTER TABLE payments
  ADD CONSTRAINT payments_currency_thb_chk
    CHECK (currency = 'THB');

CREATE OR REPLACE FUNCTION prevent_paid_order_total_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.payment_status = 'PAID' AND (
    NEW.subtotal_cents <> OLD.subtotal_cents OR
    NEW.shipping_cents <> OLD.shipping_cents OR
    NEW.discount_cents <> OLD.discount_cents OR
    NEW.total_cents <> OLD.total_cents
  ) THEN
    RAISE EXCEPTION 'Order totals are immutable once payment_status is PAID';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_paid_order_total_mutation_trg ON orders;

CREATE TRIGGER prevent_paid_order_total_mutation_trg
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION prevent_paid_order_total_mutation();
