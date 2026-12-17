import { cn } from "@/lib/utils";

type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const tones: Record<StatusTone, string> = {
  success: "border-success/25 bg-success/10 text-success",
  warning: "border-warning/25 bg-warning/10 text-warning",
  danger: "border-destructive/25 bg-destructive/10 text-destructive",
  info: "border-info/25 bg-info/10 text-info",
  neutral: "text-muted-foreground",
};

function normalize(value: string): StatusTone {
  const v = value.toLowerCase();
  if (["paid", "active", "completed", "approved", "received", "available"].some((x) => v.includes(x))) return "success";
  if (["pending", "partial", "draft", "low", "processing"].some((x) => v.includes(x))) return "warning";
  if (["overdue", "cancelled", "rejected", "inactive", "out"].some((x) => v.includes(x))) return "danger";
  if (["sent", "shipped", "posted"].some((x) => v.includes(x))) return "info";
  return "neutral";
}

export function StatusPill({
  status,
  tone,
  className,
}: {
  status: string;
  tone?: StatusTone;
  className?: string;
}) {
  const resolved = tone ?? normalize(status);
  return (
    <span
      className={cn(
        "neu-inset-sm inline-flex items-center gap-1.5 rounded-lg border-0 px-2.5 py-1 transition-all duration-300 hover:scale-105 text-[11px] font-semibold whitespace-nowrap",
        tones[resolved],
        className
      )}
    >
      <span className="relative inline-flex size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
