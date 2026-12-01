import { cn } from "@/lib/utils";

function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[14px] border border-border bg-card bg-clip-padding text-card-foreground shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(14px-1px)] before:shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:after:pointer-events-none dark:after:absolute dark:after:inset-0 dark:after:rounded-[calc(14px-1px)] dark:after:shadow-[inset_0_1px_rgba(255,255,255,0.06)]",
        className
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 p-4", className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }) {
  return (
    <h3
      className={cn("text-sm font-semibold leading-none tracking-tight text-foreground", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }) {
  return (
    <p
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }) {
  return (
    <div className={cn("p-4 pt-0", className)} {...props} />
  );
}

function CardFooter({ className, ...props }) {
  return (
    <div
      className={cn(
        "flex items-center p-4 pt-0",
        className
      )}
      {...props}
    />
  );
}

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };