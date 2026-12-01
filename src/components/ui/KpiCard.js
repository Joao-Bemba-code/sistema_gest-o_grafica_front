import Icon from "@/components/Icon";
import { cn } from "@/lib/utils";

const VARIANTS = {
  primary: { icon: "bg-primary/10 text-primary", bar: "bg-primary" },
  success: { icon: "bg-success/10 text-success", bar: "bg-success" },
  info: { icon: "bg-info/10 text-info", bar: "bg-info" },
  secondary: { icon: "bg-muted text-muted-foreground", bar: "bg-muted-foreground" },
  error: { icon: "bg-error/10 text-error", bar: "bg-error" },
  warning: { icon: "bg-warning/10 text-warning", bar: "bg-warning" },
};

export default function KpiCard({ icon, label, value, unit, badge, barPct, iconVariant = "primary", className, onClick, active, children }) {
  const v = VARIANTS[iconVariant] || VARIANTS.primary;
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={onClick ? !!active : undefined}
      className={cn(
        "relative w-full rounded-[14px] border border-border bg-card bg-clip-padding p-4 text-left shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(14px-1px)] before:shadow-[0_1px_2px_rgba(0,0,0,0.05)]",
        onClick && "cursor-pointer transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        active && "border-primary/40 ring-[3px] ring-ring/30",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
            <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">{value}</span>
            {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
          </div>
          {badge && <p className="mt-1 text-xs text-muted-foreground">{badge}</p>}
        </div>
        {icon && (
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60", v.icon)}>
            <Icon name={icon} className="text-[18px]" />
          </span>
        )}
      </div>
      {barPct !== undefined && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className={cn("h-full rounded-full", v.bar)} style={{ width: `${Math.max(0, Math.min(100, barPct))}%` }} />
        </div>
      )}
      {children}
    </Wrapper>
  );
}