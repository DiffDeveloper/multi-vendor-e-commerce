"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
import { apiGet } from "@/lib/api-client";
import { AdminProductResponse, AdminVendorResponse } from "@/lib/store-types";

export default function AdminModerationPage() {
  const [vendors, setVendors] = useState<AdminVendorResponse[]>([]);
  const [products, setProducts] = useState<AdminProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadModerationData() {
      try {
        setLoading(true);
        const [vendorResponse, productResponse] = await Promise.all([
          apiGet<AdminVendorResponse[]>("/api/admin/vendors", { auth: true }),
          apiGet<AdminProductResponse[]>("/api/admin/products", { auth: true }),
        ]);

        if (mounted) {
          setVendors(vendorResponse);
          setProducts(productResponse);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load moderation queue");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadModerationData();

    return () => {
      mounted = false;
    };
  }, []);

  const pendingVendors = useMemo(
    () => vendors.filter((vendor) => vendor.status === "PENDING_REVIEW"),
    [vendors]
  );
  const draftProducts = useMemo(
    () => products.filter((product) => product.status === "DRAFT"),
    [products]
  );

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading moderation queue...</p>;
  }

  if (error) {
    return <EmptyState title="Moderation queue unavailable" description={error} />;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-border/70 bg-background/45 p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Pending vendors</p>
          <p className="mt-1 text-2xl font-semibold leading-none">{pendingVendors.length}</p>
        </div>
        <div className="rounded-md border border-border/70 bg-background/45 p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Draft products</p>
          <p className="mt-1 text-2xl font-semibold leading-none">{draftProducts.length}</p>
        </div>
        <div className="rounded-md border border-border/70 bg-background/45 p-3">
          <p className="text-xs uppercase tracking-[0.08em] text-muted-foreground">Total queue</p>
          <p className="mt-1 text-2xl font-semibold leading-none">
            {pendingVendors.length + draftProducts.length}
          </p>
        </div>
      </div>

      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Vendor Review Queue</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {pendingVendors.length} vendors pending review.
          </p>
          {pendingVendors.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending vendors.</p>
          ) : (
            <div className="rounded-lg border border-border/70">
              <Table>
                <TableHeader className="bg-muted/25">
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Products</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingVendors.slice(0, 10).map((vendor) => (
                    <TableRow key={vendor.id}>
                      <TableCell>
                        <p className="font-medium">{vendor.name}</p>
                        <p className="text-xs text-muted-foreground">{vendor.slug}</p>
                      </TableCell>
                      <TableCell>{vendor.owner.email}</TableCell>
                      <TableCell>{vendor.productCount}</TableCell>
                      <TableCell>
                        <Badge variant="warning">{vendor.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <Button asChild variant="outline" size="sm">
            <Link href="/admin/vendors">Open Vendor Management</Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Product Review Queue</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {draftProducts.length} products currently in draft.
          </p>
          {draftProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No draft products.</p>
          ) : (
            <div className="rounded-lg border border-border/70">
              <Table>
                <TableHeader className="bg-muted/25">
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Variants</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {draftProducts.slice(0, 10).map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{product.title}</TableCell>
                      <TableCell>{product.vendor.name}</TableCell>
                      <TableCell>{product.variantCount}</TableCell>
                      <TableCell>
                        <Badge variant="warning">{product.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <Button asChild variant="outline" size="sm">
            <Link href="/admin/products">Open Product Moderation</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
