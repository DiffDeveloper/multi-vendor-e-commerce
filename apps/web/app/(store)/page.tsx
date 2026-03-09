/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { createPlaceholderImage } from "@/lib/storefront-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HomeHeroCarousel } from "@/components/layout/home-hero-carousel";
import { HomeEditorialScrollScene } from "@/components/layout/home-editorial-scroll-scene";
import { HomeRandomProductPicks } from "@/components/layout/home-random-product-picks";
import { HomeSessionWelcome } from "@/components/layout/home-session-welcome";
import { GsapFadeUp } from "@/components/motion/gsap-fade-up";
import { GsapSplitHeading } from "@/components/motion/gsap-split-heading";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";

const editorialCampaigns = [
  {
    title: "Monochrome Tailoring",
    description: "Quiet silhouettes with sculpted proportion and softened structure.",
    image: createPlaceholderImage("Monochrome Tailoring", 101),
  },
  {
    title: "Travel Uniform",
    description: "Functional pieces designed for movement through city-to-airport routines.",
    image: createPlaceholderImage("Travel Uniform", 202),
  },
];

const servicePillars = [
  {
    title: "Fast Fulfillment",
    description: "Inventory reservation and grouped shipments keep handoff clean.",
    icon: Truck,
  },
  {
    title: "Secure Settlement",
    description: "Stripe-backed payment orchestration with resilient reconciliation.",
    icon: ShieldCheck,
  },
  {
    title: "Curated Vendor Base",
    description: "Approval and moderation workflows protect quality across the catalog.",
    icon: Sparkles,
  },
];

export default function StoreHomePage() {
  return (
    <div className="space-y-12 pb-6">
      <HomeSessionWelcome />

      <GsapFadeUp>
        <section className="grid gap-6 border border-foreground/14 bg-card/50 p-5 md:grid-cols-[1.05fr_1fr] md:p-8">
          <div className="space-y-5">
            <p className="editorial-kicker">Neo Editorial Marketplace</p>
            <GsapSplitHeading
              text="Designed like a campaign. Built like a commerce engine."
              className="store-title-shadow font-display text-5xl font-semibold leading-[0.92] md:text-7xl"
            />
            <p className="max-w-xl text-base text-muted-foreground md:text-lg">
              Discover elevated essentials from approved vendors in a curated storefront built
              for conversion, reliability, and a cinematic shopping rhythm.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/catalog" className="inline-flex items-center gap-2">
                  Shop New Arrivals
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/sell">Become a Vendor</Link>
              </Button>
            </div>
          </div>

          <HomeHeroCarousel />
        </section>
      </GsapFadeUp>

      <HomeEditorialScrollScene />

      <GsapFadeUp>
        <section className="grid gap-4 md:grid-cols-2">
          {editorialCampaigns.map((campaign, index) => (
            <article
              key={campaign.title}
              className={`glass-panel relative overflow-hidden rounded-[1.65rem] ${
                index === 0 ? "md:translate-y-4" : ""
              }`}
            >
              <img src={campaign.image} alt={campaign.title} className="h-80 w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/18 to-transparent" />
              <div className="absolute bottom-0 left-0 p-5 text-white md:p-6">
                <Badge variant="outline" className="border-white/45 bg-white/15 text-white">
                  Campaign
                </Badge>
                <h2 className="mt-3 font-display text-4xl leading-[0.94] tracking-tight">
                  {campaign.title}
                </h2>
                <p className="mt-2 max-w-sm text-sm text-white/82">{campaign.description}</p>
              </div>
            </article>
          ))}
        </section>
      </GsapFadeUp>

      <HomeRandomProductPicks />

      <GsapStaggerGrid className="grid gap-4 md:grid-cols-3">
        {servicePillars.map((pillar) => (
          <article key={pillar.title} className="glass-panel p-6" data-stagger-item>
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-background">
              <pillar.icon className="h-5 w-5" />
            </div>
            <h3 className="font-display text-3xl tracking-tight">{pillar.title}</h3>
            <p className="mt-3 text-sm text-muted-foreground">{pillar.description}</p>
          </article>
        ))}
      </GsapStaggerGrid>
    </div>
  );
}
