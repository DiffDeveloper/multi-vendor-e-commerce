"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { EmptyState } from "@/components/data/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet, apiPatch } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { VendorOrderGroupResponse } from "@/lib/store-types";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

const fulfillmentStates = ["UNFULFILLED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default function VendorOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const vendorId = primaryVendor?.id;
  const [orderGroup, setOrderGroup] = useState<VendorOrderGroupResponse | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("UNFULFILLED");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!vendorId || !params.id) {
      if (!vendorLoading) {
        setLoading(false);
      }
      return;
    }

    let mounted = true;

    async function loadOrder() {
      try {
        setLoading(true);
        const response = await apiGet<VendorOrderGroupResponse>(
          `/api/orders/vendors/${vendorId}/groups/${params.id}`,
          {
            auth: true
          }
        );

        if (mounted) {
          setOrderGroup(response);
          setSelectedStatus(response.fulfillmentStatus);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load vendor order");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadOrder();

    return () => {
      mounted = false;
    };
  }, [params.id, vendorId, vendorLoading]);

  async function updateFulfillmentStatus() {
    if (!vendorId || !orderGroup || busy) {
      return;
    }

    try {
      setBusy(true);
      const response = await apiPatch<VendorOrderGroupResponse, { fulfillmentStatus: string }>(
        `/api/orders/vendors/${vendorId}/groups/${orderGroup.id}/fulfillment`,
        {
          fulfillmentStatus: selectedStatus
        },
        { auth: true }
      );

      setOrderGroup(response);
      setStatus(`Fulfillment status updated to ${response.fulfillmentStatus}.`);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update fulfillment status");
    } finally {
      setBusy(false);
    }
  }

  if (vendorLoading || loading) {
    return <p className="text-sm text-muted-foreground">Loading vendor order details...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return <EmptyState title="No vendor profile found" description="Unable to resolve your vendor." />;
  }

  if (error || !orderGroup) {
    return <EmptyState title="Vendor order unavailable" description={error || "Order not found"} />;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-border/70 bg-background/45 p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Payment</p>
          <p className="mt-1 text-lg font-semibold">{orderGroup.paymentStatus}</p>
        </div>
        <div className="rounded-md border border-border/70 bg-background/45 p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Fulfillment</p>
          <p className="mt-1 text-lg font-semibold">{orderGroup.fulfillmentStatus}</p>
        </div>
        <div className="rounded-md border border-border/70 bg-background/45 p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Total</p>
          <p className="mt-1 text-lg font-semibold">
            {formatCurrency(orderGroup.totalCents, orderGroup.currency)}
          </p>
        </div>
      </div>

      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Vendor Order Group · {orderGroup.id}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Payment {orderGroup.paymentStatus}</Badge>
            <Badge variant="outline">Fulfillment {orderGroup.fulfillmentStatus}</Badge>
            <Badge variant="secondary">{formatCurrency(orderGroup.totalCents, orderGroup.currency)}</Badge>
          </div>
          <p className="text-muted-foreground">Placed {formatDateTime(orderGroup.placedAt)}</p>

          {orderGroup.shippingAddress ? (
            <div className="rounded-md border border-border/70 bg-background/45 p-3">
              <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">
                Shipping Address
              </p>
              <p className="mt-1 text-sm">
                {typeof orderGroup.shippingAddress.formattedAddress === "string"
                  ? orderGroup.shippingAddress.formattedAddress
                  : "Address unavailable"}
              </p>
              <p className="text-xs text-muted-foreground">
                Method: {orderGroup.shippingMethod ?? "STANDARD"}
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <select
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              {fulfillmentStates.map((statusValue) => (
                <option key={statusValue} value={statusValue}>
                  {statusValue}
                </option>
              ))}
            </select>
            <Button onClick={() => void updateFulfillmentStatus()} disabled={busy}>
              Save Status
            </Button>
          </div>

          {error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {status ? (
            <p className="rounded-md border border-emerald-300/50 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
              {status}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border/70">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Line Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orderGroup.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productTitle}</TableCell>
                    <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                    <TableCell>{item.qty}</TableCell>
                    <TableCell>{formatCurrency(item.unitPriceCents, orderGroup.currency)}</TableCell>
                    <TableCell>{formatCurrency(item.lineTotalCents, orderGroup.currency)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
