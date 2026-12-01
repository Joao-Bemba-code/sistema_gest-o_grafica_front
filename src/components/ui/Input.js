import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/formClasses";

const Input = forwardRef(function Input(
  { className, type, icon, ...props },
  ref
) {
  return (
    <div className="relative">
      {icon && (
        <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
          <Icon name={icon} className="text-base" />
        </div>
      )}
      <input
        type={type}
        className={cn(
          inputCls,
          icon && "pl-8",
          className
        )}
        ref={ref}
        {...props}
      />
    </div>
  );
});

const Select = forwardRef(function Select(
  { className, children, ...props },
  ref
) {
  return (
    <select
      className={cn(
        inputCls,
        className
      )}
      ref={ref}
      {...props}
    >
      {children}
    </select>
  );
});

export { Input, Select };
