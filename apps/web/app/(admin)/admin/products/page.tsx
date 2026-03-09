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
import { apiGet, apiPatch } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import { AdminProductResponse } from "@/lib/store-types";

const productStatuses = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProductResponse[]>([]);
  const [statusInputs, setStatusInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [busyProductId, setBusyProductId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof productStatuses)[number] | "ALL">("ALL");

  useEffect(() => {
    let mounted = true;

    async function loadProducts() {
      try {
        setLoading(true);
        const response = await apiGet<AdminProductResponse[]>("/api/admin/products", {
          auth: true,
        });

        if (!mounted) {
          return;
        }

        setProducts(response);
        setStatusInputs(
          Object.fromEntries(response.map((product) => [product.id, product.status]))
        );
        setError("");
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load products");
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
  }, []);

  async function saveProductStatus(productId: string) {
    const status = statusInputs[productId];
    if (!status || busyProductId) {
      return;
    }

    try {
      setBusyProductId(productId);
      const response = await apiPatch<{ id: string; status: string }, { status: string }>(
        `/api/admin/products/${productId}/status`,
        { status },
        { auth: true }
      );

      setProducts((previous) =>
        previous.map((product) =>
          product.id === productId ? { ...product, status: response.status } : product
        )
      );
      setStatusMessage(`Updated product ${productId.slice(0, 8)} to ${response.status}.`);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update product status");
    } finally {
      setBusyProductId("");
    }
  }

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
      const statusMatch = statusFilter === "ALL" || product.status === statusFilter;
      if (!statusMatch) {
        return false;
      }

      if (!keyword) {
        return true;
      }

      return (
        product.title.toLowerCase().includes(keyword) ||
        product.vendor.name.toLowerCase().includes(keyword) ||
        product.vendor.slug.toLowerCase().includes(keyword) ||
        product.id.toLowerCase().includes(keyword)
      );
    });
  }, [products, search, statusFilter]);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading products...</p>;
  }

  if (error && products.length === 0) {
    return <EmptyState title="Products unavailable" description={error} />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Product Moderation</CardTitle>
        <p className="text-sm text-muted-foreground">Control product visibility and publication quality.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search product, vendor, id"
              className="pl-9"
            />
          </div>
          <select
            className="h-10 rounded-sm border border-input/75 bg-background/75 px-3 text-sm"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as (typeof productStatuses)[number] | "ALL")
            }
          >
            <option value="ALL">ALL</option>
            {productStatuses.map((statusOption) => (
              <option key={statusOption} value={statusOption}>
                {statusOption}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {statusMessage ? (
          <p className="rounded-md border border-emerald-300/50 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
            {statusMessage}
          </p>
        ) : null}

        {filteredProducts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No products found.</p>
        ) : (
          <div className="rounded-lg border border-border/60 bg-background/55">
            <Table>
              <TableHeader className="bg-muted/25">
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Variants</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id} className="hover:bg-muted/35">
                    <TableCell>
                      <p className="font-medium">{product.title}</p>
                      <p className="text-xs text-muted-foreground">ID {product.id.slice(0, 8)}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{product.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <p>{product.vendor.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {product.vendor.slug} · {product.vendor.status}
                      </p>
                    </TableCell>
                    <TableCell>{product.variantCount}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(product.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <select
                          className="h-9 rounded-sm border border-input/75 bg-background/75 px-3 text-sm"
                          value={statusInputs[product.id] ?? product.status}
                          onChange={(event) =>
                            setStatusInputs((previous) => ({
                              ...previous,
                              [product.id]: event.target.value,
                            }))
                          }
                        >
                          {productStatuses.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                              {statusOption}
                            </option>
                          ))}
                        </select>
                        <Button
                          size="sm"
                          onClick={() => void saveProductStatus(product.id)}
                          disabled={busyProductId === product.id}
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
