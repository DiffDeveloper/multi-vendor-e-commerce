"use client";

/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { createPlaceholderImage } from "@/lib/storefront-media";

type HeroSlide = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
};

const slides: HeroSlide[] = [
  {
    id: "autumn-offer",
    title: "Mid-Season Offer up to 30%",
    subtitle: "Selected essentials and outer layers for a limited window.",
    badge: "Limited Promotion",
    ctaLabel: "Shop The Offer",
    ctaHref: "/catalog",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "new-arrivals",
    title: "New Arrivals in Neutral Palette",
    subtitle: "Fresh silhouettes curated from approved premium vendors.",
    badge: "Just Landed",
    ctaLabel: "Browse New Arrivals",
    ctaHref: "/catalog",
    image:
      "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "free-shipping",
    title: "Free Shipping for Multi-item Checkout",
    subtitle: "Bundle your edit in one order flow and save on delivery.",
    badge: "Shipping Benefit",
    ctaLabel: "Build Your Cart",
    ctaHref: "/catalog",
    image:
      "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=1600&q=80",
  },
  {
    id: "capsule-drop",
    title: "Capsule Drop from Curated Sellers",
    subtitle: "Quietly elevated pieces crafted for daily rotation.",
    badge: "Curated Drop",
    ctaLabel: "View Capsule",
    ctaHref: "/catalog",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1600&q=80",
  },
];

function nextIndex(current: number) {
  return (current + 1) % slides.length;
}

function previousIndex(current: number) {
  return (current - 1 + slides.length) % slides.length;
}

export function HomeHeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (paused) {
      return;
    }

    const timer = window.setInterval(() => {
      setIndex((current) => nextIndex(current));
    }, 4500);

    return () => {
      window.clearInterval(timer);
    };
  }, [paused]);

  useLayoutEffect(() => {
    if (!contentRef.current || !frameRef.current || prefersReducedMotion()) {
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        "[data-hero-content]",
        {
          autoAlpha: 0,
          y: 22,
        },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: "expo.out",
        },
      );

      gsap.fromTo(
        "[data-hero-image]",
        {
          scale: 1.08,
          autoAlpha: 0.5,
        },
        {
          scale: 1,
          autoAlpha: 1,
          duration: 1.05,
          ease: "power3.out",
        },
      );
    }, frameRef);

    return () => {
      context.revert();
    };
  }, [index]);

  const activeSlide = slides[index] ?? slides[0];
  if (!activeSlide) {
    return null;
  }

  return (
    <div
      ref={frameRef}
      className="relative overflow-hidden rounded-[1.7rem] border border-foreground/18 bg-[#111b2a]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <img
        data-hero-image
        src={activeSlide.image}
        alt={activeSlide.title}
        className="h-[26rem] w-full object-cover md:h-[32rem]"
        onError={(event) => {
          event.currentTarget.src = createPlaceholderImage(
            activeSlide.title,
            index + 700,
          );
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/68 via-black/34 to-black/14" />

      <div
        ref={contentRef}
        className="absolute inset-x-0 bottom-0 space-y-4 p-6 text-white md:p-8"
      >
        <Badge
          data-hero-content
          variant="outline"
          className="border-white/45 bg-white/14 text-white"
        >
          {activeSlide.badge}
        </Badge>
        <h3
          data-hero-content
          className="max-w-xl font-display text-4xl font-semibold leading-[0.96] tracking-tight md:text-6xl"
        >
          {activeSlide.title}
        </h3>
        <p
          data-hero-content
          className="max-w-lg text-sm text-white/82 md:text-base"
        >
          {activeSlide.subtitle}
        </p>
        <Button data-hero-content asChild size="sm" variant="secondary">
          <Link href={activeSlide.ctaHref}>{activeSlide.ctaLabel}</Link>
        </Button>
      </div>

      <div className="absolute right-4 top-4 flex items-center gap-2">
        <div className="rounded-full border border-white/35 bg-black/30 px-3 py-1 text-xs uppercase tracking-[0.2em] text-white/90">
          {String(index + 1).padStart(2, "0")}
        </div>
        <button
          type="button"
          onClick={() => setIndex((current) => previousIndex(current))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-black/30 text-white backdrop-blur hover:bg-black/45"
          aria-label="Previous slide"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setIndex((current) => nextIndex(current))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-black/30 text-white backdrop-blur hover:bg-black/45"
          aria-label="Next slide"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="absolute bottom-4 right-4 flex items-center gap-1.5">
        {slides.map((slide, dotIndex) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Go to slide ${dotIndex + 1}`}
            onClick={() => setIndex(dotIndex)}
            className={`h-1.5 rounded-full transition-all ${
              dotIndex === index ? "w-8 bg-white" : "w-2 bg-white/45"
            }`}
          />
        ))}
      </div>

      <div className="absolute bottom-0 left-0 h-1 w-full bg-white/18">
        <div
          className="h-full bg-white/80 transition-all duration-500 ease-out"
          style={{ width: `${((index + 1) / slides.length) * 100}%` }}
        />
      </div>
    </div>
  );
}
