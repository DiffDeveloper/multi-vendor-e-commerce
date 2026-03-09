"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { EmptyState } from "@/components/data/empty-state";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { OrderResponse } from "@/lib/store-types";

function paymentBadgeVariant(status: string) {
  if (status === "PAID") {
    return "success";
  }
  if (status === "FAILED") {
    return "danger";
  }
  return "warning";
}

function OrdersPageContent() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadOrders() {
      try {
        setLoading(true);
        const response = await apiGet<OrderResponse[]>("/api/orders/me", { auth: true });
        if (mounted) {
          setOrders(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load orders");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadOrders();

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading orders...</p>;
  }

  if (error) {
    return (
      <EmptyState
        title="Order history unavailable"
        description={`${error}. Login first on account page.`}
        action={
          <Button asChild>
            <Link href="/account">Go To Account</Link>
          </Button>
        }
      />
    );
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="Complete your first checkout to populate order history."
        action={
          <Button asChild>
            <Link href="/catalog">Browse Catalog</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="editorial-kicker">Purchase History</p>
        <h1 className="font-display text-5xl leading-[0.92] tracking-tight md:text-6xl">Order History</h1>
      </div>

      <GsapStaggerGrid className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id} className="glass-panel rounded-[1.6rem]" data-stagger-item>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <CardTitle className="font-display text-3xl">Order {order.id.slice(0, 8)}</CardTitle>
                <Badge variant={paymentBadgeVariant(order.paymentStatus)}>{order.paymentStatus}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Placed: {formatDateTime(order.placedAt)}</p>
              <p>Total: {formatCurrency(order.totalCents, order.currency)}</p>
              {order.paymentStatus === "FAILED" ? (
                <Alert variant="danger" className="py-2">
                  <AlertTitle className="text-xs">Payment Failed</AlertTitle>
                  <AlertDescription className="text-xs">
                    Payment failed, reservation released.
                  </AlertDescription>
                </Alert>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link href={`/orders/${order.id}`}>View Timeline</Link>
                </Button>
                {order.paymentStatus === "FAILED" ? (
                  <Button asChild size="sm">
                    <Link href="/checkout">Retry Checkout</Link>
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </GsapStaggerGrid>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <ProtectedRoute unauthenticatedRedirectTo="/account">
      <OrdersPageContent />
    </ProtectedRoute>
  );
}
