"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { EmptyState } from "@/components/data/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { VendorProductResponse } from "@/lib/store-types";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

const productStatuses = ["DRAFT", "ACTIVE", "ARCHIVED"] as const;
const variantStatuses = ["ACTIVE", "DISABLED"] as const;

type UpdateProductResponse = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  updatedAt: string;
};

type UpdateVariantResponse = {
  id: string;
  sku: string;
  priceCents: string;
  currency: string;
  status: string;
  attributes: Record<string, unknown> | null;
};

type VariantDraft = {
  sku: string;
  priceCents: number;
  status: string;
};

type ProductImageResponse = {
  id: string;
  url: string;
  sortOrder: number;
  createdAt: string;
};

export default function VendorEditProductPage() {
  const params = useParams<{ id: string }>();
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const vendorId = primaryVendor?.id;

  const [product, setProduct] = useState<VendorProductResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingVariantId, setSavingVariantId] = useState("");
  const [creatingVariant, setCreatingVariant] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [productStatus, setProductStatus] = useState<string>("DRAFT");
  const [variantDrafts, setVariantDrafts] = useState<Record<string, VariantDraft>>({});
  const [newVariantSku, setNewVariantSku] = useState("");
  const [newVariantPriceCents, setNewVariantPriceCents] = useState(0);
  const [newVariantStatus, setNewVariantStatus] = useState<string>("ACTIVE");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [addingImage, setAddingImage] = useState(false);
  const [removingImageId, setRemovingImageId] = useState("");
  const [reorderingImages, setReorderingImages] = useState(false);

  const canCreateVariant = newVariantSku.trim().length > 0;
  const canAddImage = newImageUrl.trim().length > 0;

  const loadProduct = useCallback(
    async (showLoading = true) => {
      if (!vendorId || !params.id) {
        if (!vendorLoading) {
          setLoading(false);
        }
        return;
      }

      try {
        if (showLoading) {
          setLoading(true);
        }

        const response = await apiGet<VendorProductResponse>(
          `/api/catalog/vendors/${vendorId}/products/${params.id}`,
          { auth: true }
        );

        setProduct(response);
        setTitle(response.title);
        setDescription(response.description ?? "");
        setProductStatus(response.status);
        setVariantDrafts(
          Object.fromEntries(
            response.variants.map((variant) => [
              variant.id,
              {
                sku: variant.sku,
                priceCents: Number(variant.priceCents),
                status: variant.status,
              },
            ])
          )
        );
        setError("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load product");
      } finally {
        if (showLoading) {
          setLoading(false);
        }
      }
    },
    [params.id, vendorId, vendorLoading]
  );

  useEffect(() => {
    if (!vendorId || !params.id) {
      if (!vendorLoading) {
        setLoading(false);
      }
      return;
    }

    void loadProduct(true);
  }, [loadProduct, params.id, vendorId, vendorLoading]);

  async function saveProduct() {
    if (!product || savingProduct) {
      return;
    }

    try {
      setSavingProduct(true);
      const response = await apiPatch<
        UpdateProductResponse,
        { title: string; description: string; status: string }
      >(
        `/api/catalog/products/${product.id}`,
        {
          title,
          description,
          status: productStatus,
        },
        { auth: true }
      );

      setProduct((previous) => {
        if (!previous) {
          return previous;
        }

        return {
          ...previous,
          title: response.title,
          description: response.description,
          status: response.status,
          updatedAt: response.updatedAt,
        };
      });

      setStatusMessage("Product details updated.");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update product");
    } finally {
      setSavingProduct(false);
    }
  }

  async function persistVariantUpdate(
    variantId: string,
    nextDraft: VariantDraft,
    successMessage: string
  ) {
    if (!product || savingVariantId) {
      return;
    }

    const normalizedSku = nextDraft.sku.trim();
    if (!normalizedSku) {
      setError("Variant SKU is required.");
      return;
    }

    try {
      setSavingVariantId(variantId);
      const response = await apiPatch<
        UpdateVariantResponse,
        { sku: string; priceCents: number; status: string }
      >(
        `/api/catalog/variants/${variantId}`,
        {
          sku: normalizedSku,
          priceCents: nextDraft.priceCents,
          status: nextDraft.status,
        },
        { auth: true }
      );

      setVariantDrafts((previous) => ({
        ...previous,
        [variantId]: {
          ...nextDraft,
          sku: normalizedSku,
        },
      }));

      setProduct((previous) => {
        if (!previous) {
          return previous;
        }

        return {
          ...previous,
          variants: previous.variants.map((variant) =>
            variant.id === variantId
              ? {
                  ...variant,
                  ...response,
                }
              : variant
          ),
        };
      });

      setStatusMessage(successMessage);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update variant");
    } finally {
      setSavingVariantId("");
    }
  }

  async function saveVariant(variantId: string) {
    const draft = variantDrafts[variantId];
    if (!draft) {
      return;
    }

    await persistVariantUpdate(
      variantId,
      draft,
      `Variant ${variantId.slice(0, 8)} updated.`
    );
  }

  async function disableVariant(variantId: string) {
    const draft = variantDrafts[variantId];
    if (!draft || draft.status === "DISABLED") {
      return;
    }

    const nextDraft: VariantDraft = {
      ...draft,
      status: "DISABLED",
    };

    setVariantDrafts((previous) => ({
      ...previous,
      [variantId]: nextDraft,
    }));

    await persistVariantUpdate(
      variantId,
      nextDraft,
      `Variant ${variantId.slice(0, 8)} disabled.`
    );
  }

  async function createVariant() {
    if (!product || creatingVariant) {
      return;
    }

    const normalizedSku = newVariantSku.trim();
    if (!normalizedSku) {
      setError("New variant SKU is required.");
      return;
    }

    try {
      setCreatingVariant(true);
      await apiPost<unknown, { sku: string; priceCents: number; status: string }>(
        `/api/catalog/products/${product.id}/variants`,
        {
          sku: normalizedSku,
          priceCents: newVariantPriceCents,
          status: newVariantStatus,
        },
        { auth: true }
      );

      await loadProduct(false);
      setNewVariantSku("");
      setNewVariantPriceCents(0);
      setNewVariantStatus("ACTIVE");
      setStatusMessage("New variant created.");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create variant");
    } finally {
      setCreatingVariant(false);
    }
  }

  async function addImage() {
    if (!product || addingImage) {
      return;
    }

    const normalizedUrl = newImageUrl.trim();
    if (!normalizedUrl) {
      setError("Image URL is required.");
      return;
    }

    try {
      setAddingImage(true);
      const image = await apiPost<ProductImageResponse, { url: string }>(
        `/api/catalog/products/${product.id}/images`,
        {
          url: normalizedUrl,
        },
        { auth: true }
      );

      setProduct((previous) => {
        if (!previous) {
          return previous;
        }

        return {
          ...previous,
          images: [...previous.images, image].sort((left, right) => left.sortOrder - right.sortOrder),
        };
      });

      setNewImageUrl("");
      setStatusMessage("Product image added.");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add product image");
    } finally {
      setAddingImage(false);
    }
  }

  async function removeImage(imageId: string) {
    if (!product || removingImageId || reorderingImages) {
      return;
    }

    try {
      setRemovingImageId(imageId);
      await apiDelete<{ id: string; deleted: boolean }>(
        `/api/catalog/products/${product.id}/images/${imageId}`,
        { auth: true }
      );

      setProduct((previous) => {
        if (!previous) {
          return previous;
        }

        const ordered = previous.images
          .filter((image) => image.id !== imageId)
          .sort((left, right) => left.sortOrder - right.sortOrder)
          .map((image, index) => ({
            ...image,
            sortOrder: index,
          }));

        return {
          ...previous,
          images: ordered,
        };
      });

      setStatusMessage("Product image removed.");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove product image");
    } finally {
      setRemovingImageId("");
    }
  }

  async function moveImage(imageId: string, direction: -1 | 1) {
    if (!product || reorderingImages || removingImageId) {
      return;
    }

    const ordered = [...product.images].sort((left, right) => left.sortOrder - right.sortOrder);
    const currentIndex = ordered.findIndex((image) => image.id === imageId);
    if (currentIndex < 0) {
      return;
    }

    const targetIndex = currentIndex + direction;
    if (targetIndex < 0 || targetIndex >= ordered.length) {
      return;
    }

    const nextOrdered = [...ordered];
    const [moved] = nextOrdered.splice(currentIndex, 1);
    if (!moved) {
      return;
    }
    nextOrdered.splice(targetIndex, 0, moved);

    const imageIds = nextOrdered.map((image) => image.id);

    try {
      setReorderingImages(true);
      await apiPatch<{ productId: string; imageIds: string[] }, { imageIds: string[] }>(
        `/api/catalog/products/${product.id}/images/reorder`,
        { imageIds },
        { auth: true }
      );

      setProduct((previous) => {
        if (!previous) {
          return previous;
        }

        return {
          ...previous,
          images: nextOrdered.map((image, index) => ({
            ...image,
            sortOrder: index,
          })),
        };
      });

      setStatusMessage("Product image order updated.");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reorder product images");
    } finally {
      setReorderingImages(false);
    }
  }

  if (vendorLoading || loading) {
    return <p className="text-sm text-muted-foreground">Loading product...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return <EmptyState title="No vendor profile found" description="Unable to resolve your vendor." />;
  }

  if (error && !product) {
    return <EmptyState title="Product unavailable" description={error} />;
  }

  if (!product) {
    return <EmptyState title="Product unavailable" description="Unable to resolve this product." />;
  }

  return (
    <div className="space-y-4">
      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Edit Product · {product.id.slice(0, 8)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
            <Label htmlFor="productStatus">Product Status</Label>
            <select
              id="productStatus"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={productStatus}
              onChange={(event) => setProductStatus(event.target.value)}
            >
              {productStatuses.map((statusValue) => (
                <option key={statusValue} value={statusValue}>
                  {statusValue}
                </option>
              ))}
            </select>
          </div>

          <Button onClick={() => void saveProduct()} disabled={savingProduct}>
            {savingProduct ? "Saving..." : "Save Product"}
          </Button>
        </CardContent>
      </Card>

      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Variants</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {product.variants.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No variants found for this product. Add your first variant below.
              </p>
            ) : (
              product.variants.map((variant) => {
                const draft = variantDrafts[variant.id] ?? {
                  sku: variant.sku,
                  priceCents: Number(variant.priceCents),
                  status: variant.status,
                };

                return (
                  <div key={variant.id} className="space-y-3 rounded-lg border border-border/70 p-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">Variant {variant.id.slice(0, 8)}</Badge>
                      <Badge variant="outline">Available {variant.inventory.stockAvailable}</Badge>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor={`sku-${variant.id}`}>SKU</Label>
                      <Input
                        id={`sku-${variant.id}`}
                        value={draft.sku}
                        onChange={(event) =>
                          setVariantDrafts((previous) => ({
                            ...previous,
                            [variant.id]: {
                              ...draft,
                              sku: event.target.value,
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor={`price-${variant.id}`}>Price (cents)</Label>
                      <Input
                        id={`price-${variant.id}`}
                        type="number"
                        min={0}
                        value={draft.priceCents}
                        onChange={(event) =>
                          setVariantDrafts((previous) => ({
                            ...previous,
                            [variant.id]: {
                              ...draft,
                              priceCents: Math.max(0, Number(event.target.value) || 0),
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor={`status-${variant.id}`}>Variant Status</Label>
                      <select
                        id={`status-${variant.id}`}
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                        value={draft.status}
                        onChange={(event) =>
                          setVariantDrafts((previous) => ({
                            ...previous,
                            [variant.id]: {
                              ...draft,
                              status: event.target.value,
                            },
                          }))
                        }
                      >
                        {variantStatuses.map((statusValue) => (
                          <option key={statusValue} value={statusValue}>
                            {statusValue}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => void saveVariant(variant.id)}
                        disabled={savingVariantId === variant.id}
                      >
                        {savingVariantId === variant.id ? "Saving..." : "Save Variant"}
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => void disableVariant(variant.id)}
                        disabled={savingVariantId === variant.id || draft.status === "DISABLED"}
                      >
                        Disable
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-3 rounded-lg border border-dashed border-border/80 p-3">
            <p className="text-sm font-medium">Add Variant</p>

            <div className="grid gap-2">
              <Label htmlFor="newVariantSku">SKU</Label>
              <Input
                id="newVariantSku"
                value={newVariantSku}
                onChange={(event) => setNewVariantSku(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newVariantPrice">Price (cents)</Label>
              <Input
                id="newVariantPrice"
                type="number"
                min={0}
                value={newVariantPriceCents}
                onChange={(event) =>
                  setNewVariantPriceCents(Math.max(0, Number(event.target.value) || 0))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newVariantStatus">Status</Label>
              <select
                id="newVariantStatus"
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={newVariantStatus}
                onChange={(event) => setNewVariantStatus(event.target.value)}
              >
                {variantStatuses.map((statusValue) => (
                  <option key={statusValue} value={statusValue}>
                    {statusValue}
                  </option>
                ))}
              </select>
            </div>

            <Button onClick={() => void createVariant()} disabled={creatingVariant || !canCreateVariant}>
              {creatingVariant ? "Creating..." : "Create Variant"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="ops-surface">
        <CardHeader>
          <CardTitle>Images</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {product.images.length === 0 ? (
            <p className="text-sm text-muted-foreground">No images added yet.</p>
          ) : (
            <div className="space-y-2">
              {[...product.images]
                .sort((left, right) => left.sortOrder - right.sortOrder)
                .map((image, index, ordered) => (
                  <div
                    key={image.id}
                    className="space-y-2 rounded-lg border border-border/70 p-3"
                  >
                    <p className="text-xs text-muted-foreground">#{image.sortOrder + 1}</p>
                    <a
                      className="block truncate text-sm text-primary underline underline-offset-2"
                      href={image.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {image.url}
                    </a>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void moveImage(image.id, -1)}
                        disabled={reorderingImages || index === 0 || removingImageId === image.id}
                      >
                        Move Up
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void moveImage(image.id, 1)}
                        disabled={
                          reorderingImages ||
                          index === ordered.length - 1 ||
                          removingImageId === image.id
                        }
                      >
                        Move Down
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => void removeImage(image.id)}
                        disabled={removingImageId === image.id || reorderingImages}
                      >
                        {removingImageId === image.id ? "Removing..." : "Remove"}
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          <div className="space-y-3 rounded-lg border border-dashed border-border/80 p-3">
            <p className="text-sm font-medium">Add Image</p>
            <div className="grid gap-2">
              <Label htmlFor="newImageUrl">Image URL</Label>
              <Input
                id="newImageUrl"
                value={newImageUrl}
                onChange={(event) => setNewImageUrl(event.target.value)}
                placeholder="https://example.com/image.jpg"
              />
            </div>
            <Button onClick={() => void addImage()} disabled={addingImage || !canAddImage}>
              {addingImage ? "Adding..." : "Add Image"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {statusMessage ? (
        <p className="rounded-md border border-emerald-300/50 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
          {statusMessage}
        </p>
      ) : null}
    </div>
  );
}
