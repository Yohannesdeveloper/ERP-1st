import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "green" | "accent" | "red" | "blue" | "rainbow";

const toneStyles: Record<Tone, string> = {
  green: "text-success",
  accent: "text-gradient-sunset",
  red: "text-destructive",
  blue: "text-info",
  rainbow: "text-gradient",
};

// For icon background colors
const iconBgStyles: Record<Tone, string> = {
  green: "bg-success/20 text-success",
  accent: "bg-accent/20 text-accent",
  red: "bg-destructive/20 text-destructive",
  blue: "bg-info/20 text-info",
  rainbow: "neu-rainbow text-white",
};

function Sparkline({ data, tone }: { data: number[]; tone: Tone }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 100;
    const y = 30 - ((value - min) / span) * 24;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = `M ${points.join(" L ")}`;
  const area = `${line} L 100,32 L 0,32 Z`;

  const sparkColor = tone === "rainbow" ? "#ffffff" : tone === "accent" ? "#ff6b8a" : tone === "green" ? "#37d67a" : tone === "red" ? "#ff4757" : tone === "blue" ? "#5a4a7a" : "currentColor";

  return (
    <svg
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className="h-8 w-24"
      aria-hidden="true"
    >
      <path d={area} fill={sparkColor} fillOpacity={tone === "rainbow" ? 0.2 : 0.1} />
      <path
        d={line}
        fill="none"
        stroke={sparkColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface MetricCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: Tone;
  delta?: string;
  direction?: "up" | "down";
  deltaLabel?: string;
  sparkline?: number[];
  footnote?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function MetricCard({
  label,
  value,
  icon: Icon,
  tone = "green",
  delta,
  direction,
  deltaLabel,
  sparkline,
  footnote,
  className,
  style,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl neu neu-hover-lift p-5",
        tone === "rainbow" ? "neu-glow" : "",
        className
      )}
      style={style}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium tracking-wide text-muted-foreground">{label}</p>
          <p className={cn("num mt-2 truncate text-[clamp(1.35rem,2vw,1.85rem)] leading-none font-semibold", tone === "rainbow" ? "text-gradient" : "text-foreground")}>
            {value}
          </p>
        </div>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl transition-all duration-300 group-hover:scale-110 group-hover:shadow-md",
            iconBgStyles[tone]
          )}
        >
          <Icon className={cn("size-4", tone === "rainbow" ? "text-white" : "")} strokeWidth={1.9} aria-hidden="true" />
        </span>
      </div>
      <div className="flex min-h-6 items-end justify-between gap-2">
        {delta ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-semibold",
                direction === "down"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-success/12 text-success"
              )}
            >
              {direction === "down" ? (
                <ArrowDownRight className="size-3" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="size-3" aria-hidden="true" />
              )}
              {delta}
            </span>
            {deltaLabel && <span className="text-muted-foreground">{deltaLabel}</span>}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">{footnote ?? "\u00a0"}</span>
        )}
        {sparkline && <Sparkline data={sparkline} tone={tone} />}
      </div>
    </div>
  );
}
