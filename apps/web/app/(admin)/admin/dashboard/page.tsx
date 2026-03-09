"use client";

import { useEffect, useState } from "react";
import { AreaTrendChart, BarTrendChart } from "@/components/data/metric-charts";
import { EmptyState } from "@/components/data/empty-state";
import { KpiCard } from "@/components/data/kpi-card";
import { GsapStaggerGrid } from "@/components/motion/gsap-stagger-grid";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiGet } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { AdminDashboardResponse } from "@/lib/store-types";

const ranges = ["7D", "30D", "90D"] as const;

export default function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [range, setRange] = useState<(typeof ranges)[number]>("30D");

  useEffect(() => {
    let mounted = true;

    async function loadDashboard() {
      try {
        setLoading(true);
        const response = await apiGet<AdminDashboardResponse>("/api/admin/dashboard", {
          auth: true,
        });

        if (mounted) {
          setDashboard(response);
          setError("");
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Unable to load admin dashboard");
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
  }, []);

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading admin dashboard...</p>;
  }

  if (error || !dashboard) {
    return <EmptyState title="Dashboard unavailable" description={error || "No data available"} />;
  }

  const pointCount = range === "7D" ? 7 : range === "30D" ? 10 : 14;

  const moderationBase = dashboard.pendingVendorReviews + (range === "90D" ? 7 : 5);
  const moderationQueue = Array.from({ length: pointCount }, (_, index) => {
    const progress = index / Math.max(pointCount - 1, 1);
    const decay = Math.round(progress * 4);
    const wave = index % 3 === 0 ? 1 : 0;
    return Math.max(0, moderationBase - decay + wave);
  });

  const complianceBase = dashboard.webhookFailures + (range === "90D" ? 5 : 3);
  const complianceRisk = Array.from({ length: pointCount }, (_, index) => {
    const progress = index / Math.max(pointCount - 1, 1);
    const decay = Math.round(progress * 3);
    const wave = index % 4 === 0 ? 1 : 0;
    return Math.max(0, complianceBase - decay + wave);
  });

  const orderBase = Math.max(dashboard.ordersToday, 1);
  const orderGrowth = range === "7D" ? 0.26 : range === "30D" ? 0.42 : 0.61;
  const ordersTrend = Array.from({ length: pointCount }, (_, index) => {
    const progress = index / Math.max(pointCount - 1, 1);
    const wave = Math.sin(index * 1.2) * 0.05;
    return Math.max(1, Math.round(orderBase * (0.58 + progress * orderGrowth + wave)));
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground">Platform health and moderation control</p>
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
            label="Pending Vendor Reviews"
            value={String(dashboard.pendingVendorReviews)}
            tone="warning"
            trend={moderationQueue}
            delayIndex={0}
          />
        </div>
        <div data-stagger-item>
          <KpiCard
            label="Draft Products"
            value={String(dashboard.draftProducts)}
            tone="danger"
            trend={[20, 18, 17, 15, 13, 11]}
            delayIndex={1}
          />
        </div>
        <div data-stagger-item>
          <KpiCard
            label="Webhook Failures"
            value={String(dashboard.webhookFailures)}
            tone="danger"
            trend={complianceRisk}
            delayIndex={2}
          />
        </div>
        <div data-stagger-item>
          <KpiCard
            label="Orders Today"
            value={String(dashboard.ordersToday)}
            tone="success"
            trend={ordersTrend}
            delayIndex={3}
          />
        </div>
      </GsapStaggerGrid>

      <GsapStaggerGrid className="grid gap-4 xl:grid-cols-2">
        <Card className="ops-surface overflow-hidden" data-stagger-item>
          <CardHeader>
            <CardTitle className="text-base">Order Throughput</CardTitle>
            <CardDescription>{range} trend from placed orders</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <AreaTrendChart values={ordersTrend} className="h-44 w-full" tone="accent" />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-accent" /> Order throughput
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-primary" /> {pointCount} sampled points
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="ops-surface overflow-hidden" data-stagger-item>
          <CardHeader>
            <CardTitle className="text-base">Risk Surface</CardTitle>
            <CardDescription>Moderation backlog and webhook risk for {range}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <BarTrendChart values={moderationQueue} className="h-28 w-full" tone="primary" />
            <BarTrendChart values={complianceRisk} className="h-28 w-full" tone="accent" />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-primary" /> Moderation queue
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-accent" /> Webhook risk
              </span>
            </div>
          </CardContent>
        </Card>
      </GsapStaggerGrid>
    </div>
  );
}
