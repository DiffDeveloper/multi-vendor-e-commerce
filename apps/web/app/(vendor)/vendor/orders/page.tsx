"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { apiGet } from "@/lib/api-client";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { VendorOrderGroupResponse } from "@/lib/store-types";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

const statusFilters = ["ALL", "UNFULFILLED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default function VendorOrdersPage() {
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const vendorId = primaryVendor?.id;
  const [orders, setOrders] = useState<VendorOrderGroupResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]>("ALL");

  useEffect(() => {
    if (!vendorId) {
      if (!vendorLoading) {
        setLoading(false);
      }
      return;
    }

    let mounted = true;

    async function loadOrders() {
      try {
        setLoading(true);
        const response = await apiGet<VendorOrderGroupResponse[]>(`/api/orders/vendors/${vendorId}`, {
          auth: true
        });
        if (mounted) {
          setOrders(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load vendor orders");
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
  }, [vendorId, vendorLoading]);

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return orders.filter((orderGroup) => {
      const statusMatch =
        statusFilter === "ALL" || orderGroup.fulfillmentStatus === statusFilter;
      if (!statusMatch) {
        return false;
      }

      if (!keyword) {
        return true;
      }

      return (
        orderGroup.id.toLowerCase().includes(keyword) ||
        orderGroup.orderId.toLowerCase().includes(keyword) ||
        orderGroup.paymentStatus.toLowerCase().includes(keyword)
      );
    });
  }, [orders, search, statusFilter]);

  if (vendorLoading || loading) {
    return <p className="text-sm text-muted-foreground">Loading orders...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return <EmptyState title="No vendor profile found" description="Unable to resolve your vendor." />;
  }

  if (error) {
    return <EmptyState title="Orders unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Vendor Orders</CardTitle>
        <p className="text-sm text-muted-foreground">Track paid orders and fulfillment progress.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search group id, order id, payment status"
              className="pl-9"
            />
          </div>
          <select
            className="h-10 rounded-sm border border-input/75 bg-background/75 px-3 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as (typeof statusFilters)[number])
            }
          >
            {statusFilters.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders assigned to this vendor yet.</p>
        ) : (
          <div className="rounded-lg border border-border/60 bg-background/55">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Placed</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Fulfillment</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((orderGroup) => (
                  <TableRow key={orderGroup.id} className="hover:bg-muted/35">
                    <TableCell className="font-mono text-xs">{orderGroup.id.slice(0, 12)}</TableCell>
                    <TableCell className="font-mono text-xs">{orderGroup.orderId.slice(0, 12)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(orderGroup.placedAt)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={orderGroup.paymentStatus === "PAID" ? "success" : "warning"}>
                        {orderGroup.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{orderGroup.fulfillmentStatus}</Badge>
                    </TableCell>
                    <TableCell>{formatCurrency(orderGroup.totalCents, orderGroup.currency)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/vendor/orders/${orderGroup.id}`}>Manage</Link>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
