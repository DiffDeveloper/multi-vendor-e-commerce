import Link from "next/link";
import { ArrowRight, BadgeCheck, Boxes, ShieldCheck, Store, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const benefits = [
  {
    title: "Trusted Marketplace Reach",
    description:
      "List your products in Diff and reach buyers across a curated multi-vendor storefront.",
    icon: Store,
  },
  {
    title: "Built-in Operations",
    description:
      "Manage products, inventory, and order fulfillment from one clean vendor console.",
    icon: Boxes,
  },
  {
    title: "Secure Checkout Foundation",
    description:
      "Stripe-backed payment flows with resilient webhook processing and payment reliability.",
    icon: ShieldCheck,
  },
  {
    title: "Clear Revenue Tracking",
    description:
      "Monitor order volume and paid totals in a data-dense dashboard built for daily operations.",
    icon: Wallet,
  },
];

export default function SellPage() {
  return (
    <div className="space-y-8 pb-2">
      <section className="glass-panel relative overflow-hidden rounded-2xl p-7 md:p-10">
        <div className="pointer-events-none absolute -left-14 -top-20 h-56 w-56 rounded-full bg-foreground/8 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-10 h-56 w-56 rounded-full bg-foreground/5 blur-3xl" />

        <div className="relative space-y-5">
          <Badge>Sell on Diff</Badge>
          <h1 className="max-w-3xl font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Build your store on Diff and grow with a modern commerce platform.
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground md:text-lg">
            Launch as a verified seller, manage operations in one workspace, and serve buyers with
            secure checkout and fulfillment-ready workflows.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/sell/apply" className="inline-flex items-center gap-2">
                Apply to Become a Vendor
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/catalog">Back to Storefront</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {benefits.map((item) => (
          <Card key={item.title} className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <item.icon className="h-5 w-5 text-foreground" />
                {item.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{item.description}</CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>How It Works</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">1. Submit application:</span> Provide store name,
              slug, and policy confirmation.
            </p>
            <p>
              <span className="font-medium text-foreground">2. Diff review:</span> Applications are reviewed for
              quality and compliance.
            </p>
            <p>
              <span className="font-medium text-foreground">3. Start selling:</span> Once approved, your vendor
              access activates and you can manage catalog and orders.
            </p>
            <div className="rounded-lg border border-border/70 bg-background/50 p-3 text-xs">
              Typically reviewed within 24-48 hours (up to 3 business days during high volume).
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle>Seller Requirements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p className="flex items-start gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 text-foreground" />
              Accurate store name and unique store slug
            </p>
            <p className="flex items-start gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 text-foreground" />
              Compliance with marketplace policy and product standards
            </p>
            <p className="flex items-start gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 text-foreground" />
              Willingness to maintain inventory and fulfill orders promptly
            </p>

            <div className="pt-3">
              <Button asChild className="w-full">
                <Link href="/sell/apply">Start Application</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
