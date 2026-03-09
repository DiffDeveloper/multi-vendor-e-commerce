"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { apiGet } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import { createPlaceholderImage } from "@/lib/storefront-media";
import { CatalogProduct } from "@/lib/store-types";

type RandomPick = {
  id: string;
  productId: string;
  title: string;
  priceCents: string;
  currency: string;
  image: string;
};

const linkedImagePool = [
  "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1467043198406-dc953a3defa0?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1463100099107-aa0980c362e6?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=900&q=80",
  "https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=900&q=80",
];

function shuffle<T>(source: T[]) {
  const next = [...source];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [next[index], next[target]] = [next[target] as T, next[index] as T];
  }
  return next;
}

export function HomeRandomProductPicks() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadProducts() {
      try {
        const response = await apiGet<CatalogProduct[]>(
          "/api/catalog/products",
        );
        if (mounted) {
          setProducts(response);
        }
      } catch {
        if (mounted) {
          setProducts([]);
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

  const picks = useMemo<RandomPick[]>(() => {
    const randomProducts = shuffle(products);
    if (randomProducts.length === 0) {
      return [];
    }

    const randomImages = shuffle(linkedImagePool);

    return Array.from({ length: 6 }, (_, index) => {
      const product =
        randomProducts[index % randomProducts.length] ?? randomProducts[0];
      if (!product) {
        return {
          id: `placeholder-${index}`,
          productId: "",
          title: "Curated Item",
          priceCents: "0",
          currency: "THB",
          image: randomImages[index] ?? "",
        };
      }

      const firstVariant = product.variants[0];
      return {
        id: `${product.id}-${index}`,
        productId: product.id,
        title: product.title,
        priceCents: firstVariant?.priceCents ?? "0",
        currency: firstVariant?.currency ?? "THB",
        image:
          randomImages[index] ??
          linkedImagePool[index % linkedImagePool.length] ??
          "",
      };
    });
  }, [products]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-72 animate-pulse rounded-[1.4rem] border border-border/60 bg-card/60"
          />
        ))}
      </div>
    );
  }

  if (picks.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="editorial-kicker">Randomized Visual Picks</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Daily Random Picks
          </h2>
          <p className="text-sm text-muted-foreground">
            A changing sequence on every visit to keep the storefront alive.
          </p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/catalog">See Full Catalog</Link>
        </Button>
      </div>

      <GsapStaggerGrid className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {picks.map((pick, index) => {
          const featureTile = index % 5 === 0;

          return (
            <article
              key={pick.id}
              className={`group glass-panel relative overflow-hidden rounded-[1.5rem] ${
                featureTile ? "sm:col-span-2" : ""
              }`}
              data-stagger-item
            >
              <div className="absolute left-3 top-3 z-20">
                <Badge variant="outline">Curated</Badge>
              </div>

              <img
                src={pick.image}
                alt={pick.title}
                className={`w-full object-cover transition duration-700 group-hover:scale-[1.05] ${
                  featureTile ? "h-80" : "h-64"
                }`}
                onError={(event) => {
                  event.currentTarget.src = createPlaceholderImage(
                    pick.title,
                    3000,
                  );
                }}
              />

              <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/72 via-black/35 to-transparent p-4 text-white">
                <p className="max-w-sm font-display text-2xl leading-[1.04] tracking-tight">
                  {pick.title}
                </p>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="text-sm text-white/85">
                    {formatCurrency(pick.priceCents, pick.currency)}
                  </p>
                  <Button asChild size="sm" variant="secondary">
                    <Link
                      href={
                        pick.productId
                          ? `/product/${pick.productId}`
                          : "/catalog"
                      }
                    >
                      View Item
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/8 via-transparent to-transparent" />
            </article>
          );
        })}
      </GsapStaggerGrid>
    </section>
  );
}
