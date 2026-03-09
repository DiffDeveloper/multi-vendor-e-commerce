"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { EmptyState } from "@/components/data/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiPost } from "@/lib/api-client";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

type CreateProductResponse = {
  id: string;
  vendorId: string;
};

export default function VendorNewProductPage() {
  const router = useRouter();
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const [title, setTitle] = useState("Demo Product");
  const [description, setDescription] = useState("Created from vendor console.");
  const [sku, setSku] = useState("DEMO-SKU-001");
  const [priceCents, setPriceCents] = useState(199000);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!primaryVendor?.id || saving) {
      return;
    }

    try {
      setSaving(true);
      const product = await apiPost<CreateProductResponse, { vendorId: string; title: string; description: string }>(
        "/api/catalog/products",
        {
          vendorId: primaryVendor.id,
          title,
          description
        },
        { auth: true }
      );

      await apiPost(
        `/api/catalog/products/${product.id}/variants`,
        {
          sku,
          priceCents
        },
        { auth: true }
      );

      setStatus(`Created product ${product.id}. Redirecting to products...`);
      setError("");
      router.replace("/vendor/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create product");
    } finally {
      setSaving(false);
    }
  }

  if (vendorLoading) {
    return <p className="text-sm text-muted-foreground">Loading vendor profile...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return <EmptyState title="No vendor profile found" description="Unable to resolve your vendor." />;
  }

  return (
    <Card className="ops-surface">
      <CardHeader>
        <CardTitle>Create Product</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sku">SKU</Label>
            <Input id="sku" value={sku} onChange={(event) => setSku(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="priceCents">Price (cents)</Label>
            <Input
              id="priceCents"
              type="number"
              min={0}
              value={priceCents}
              onChange={(event) => setPriceCents(Math.max(0, Number(event.target.value) || 0))}
            />
          </div>

          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Create Product"}
          </Button>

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
        </form>
      </CardContent>
    </Card>
  );
}
