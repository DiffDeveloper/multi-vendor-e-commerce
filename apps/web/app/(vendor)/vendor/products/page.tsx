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
import { formatCurrency } from "@/lib/format";
import { VendorProductResponse } from "@/lib/store-types";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

export default function VendorProductsPage() {
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const vendorId = primaryVendor?.id;
  const [products, setProducts] = useState<VendorProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!vendorId) {
      if (!vendorLoading) {
        setLoading(false);
      }
      return;
    }

    let mounted = true;

    async function loadProducts() {
      try {
        setLoading(true);
        const response = await apiGet<VendorProductResponse[]>(
          `/api/catalog/vendors/${vendorId}/products`,
          { auth: true }
        );

        if (mounted) {
          setProducts(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load vendor products");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      mounted = false;
    };
  }, [vendorId, vendorLoading]);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return products;
    }

    return products.filter((product) => {
      return (
        product.title.toLowerCase().includes(keyword) ||
        (product.description?.toLowerCase().includes(keyword) ?? false) ||
        product.variants.some((variant) => variant.sku.toLowerCase().includes(keyword))
      );
    });
  }, [products, search]);

  if (vendorLoading || loading) {
    return <p className="text-sm text-muted-foreground">Loading products...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return <EmptyState title="No vendor profile found" description="Unable to resolve your vendor." />;
  }

  if (error) {
    return <EmptyState title="Products unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Products</CardTitle>
        <Button asChild>
          <Link href="/vendor/products/new">New Product</Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">Manage catalog publishing and inventory-ready variants.</p>
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, description, SKU"
            className="pl-9"
          />
        </div>

        {filteredProducts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No products yet. Create your first product.</p>
        ) : (
          <div className="rounded-lg border border-border/60 bg-background/55">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Variants</TableHead>
                  <TableHead>Starting Price</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => {
                  const firstVariant = product.variants[0];
                  const totalAvailable = product.variants.reduce(
                    (sum, variant) => sum + variant.inventory.stockAvailable,
                    0,
                  );

                  return (
                    <TableRow key={product.id} className="hover:bg-muted/35">
                      <TableCell>
                        <p className="font-medium">{product.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.description ?? "No description"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{product.status}</Badge>
                      </TableCell>
                      <TableCell>{product.variants.length}</TableCell>
                      <TableCell>
                        {firstVariant ? formatCurrency(firstVariant.priceCents) : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={totalAvailable <= 5 ? "warning" : "success"}>
                          {totalAvailable}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/vendor/products/${product.id}/edit`}>Edit</Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
