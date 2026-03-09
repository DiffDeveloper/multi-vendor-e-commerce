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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { OrderResponse } from "@/lib/store-types";

type TimelineStep = {
  label: string;
  completed: boolean;
  failed?: boolean;
};

type GroupTimeline = {
  groupId: string;
  fulfillmentStatus: string;
  steps: TimelineStep[];
};

function completionForFulfillment(status: string, target: string) {
  const order = ["UNFULFILLED", "PACKED", "SHIPPED", "DELIVERED"];
  return order.indexOf(status) >= order.indexOf(target);
}

function OrderDetailPageContent({ params }: { params: { id: string } }) {
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        setLoading(true);
        const response = await apiGet<OrderResponse>(`/api/orders/me/${params.id}`, { auth: true });
        if (mounted) {
          setOrder(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load order");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      mounted = false;
    };
  }, [params.id]);

  const groupTimelines = useMemo<GroupTimeline[]>(() => {
    if (!order) {
      return [];
    }

    return order.groups.map((group) => ({
      groupId: group.id,
      fulfillmentStatus: group.fulfillmentStatus,
      steps: [
        { label: "Order Placed", completed: true },
        {
          label: "Payment Confirmed",
          completed: order.paymentStatus === "PAID",
          failed: order.paymentStatus === "FAILED",
        },
        {
          label: "Packed",
          completed: completionForFulfillment(group.fulfillmentStatus, "PACKED"),
        },
        {
          label: "Shipped",
          completed: completionForFulfillment(group.fulfillmentStatus, "SHIPPED"),
        },
        {
          label: "Delivered",
          completed: completionForFulfillment(group.fulfillmentStatus, "DELIVERED"),
        },
      ],
    }));
  }, [order]);

  const paymentBanner = useMemo(() => {
    if (!order) {
      return null;
    }

    if (order.paymentStatus === "PAID") {
      return {
        variant: "success" as const,
        message: "Payment confirmed. Inventory reservation was consumed successfully."
      };
    }

    if (order.paymentStatus === "FAILED") {
      return {
        variant: "danger" as const,
        message: "Payment failed. Inventory reservation has been released, and stock is available again."
      };
    }

    return {
      variant: "warning" as const,
      message: "Waiting for payment confirmation. Reservation is still active until expiry."
    };
  }, [order]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading order details...</p>;
  }

  if (error || !order) {
    return (
      <EmptyState
        title="Order not available"
        description={error || "Order not found"}
        action={
          <Button asChild>
            <Link href="/orders">Back To Orders</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <GsapFadeUp>
        <Card className="glass-panel">
          <CardHeader>
            <p className="editorial-kicker">Order Record</p>
            <CardTitle className="font-display text-4xl leading-[0.95]">Order Timeline · {order.id}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Alert variant={paymentBanner?.variant ?? "default"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AlertTitle>Payment Status</AlertTitle>
                <Badge variant={paymentBanner?.variant ?? "secondary"}>{order.paymentStatus}</Badge>
              </div>
              <AlertDescription className="mt-2">{paymentBanner?.message}</AlertDescription>
              {order.paymentStatus === "FAILED" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href="/cart">Back To Cart</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href="/checkout">Retry Checkout</Link>
                  </Button>
                </div>
              ) : null}
            </Alert>

            <p className="text-sm text-muted-foreground">Placed {formatDateTime(order.placedAt)}</p>
            <p className="text-sm text-muted-foreground">
              Total {formatCurrency(order.totalCents, order.currency)}
            </p>

            <div className="space-y-3">
              <p className="text-sm font-medium">Fulfillment Timeline</p>
              <GsapStaggerGrid className="space-y-3">
                {groupTimelines.map((timeline) => (
                  <div
                    key={timeline.groupId}
                    className="rounded-lg border border-border/65 bg-background/55 p-3"
                    data-stagger-item
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
                        Group {timeline.groupId.slice(0, 8)}
                      </p>
                      <Badge variant="outline">{timeline.fulfillmentStatus}</Badge>
                    </div>
                    <div className="space-y-2">
                      {timeline.steps.map((step) => (
                        <div
                          key={`${timeline.groupId}-${step.label}`}
                          className="flex items-center justify-between rounded-sm border border-border/55 bg-card/65 px-3 py-2"
                        >
                          <p className="text-sm font-medium">{step.label}</p>
                          <Badge
                            variant={step.failed ? "danger" : step.completed ? "success" : "secondary"}
                          >
                            {step.failed ? "Failed" : step.completed ? "Completed" : "Waiting"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </GsapStaggerGrid>
            </div>

            <div className="space-y-2 rounded-lg border border-border/70 bg-background/45 p-3">
              <p className="text-sm font-medium">Delivery Addresses</p>
              {order.groups.map((group) => {
                const snapshot = group.shippingAddress;
                const formattedAddress =
                  snapshot && typeof snapshot.formattedAddress === "string"
                    ? snapshot.formattedAddress
                    : "No address snapshot";
                return (
                  <div key={group.id} className="rounded-md border border-border/60 p-2">
                    <p className="text-xs text-muted-foreground">
                      Group {group.id.slice(0, 8)} · {group.shippingMethod ?? "STANDARD"}
                    </p>
                    <p className="text-sm text-foreground">{formattedAddress}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </GsapFadeUp>

      <GsapFadeUp delay={0.08}>
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle className="font-display text-4xl leading-[0.95]">Items</CardTitle>
          </CardHeader>
          <CardContent>
            <GsapStaggerGrid className="space-y-3">
              {order.groups.flatMap((group) => group.items).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-border/70 p-3"
                  data-stagger-item
                >
                  <div>
                    <p className="text-sm font-medium">{item.productTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.sku} · Qty {item.qty}
                    </p>
                  </div>
                  <p className="text-sm font-medium">{formatCurrency(item.lineTotalCents, order.currency)}</p>
                </div>
              ))}
            </GsapStaggerGrid>
          </CardContent>
        </Card>
      </GsapFadeUp>
    </div>
  );
}

export default function OrderDetailPage({ params }: { params: { id: string } }) {
  return (
    <ProtectedRoute unauthenticatedRedirectTo="/account">
      <OrderDetailPageContent params={params} />
    </ProtectedRoute>
  );
}
