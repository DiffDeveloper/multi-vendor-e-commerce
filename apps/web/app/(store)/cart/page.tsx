"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { EmptyState } from "@/components/data/empty-state";
import { GsapFadeUp } from "@/components/motion/gsap-fade-up";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiDelete, apiGet, apiPut } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import { CartResponse } from "@/lib/store-types";

function CartPageContent() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyVariantId, setBusyVariantId] = useState("");

  async function loadCart() {
    try {
      setLoading(true);
      const response = await apiGet<CartResponse>("/api/carts/me", { auth: true });
      setCart(response);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cart");
    } finally {
      setLoading(false);
      setBusyVariantId("");
    }
  }

  useEffect(() => {
    void loadCart();
  }, []);

  async function changeQty(variantId: string, qty: number) {
    if (qty < 1) {
      await removeItem(variantId);
      return;
    }

    try {
      setBusyVariantId(variantId);
      const response = await apiPut<CartResponse, { qty: number }>(
        `/api/carts/items/${variantId}`,
        { qty },
        { auth: true },
      );
      setCart(response);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update quantity");
    } finally {
      setBusyVariantId("");
    }
  }

  async function removeItem(variantId: string) {
    try {
      setBusyVariantId(variantId);
      const response = await apiDelete<CartResponse>(`/api/carts/items/${variantId}`, {
        auth: true,
      });
      setCart(response);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove item");
    } finally {
      setBusyVariantId("");
    }
  }

  const itemCount = useMemo(
    () => cart?.items.reduce((acc, item) => acc + item.qty, 0) ?? 0,
    [cart?.items],
  );

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading cart...</p>;
  }

  if (error && (!cart || cart.items.length === 0)) {
    return (
      <EmptyState
        title="Cart unavailable"
        description={`${error}. Login at account page first if needed.`}
        action={
          <Button asChild>
            <Link href="/account">Go To Account</Link>
          </Button>
        }
      />
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        description="Browse catalog and add at least one product before checkout."
        action={
          <Button asChild>
            <Link href="/catalog">Browse Catalog</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="editorial-kicker">Bag Summary</p>
        <h1 className="font-display text-5xl leading-[0.92] tracking-tight md:text-6xl">Your Cart</h1>
        <p className="text-sm text-muted-foreground">{itemCount} item(s) prepared for checkout.</p>
      </div>

      {error ? (
        <Alert variant="danger">
          <AlertTitle>Cart Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <GsapFadeUp>
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <GsapStaggerGrid className="glass-panel overflow-hidden rounded-[1.7rem] border border-foreground/14" selector="[data-stagger-item]">
            {cart.items.map((item, index) => (
              <div
                key={item.variantId}
                className="grid gap-3 border-b border-border/55 p-5 last:border-b-0 md:grid-cols-[auto_1fr_auto] md:items-center"
                data-stagger-item
              >
                <div className="text-xs uppercase tracking-[0.12em] text-muted-foreground">
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div>
                  <p className="font-display text-2xl tracking-tight">{item.productTitle}</p>
                  <p className="text-xs uppercase tracking-[0.1em] text-muted-foreground">SKU {item.sku}</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Unit price: {formatCurrency(item.unitPriceCents, cart.currency)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Badge variant="outline">{formatCurrency(item.lineTotalCents, cart.currency)}</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void changeQty(item.variantId, item.qty - 1)}
                    disabled={busyVariantId === item.variantId}
                  >
                    -
                  </Button>
                  <span className="min-w-8 text-center text-sm font-medium">{item.qty}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void changeQty(item.variantId, item.qty + 1)}
                    disabled={busyVariantId === item.variantId}
                  >
                    +
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void removeItem(item.variantId)}
                    disabled={busyVariantId === item.variantId}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </GsapStaggerGrid>

          <aside className="glass-panel sticky top-24 h-fit space-y-4 rounded-[1.7rem] p-5">
            <p className="editorial-kicker">Checkout Totals</p>
            <h2 className="font-display text-4xl leading-[0.92]">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotalCents, cart.currency)}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
              <div className="editorial-rule" />
              <div className="flex items-center justify-between font-semibold">
                <span>Total</span>
                <span>{formatCurrency(cart.subtotalCents, cart.currency)}</span>
              </div>
            </div>
            <Button asChild className="w-full">
              <Link href="/checkout">Proceed To Checkout</Link>
            </Button>
          </aside>
        </div>
      </GsapFadeUp>
    </div>
  );
}

export default function CartPage() {
  return (
    <ProtectedRoute unauthenticatedRedirectTo="/account">
      <CartPageContent />
    </ProtectedRoute>
  );
}
