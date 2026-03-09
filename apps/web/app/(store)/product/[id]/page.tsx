"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { type SyntheticEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { GsapFadeUp } from "@/components/motion/gsap-fade-up";
import { GsapSplitHeading } from "@/components/motion/gsap-split-heading";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiGet, apiPut } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import { ensureGsapPlugins, gsap, prefersReducedMotion } from "@/lib/gsap";
import { createPlaceholderImage, resolveGalleryImages } from "@/lib/storefront-media";
import { CatalogProduct, CartResponse } from "@/lib/store-types";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [qty, setQty] = useState(1);
  const [status, setStatus] = useState("Select a size and quantity to continue.");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadProduct() {
      try {
        setLoading(true);
        const response = await apiGet<CatalogProduct>(`/api/catalog/products/${params.id}`);
        if (mounted) {
          setProduct(response);
          setSelectedVariantId(response.variants[0]?.id ?? "");
          setSelectedImageIndex(0);
          setLoadError("");
        }
      } catch (err) {
        if (mounted) {
          setLoadError(err instanceof Error ? err.message : "Unable to load product");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadProduct();

    return () => {
      mounted = false;
    };
  }, [params.id]);

  const selectedVariant = useMemo(
    () => product?.variants.find((variant) => variant.id === selectedVariantId) ?? product?.variants[0],
    [product?.variants, selectedVariantId],
  );

  const galleryImages = useMemo(() => {
    if (!product) {
      return [];
    }

    return resolveGalleryImages(
      product.id,
      product.title,
      product.images.map((image) => image.url),
      4,
    );
  }, [product]);

  useLayoutEffect(() => {
    if (!sectionRef.current || prefersReducedMotion()) {
      return;
    }

    ensureGsapPlugins();
    const element = sectionRef.current;
    const context = gsap.context(() => {
      gsap.fromTo(
        "[data-product-hero]",
        {
          yPercent: -4,
          scale: 1.06,
        },
        {
          yPercent: 5,
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: element,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.75,
          },
        },
      );
    }, element);

    return () => {
      context.revert();
    };
  }, [product?.id]);

  function onImageFallback(event: SyntheticEvent<HTMLImageElement>, label: string) {
    const target = event.currentTarget;
    target.onerror = null;
    target.src = createPlaceholderImage(label);
  }

  async function addToCart() {
    if (!selectedVariant || busy) {
      return;
    }

    try {
      setBusy(true);
      await apiPut<CartResponse, { qty: number }>(
        `/api/carts/items/${selectedVariant.id}`,
        { qty },
        { auth: true },
      );
      setStatus(`Added ${qty} x ${selectedVariant.sku} to cart.`);
      setActionError("");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to add item to cart");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-[26rem] w-full rounded-[1.5rem]" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-56 w-full rounded-[1.4rem]" />
          <Skeleton className="h-56 w-full rounded-[1.4rem]" />
        </div>
      </div>
    );
  }

  if (loadError || !product) {
    return (
      <EmptyState
        title="Product not available"
        description={loadError || "Product not found"}
        action={
          <Button asChild>
            <Link href="/catalog">Back To Catalog</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.1em] text-muted-foreground">
        <Link href="/catalog" className="hover:text-foreground">
          Catalog
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span>{product.title}</span>
      </div>

      <GsapFadeUp>
        <section ref={sectionRef} className="glass-panel overflow-hidden rounded-[1.75rem]">
          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <div className="relative h-[30rem] overflow-hidden border-b border-border/60 lg:border-b-0 lg:border-r">
                <img
                  data-product-hero
                  src={galleryImages[selectedImageIndex]}
                  alt={product.title}
                  className="h-full w-full object-cover"
                  onError={(event) => onImageFallback(event, product.title)}
                />
                <div className="absolute bottom-4 left-4 rounded-full border border-white/35 bg-black/35 px-4 py-1 text-xs uppercase tracking-[0.14em] text-white">
                  Product {product.id.slice(0, 8)}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 p-3 md:p-4">
                {galleryImages.slice(0, 4).map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(index)}
                    className={`overflow-hidden rounded-xl border transition ${
                      index === selectedImageIndex
                        ? "border-foreground/45"
                        : "border-border/70 hover:border-foreground/25"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.title} view ${index + 1}`}
                      className="h-20 w-full object-cover"
                      onError={(event) => onImageFallback(event, `${product.title} ${index + 1}`)}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5 p-5 md:p-7">
              <div className="space-y-3">
                <p className="editorial-kicker">Product Story</p>
                <GsapSplitHeading
                  text={product.title}
                  className="font-display text-5xl leading-[0.9] tracking-tight md:text-6xl"
                />
                <p className="text-sm text-muted-foreground md:text-base">
                  {product.description ?? "Crafted for daily wear with premium finish."}
                </p>
              </div>

              <div className="space-y-3">
                <p className="editorial-kicker">Variant Selection</p>
                <div className="grid gap-2">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        selectedVariantId === variant.id
                          ? "border-foreground/42 bg-foreground/8"
                          : "border-border/65 bg-background/55 hover:border-foreground/22"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium">{variant.sku}</p>
                        <p className="text-sm font-medium">{formatCurrency(variant.priceCents)}</p>
                      </div>
                      <Badge
                        className="mt-2"
                        variant={variant.inventory.stockAvailable > 0 ? "success" : "danger"}
                      >
                        Stock {variant.inventory.stockAvailable}
                      </Badge>
                    </button>
                  ))}
                </div>
              </div>

              <div className="editorial-rule" />

              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.1em] text-muted-foreground">Quantity</p>
                  <Input
                    type="number"
                    min={1}
                    max={99}
                    value={qty}
                    onChange={(event) => setQty(Math.max(1, Number(event.target.value) || 1))}
                    className="w-28"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => void addToCart()} disabled={busy || !selectedVariant}>
                    Add To Cart
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/cart">View Cart</Link>
                  </Button>
                </div>
              </div>

              {actionError ? (
                <Alert variant="danger">
                  <AlertTitle>Add to Bag Failed</AlertTitle>
                  <AlertDescription>{actionError}</AlertDescription>
                </Alert>
              ) : null}

              <Alert variant={status.startsWith("Added") ? "success" : "default"}>
                <AlertTitle>Selection Status</AlertTitle>
                <AlertDescription>{status}</AlertDescription>
              </Alert>
            </div>
          </div>
        </section>
      </GsapFadeUp>
    </div>
  );
}
