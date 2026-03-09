import { useId } from "react";

type ChartTone = "primary" | "accent";

type AreaTrendChartProps = {
  values: number[];
  tone?: ChartTone;
  className?: string;
};

type BarTrendChartProps = {
  values: number[];
  tone?: ChartTone;
  className?: string;
};

function chartColor(tone: ChartTone) {
  return tone === "accent" ? "hsl(var(--accent))" : "hsl(var(--primary))";
}

function buildPoints(values: number[]) {
  if (values.length === 0) {
    return [] as Array<{ x: number; y: number }>;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  return values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * 100;
    const y = 92 - ((value - min) / range) * 76;
    return { x, y };
  });
}

export function AreaTrendChart({
  values,
  tone = "primary",
  className,
}: AreaTrendChartProps) {
  const gradientId = useId();
  const points = buildPoints(values);
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  if (points.length === 0) {
    return <div className={className} />;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const area = `M ${first?.x ?? 0},92 L ${line} L ${last?.x ?? 100},92 Z`;

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={chartColor(tone)} stopOpacity="0.5" />
          <stop offset="100%" stopColor={chartColor(tone)} stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <g>
        <line
          x1="0"
          x2="100"
          y1="92"
          y2="92"
          stroke="hsl(var(--border))"
          strokeWidth="1"
        />
        <line
          x1="0"
          x2="100"
          y1="68"
          y2="68"
          stroke="hsl(var(--border) / 0.6)"
          strokeWidth="1"
        />
        <line
          x1="0"
          x2="100"
          y1="44"
          y2="44"
          stroke="hsl(var(--border) / 0.5)"
          strokeWidth="1"
        />
      </g>
      <path d={area} fill={`url(#${gradientId})`} />
      <polyline
        fill="none"
        stroke={chartColor(tone)}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={line}
      />
    </svg>
  );
}

export function BarTrendChart({
  values,
  tone = "accent",
  className,
}: BarTrendChartProps) {
  if (values.length === 0) {
    return <div className={className} />;
  }

  const max = Math.max(...values) || 1;
  const width = 100 / values.length;

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <line
        x1="0"
        x2="100"
        y1="92"
        y2="92"
        stroke="hsl(var(--border))"
        strokeWidth="1"
      />
      {values.map((value, index) => {
        const h = (value / max) * 74;
        const x = index * width + width * 0.18;
        const y = 92 - h;
        return (
          <rect
            key={`${index}-${value}`}
            x={x}
            y={y}
            width={width * 0.64}
            height={h}
            rx="1.8"
            fill={chartColor(tone)}
            opacity={0.25 + (value / max) * 0.75}
          />
        );
      })}
    </svg>
  );
}
