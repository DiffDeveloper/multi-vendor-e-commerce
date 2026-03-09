import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type KpiCardProps = {
  label: string;
  value: string;
  tone?: "default" | "success" | "warning" | "danger";
  trend?: number[];
  delayIndex?: number;
};

function pointsFromTrend(trend: number[]) {
  if (trend.length === 0) {
    return "";
  }

  const max = Math.max(...trend);
  const min = Math.min(...trend);
  const range = max - min || 1;

  return trend
    .map((point, index) => {
      const x = (index / Math.max(trend.length - 1, 1)) * 100;
      const y = 100 - ((point - min) / range) * 100;
      return `${x},${y}`;
    })
    .join(" ");
}

export function KpiCard({
  label,
  value,
  tone = "default",
  trend,
  delayIndex = 0,
}: KpiCardProps) {
  const badgeVariant =
    tone === "success"
      ? "success"
      : tone === "warning"
        ? "warning"
        : tone === "danger"
          ? "danger"
          : "secondary";

  const trendPoints = trend ? pointsFromTrend(trend) : "";

  return (
    <Card
      className="ops-surface panel-reveal overflow-hidden"
      style={{ animationDelay: `${Math.min(delayIndex, 8) * 70}ms` }}
    >
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex items-end justify-between gap-3">
        <p className="font-display text-3xl font-semibold tracking-tight leading-none">
          {value}
        </p>
        <div className="flex items-center gap-2">
          {trendPoints ? (
            <svg viewBox="0 0 100 100" className="h-8 w-16">
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={trendPoints}
                className="text-primary/75"
              />
            </svg>
          ) : null}
          <Badge variant={badgeVariant}>Live</Badge>
        </div>
      </CardContent>
    </Card>
  );
}
