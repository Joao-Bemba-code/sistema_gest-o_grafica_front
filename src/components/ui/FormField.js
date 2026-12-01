import { cn } from "@/lib/utils";

function FormField({ label, obrigatorio, error, hint, children, full, className }) {
  return (
    <label className={cn("flex flex-col gap-1.5", full && "sm:col-span-2", className)}>
      {label && (
        <span className="text-sm font-medium text-foreground">
          {label}
          {obrigatorio && <span className="text-destructive ml-0.5" aria-hidden="true">*</span>}
        </span>
      )}
      {children}
      {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
      {error && <p className="text-sm font-normal text-destructive">{error}</p>}
    </label>
  );
}

export { FormField };