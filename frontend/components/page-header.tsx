import { cn } from "@/lib/utils";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("enter relative", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-accent-dark dark:text-accent-light">
              <span className="h-px w-5 bg-current" aria-hidden="true" />
              <span>{eyebrow}</span>
            </div>
          )}
          <h1 className="text-[clamp(1.75rem,3vw,2.35rem)] leading-[1.08] font-semibold text-gradient-sunset">
            {title}
          </h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
          {meta && <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">{meta}</div>}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {actions}
          </div>
        )}
      </div>
      <div className="accent-rule mt-6" aria-hidden="true" />
    </div>
  );
}
