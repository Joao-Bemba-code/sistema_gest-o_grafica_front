"use client";

import { forwardRef, useId, useState } from "react";
import { cn } from "@/lib/utils";
import Icon from "@/components/Icon";
import { maskValue } from "@/lib/masks";
import { inputCls, textareaCls } from "@/lib/formClasses";

const STATE_META = {
  error: { icon: "error", text: "text-destructive", border: "border-destructive focus-visible:ring-destructive/20" },
  success: { icon: "check_circle", text: "text-success-ink", border: "border-success/60 focus-visible:ring-success/20" },
  warning: { icon: "warning", text: "text-warning-ink", border: "border-warning/60 focus-visible:ring-warning/20" },
};

const TextField = forwardRef(function TextField(
  {
    className,
    label,
    required,
    placeholder,
    value = "",
    onChange,
    onFocus,
    onBlur,
    state = "default",
    message,
    helper,
    mask,
    icon,
    endIcon,
    multiline,
    rows = 4,
    id: idProp,
    ...props
  },
  ref
) {
  const [focused, setFocused] = useState(false);
  const generatedId = useId();
  const id = idProp || generatedId;
  const messageId = `${id}-message`;
  const helperId = `${id}-helper`;
  const hasValue = Boolean(value && String(value).length);
  const isError = state === "error";
  const meta = STATE_META[state];
  const showStatusIcon = meta && hasValue;
  const describeBy = isError ? (message ? messageId : undefined) : (state === "success" && hasValue && message) ? messageId : helper ? helperId : undefined;

  const handleChange = (e) => {
    if (mask) e.target.value = maskValue(e.target.value, mask);
    onChange?.(e);
  };

  const controlClass = cn(
    multiline ? textareaCls : inputCls,
    icon && "pl-9",
    (showStatusIcon || endIcon) && "pr-9",
    meta?.border,
    className
  );

  const commonProps = {
    id,
    value,
    placeholder,
    onChange: handleChange,
    onFocus: (e) => { setFocused(true); onFocus?.(e); },
    onBlur: (e) => { setFocused(false); onBlur?.(e); },
    "aria-describedby": describeBy,
    "aria-invalid": isError || undefined,
    className: controlClass,
  };

  return (
    <div className="w-full space-y-1">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium leading-none text-foreground">
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </label>
      )}

      <div className="relative">
        {icon && (
          <span className={cn("pointer-events-none absolute left-3 text-muted-foreground", multiline ? "top-2.5" : "top-1/2 -translate-y-1/2")}>
            <Icon name={icon} className="text-base" />
          </span>
        )}

        {multiline ? <textarea ref={ref} rows={rows} {...commonProps} {...props} /> : <input ref={ref} {...commonProps} {...props} />}

        {showStatusIcon && (
          <span className={cn("pointer-events-none absolute right-3", meta.text, multiline ? "top-2.5" : "top-1/2 -translate-y-1/2")}>
            <Icon name={meta.icon} className="text-base" />
          </span>
        )}
        {endIcon && !showStatusIcon && (
          <span className={cn("pointer-events-none absolute right-3 text-muted-foreground", multiline ? "top-2.5" : "top-1/2 -translate-y-1/2")}>
            <Icon name={endIcon} className="text-base" />
          </span>
        )}
      </div>

      {isError && message && <p id={messageId} role="alert" className="text-sm font-normal text-destructive">{message}</p>}
      {state === "warning" && !isError && message && <p id={messageId} className="text-sm font-normal text-warning-ink">{message}</p>}
      {state === "success" && hasValue && !isError && <p id={messageId} className="text-sm font-normal text-success-ink">{message || "Tudo certo"}</p>}
      {focused && !isError && helper && !(state === "success" && hasValue) && <p id={helperId} className="text-sm text-muted-foreground">{helper}</p>}
    </div>
  );
});

export { TextField };