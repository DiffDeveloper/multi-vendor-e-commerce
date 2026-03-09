"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { EmptyState } from "@/components/data/empty-state";
import { GsapFadeUp } from "@/components/motion/gsap-fade-up";
import { GsapSplitHeading } from "@/components/motion/gsap-split-heading";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiGet } from "@/lib/api-client";
import { ensureGsapPlugins, gsap, prefersReducedMotion } from "@/lib/gsap";
import { resolveGalleryImages } from "@/lib/storefront-media";
import { CatalogProduct } from "@/lib/store-types";

const sortOptions = ["featured", "price-asc", "price-desc"] as const;

function toCurrency(cents: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(Number(cents) / 100);
}

function firstPrice(product: CatalogProduct) {
  const firstVariant = product.variants[0];
  return firstVariant ? Number(firstVariant.priceCents) : Number.MAX_SAFE_INTEGER;
}

export default function CatalogPage() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState<(typeof sortOptions)[number]>("featured");
  const spotlightRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        const response = await apiGet<CatalogProduct[]>("/api/catalog/products");
        if (alive) {
          setProducts(response);
          setError("");
        }
      } catch (err) {
        if (alive) {
          setError(err instanceof Error ? err.message : "Failed to load catalog");
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      alive = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const subset =
      keyword.length === 0
        ? products
        : products.filter((product) => {
            const inTitle = product.title.toLowerCase().includes(keyword);
            const inDescription =
              product.description?.toLowerCase().includes(keyword) ?? false;
            const inSku = product.variants.some((variant) =>
              variant.sku.toLowerCase().includes(keyword),
            );
            return inTitle || inDescription || inSku;
          });

    if (sortBy === "price-asc") {
      return [...subset].sort((left, right) => firstPrice(left) - firstPrice(right));
    }

    if (sortBy === "price-desc") {
      return [...subset].sort((left, right) => firstPrice(right) - firstPrice(left));
    }

    return subset;
  }, [products, search, sortBy]);
  const spotlightId = filteredProducts[0]?.id;

  useLayoutEffect(() => {
    if (!spotlightRef.current || prefersReducedMotion()) {
      return;
    }

    ensureGsapPlugins();
    const element = spotlightRef.current;
    const context = gsap.context(() => {
      gsap.fromTo(
        "[data-catalog-spotlight-image]",
        {
          yPercent: -6,
          scale: 1.07,
        },
        {
          yPercent: 6,
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: element,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.85,
          },
        },
      );
    }, element);

    return () => {
      context.revert();
    };
  }, [spotlightId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-[1.4rem]" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-48 w-full rounded-[1.4rem]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <EmptyState title="Catalog unavailable" description={error} />;
  }

  const spotlight = filteredProducts[0];
  const remainder = spotlight ? filteredProducts.slice(1) : [];

  return (
    <div className="space-y-6">
      <GsapFadeUp>
        <section className="glass-panel space-y-5 rounded-[1.75rem] p-6 md:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <p className="editorial-kicker">Catalog</p>
              <GsapSplitHeading
                text="Curated Catalog"
                className="font-display text-5xl leading-[0.92] tracking-tight md:text-6xl"
              />
              <p className="max-w-xl text-sm text-muted-foreground md:text-base">
                Discover approved products through a cleaner editorial browsing flow.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search product or SKU"
                  className="pl-10"
                />
              </div>
              <select
                className="h-11 rounded-full border border-foreground/18 bg-background/86 px-4 text-sm"
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as (typeof sortOptions)[number])
                }
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs uppercase tracking-[0.15em] text-muted-foreground">
            <span>{filteredProducts.length} products</span>
            <span>Currency THB</span>
          </div>
        </section>
      </GsapFadeUp>

      {filteredProducts.length === 0 ? (
        <EmptyState title="No products found" description="Try another keyword or sorting option." />
      ) : (
        <>
          {spotlight ? (
            <GsapFadeUp>
              <article ref={spotlightRef} className="glass-panel relative overflow-hidden rounded-[1.9rem]">
                {(() => {
                  const [image] = resolveGalleryImages(
                    spotlight.id,
                    spotlight.title,
                    spotlight.images.map((item) => item.url),
                    1,
                  );

                  return (
                    <img
                      data-catalog-spotlight-image
                      src={image}
                      alt={spotlight.title}
                      className="h-[28rem] w-full object-cover"
                    />
                  );
                })()}
                <div className="absolute inset-0 bg-gradient-to-r from-black/72 via-black/34 to-transparent" />
                <div className="absolute bottom-0 left-0 max-w-2xl space-y-4 p-6 text-white md:p-8">
                  <Badge variant="outline" className="border-white/40 bg-white/12 text-white">
                    Spotlight Product
                  </Badge>
                  <h2 className="font-display text-5xl leading-[0.92] tracking-tight md:text-6xl">
                    {spotlight.title}
                  </h2>
                  <p className="text-sm text-white/82 md:text-base">
                    {spotlight.description ?? "Selected by our editorial curators."}
                  </p>
                  <div className="flex items-center gap-3">
                    <p className="text-lg font-medium">
                      {spotlight.variants[0] ? toCurrency(spotlight.variants[0].priceCents) : "N/A"}
                    </p>
                    <Button asChild variant="secondary">
                      <Link href={`/product/${spotlight.id}`}>Open Product</Link>
                    </Button>
                  </div>
                </div>
              </article>
            </GsapFadeUp>
          ) : null}

          <GsapStaggerGrid className="space-y-4">
            {remainder.map((product, index) => {
              const [image] = resolveGalleryImages(
                product.id,
                product.title,
                product.images.map((item) => item.url),
                1,
              );
              const totalAvailable = product.variants.reduce(
                (sum, variant) => sum + variant.inventory.stockAvailable,
                0,
              );

              return (
                <article
                  key={product.id}
                  className="glass-panel overflow-hidden rounded-[1.6rem]"
                  data-stagger-item
                >
                  <div className="grid gap-0 md:grid-cols-[300px_1fr]">
                    <img src={image} alt={product.title} className="h-60 w-full object-cover md:h-full" />
                    <div className="space-y-4 p-5 md:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="editorial-kicker">Look {String(index + 2).padStart(2, "0")}</p>
                        <Badge variant={totalAvailable > 0 ? "success" : "danger"}>
                          Stock {totalAvailable}
                        </Badge>
                      </div>
                      <h3 className="font-display text-4xl leading-[0.94] tracking-tight">{product.title}</h3>
                      <p className="text-sm text-muted-foreground md:text-base">
                        {product.description ?? "No description available"}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                        <p className="text-base font-semibold">
                          {product.variants[0] ? toCurrency(product.variants[0].priceCents) : "N/A"}
                        </p>
                        <Button asChild>
                          <Link href={`/product/${product.id}`}>View Product</Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </GsapStaggerGrid>
        </>
      )}
    </div>
  );
}
