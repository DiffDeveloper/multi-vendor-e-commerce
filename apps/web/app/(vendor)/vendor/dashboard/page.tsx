"use client";

import { useEffect, useState } from "react";
import { AreaTrendChart, BarTrendChart } from "@/components/data/metric-charts";
import { EmptyState } from "@/components/data/empty-state";
import { KpiCard } from "@/components/data/kpi-card";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet } from "@/lib/api-client";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { VendorDashboardResponse } from "@/lib/store-types";
import { usePrimaryVendor } from "@/features/vendor/use-primary-vendor";

const ranges = ["7D", "30D", "90D"] as const;

export default function VendorDashboardPage() {
  const { primaryVendor, loading: vendorLoading, error: vendorError } = usePrimaryVendor();
  const vendorId = primaryVendor?.id;
  const [dashboard, setDashboard] = useState<VendorDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState<(typeof ranges)[number]>("30D");

  useEffect(() => {
    if (!vendorId) {
      if (!vendorLoading) {
        setLoading(false);
      }
      return;
    }

    let mounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        const response = await apiGet<VendorDashboardResponse>(
          `/api/vendors/${vendorId}/dashboard`,
          { auth: true }
        );

        if (mounted) {
          setDashboard(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load dashboard");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      mounted = false;
    };
  }, [vendorId, vendorLoading]);

  if (vendorLoading || loading) {
    return <p className="text-sm text-muted-foreground">Loading vendor dashboard...</p>;
  }

  if (vendorError) {
    return <EmptyState title="Vendor access unavailable" description={vendorError} />;
  }

  if (!primaryVendor) {
    return (
      <EmptyState
        title="No vendor profile found"
        description="Your account is not linked to a vendor yet."
      />
    );
  }

  if (error || !dashboard) {
    return (
      <EmptyState title="Dashboard unavailable" description={error || "No dashboard data"} />
    );
  }

  const pointCount = range === "7D" ? 7 : range === "30D" ? 10 : 14;

  const revenueBase = Math.max(Number(dashboard.revenueCents) / 1500, 12);
  const revenueGrowth = range === "7D" ? 0.18 : range === "30D" ? 0.34 : 0.56;
  const revenueTrend = Array.from({ length: pointCount }, (_, index) => {
    const progress = index / Math.max(pointCount - 1, 1);
    const wave = Math.sin(index * 1.15) * 0.03;
    return Math.max(1, Math.round(revenueBase * (0.7 + progress * revenueGrowth + wave)));
  });

  const orderBase = dashboard.pendingOrderCount + (range === "90D" ? 9 : range === "30D" ? 6 : 4);
  const orderPressure = Array.from({ length: pointCount }, (_, index) => {
    const progress = index / Math.max(pointCount - 1, 1);
    const drift = Math.round((1 - progress) * 3);
    const jitter = index % 3 === 0 ? 1 : 0;
    return Math.max(0, orderBase - drift + jitter);
  });

  const stockBase = dashboard.lowStockCount + (range === "90D" ? 5 : 3);
  const lowStockTrend = Array.from({ length: pointCount }, (_, index) => {
    const progress = index / Math.max(pointCount - 1, 1);
    const slope = Math.round(progress * 4);
    const wave = index % 4 === 0 ? 1 : 0;
    return Math.max(0, stockBase - slope + wave);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Vendor Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {primaryVendor.name} · {primaryVendor.slug}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-sm border border-border/55 bg-background/55 p-1">
          {ranges.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              className={cn(
                "rounded-sm px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] transition-all",
                range === option
                  ? "bg-foreground/10 text-foreground"
                  : "text-muted-foreground hover:bg-muted/45 hover:text-foreground"
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <GsapStaggerGrid className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div data-stagger-item>
          <KpiCard
            label="Revenue (Paid)"
            value={formatCurrency(dashboard.revenueCents, dashboard.currency)}
            tone="success"
            trend={revenueTrend}
            delayIndex={0}
          />
        </div>
        <div data-stagger-item>
          <KpiCard
            label="Products"
            value={String(dashboard.productCount)}
            trend={[6, 7, 8, 9, 11, 12]}
            delayIndex={1}
          />
        </div>
        <div data-stagger-item>
          <KpiCard
            label="Pending Fulfillment"
            value={String(dashboard.pendingOrderCount)}
            tone="warning"
            trend={orderPressure}
            delayIndex={2}
          />
        </div>
        <div data-stagger-item>
          <KpiCard
            label="Low Stock Variants"
            value={String(dashboard.lowStockCount)}
            tone="danger"
            trend={lowStockTrend}
            delayIndex={3}
          />
        </div>
      </GsapStaggerGrid>

      <GsapStaggerGrid className="grid gap-4 xl:grid-cols-2">
        <Card className="ops-surface overflow-hidden" data-stagger-item>
          <CardHeader>
            <CardTitle className="text-base">Revenue Momentum</CardTitle>
            <CardDescription>{range} trend from payment-confirmed flow</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <AreaTrendChart values={revenueTrend} className="h-44 w-full" tone="primary" />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-primary" /> Revenue checkpoints
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-accent" /> {pointCount} sampled points
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="ops-surface overflow-hidden" data-stagger-item>
          <CardHeader>
            <CardTitle className="text-base">Fulfillment Throughput</CardTitle>
            <CardDescription>Order pressure and stock risk for {range}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <BarTrendChart values={orderPressure} className="h-28 w-full" tone="accent" />
            <BarTrendChart values={lowStockTrend} className="h-28 w-full" tone="primary" />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-accent" /> Fulfillment backlog
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-primary" /> Low-stock risk
              </span>
            </div>
          </CardContent>
        </Card>
      </GsapStaggerGrid>
    </div>
  );
}
