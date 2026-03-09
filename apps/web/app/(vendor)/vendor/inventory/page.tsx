"use client";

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
import { apiGet, apiPut } from "@/lib/api-client";
import { VendorProductResponse } from "@/lib/store-types";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

type InventoryFormMap = Record<string, number>;

export default function VendorInventoryPage() {
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const vendorId = primaryVendor?.id;
  const [products, setProducts] = useState<VendorProductResponse[]>([]);
  const [stockInputs, setStockInputs] = useState<InventoryFormMap>({});
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyVariantId, setBusyVariantId] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!vendorId) {
      if (!vendorLoading) {
        setLoading(false);
      }
      return;
    }

    let mounted = true;

    async function loadInventory() {
      try {
        setLoading(true);
        const response = await apiGet<VendorProductResponse[]>(
          `/api/catalog/vendors/${vendorId}/products`,
          { auth: true }
        );

        if (!mounted) {
          return;
        }

        setProducts(response);
        const nextInputs: InventoryFormMap = {};
        for (const product of response) {
          for (const variant of product.variants) {
            nextInputs[variant.id] = variant.inventory.stockOnHand;
          }
        }
        setStockInputs(nextInputs);
        setError("");
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load inventory");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadInventory();

    return () => {
      mounted = false;
    };
  }, [vendorId, vendorLoading]);

  const rows = useMemo(
    () =>
      products.flatMap((product) =>
        product.variants.map((variant) => ({
          productId: product.id,
          productTitle: product.title,
          variant,
        })),
      ),
    [products],
  );

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return rows;
    }

    return rows.filter((row) => {
      return (
        row.productTitle.toLowerCase().includes(keyword) ||
        row.variant.sku.toLowerCase().includes(keyword)
      );
    });
  }, [rows, search]);

  async function saveStock(variantId: string) {
    const stockOnHand = stockInputs[variantId];
    if (stockOnHand === undefined || Number.isNaN(stockOnHand)) {
      return;
    }

    try {
      setBusyVariantId(variantId);
      await apiPut(`/api/inventory/variants/${variantId}`, { stockOnHand }, { auth: true });
      setStatus(`Saved stock for variant ${variantId.slice(0, 8)}.`);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save stock");
    } finally {
      setBusyVariantId("");
    }
  }

  if (vendorLoading || loading) {
    return <p className="text-sm text-muted-foreground">Loading inventory...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return <EmptyState title="No vendor profile found" description="Unable to resolve your vendor." />;
  }

  if (error && products.length === 0) {
    return <EmptyState title="Inventory unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Inventory</CardTitle>
        <p className="text-sm text-muted-foreground">Monitor stock position and restock quickly.</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product title or SKU"
            className="pl-9"
          />
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {status ? (
          <p className="rounded-md border border-emerald-300/50 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
            {status}
          </p>
        ) : null}

        {filteredRows.length === 0 ? (
          <p className="text-sm text-muted-foreground">No inventory rows match this search.</p>
        ) : (
          <div className="rounded-lg border border-border/60 bg-background/55">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>On Hand</TableHead>
                  <TableHead>Reserved</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Update Stock</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map(({ variant, productTitle }) => (
                  <TableRow key={variant.id} className="hover:bg-muted/35">
                    <TableCell className="font-medium">{productTitle}</TableCell>
                    <TableCell className="font-mono text-xs">{variant.sku}</TableCell>
                    <TableCell>{variant.inventory.stockOnHand}</TableCell>
                    <TableCell>{variant.inventory.stockReserved}</TableCell>
                    <TableCell>
                      <Badge variant={variant.inventory.stockAvailable <= 5 ? "warning" : "success"}>
                        {variant.inventory.stockAvailable}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={0}
                          className="h-9 w-24 rounded-sm"
                          value={stockInputs[variant.id] ?? 0}
                          onChange={(event) =>
                            setStockInputs((previous) => ({
                              ...previous,
                              [variant.id]: Math.max(0, Number(event.target.value) || 0),
                            }))
                          }
                        />
                        <Button
                          size="sm"
                          onClick={() => void saveStock(variant.id)}
                          disabled={busyVariantId === variant.id}
                        >
                          Save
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
