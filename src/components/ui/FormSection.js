import { cn } from "@/lib/utils";
import Icon from "@/components/Icon";

function FormSection({ title, description, icon, step, children, className }) {
  return (
    <fieldset className={cn("rounded-xl border border-border bg-muted/30 p-4 sm:p-5", className)}>
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-foreground">
          {step ? <span className="text-sm font-semibold">{step}</span> : <Icon name={icon || "label"} className="text-lg" />}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

export { FormSection };