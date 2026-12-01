// ─────────────────────────────────────────────────────────────
// components/Modal.js
// Formulários abrem como painel lateral direito (padrão Delivery Console).
// Use `centralizado` para diálogos curtos (confirmações, por exemplo).
// z-[60] mantém o rodapé acima do FloatButton (z-50).
// ─────────────────────────────────────────────────────────────
"use client";

import { useEffect, useId, useRef } from "react";
import Icon from "@/components/Icon";
import { cn } from "@/lib/utils";

export default function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  size = "md",
  footer,
  children,
  dragPos,
  dragging = false,
  onHeaderMouseDown,
  centralizado = false,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const closeRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") { onClose?.(); return; }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focaveis = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focaveis.length) return;
      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primeiro.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  // Painel lateral estilo Vercel: largura consistente entre formulários.
  const largura =
    size === "sm" ? "w-[calc(100vw-1rem)] max-w-[32rem] sm:w-[min(32rem,calc(100vw-2rem))]" :
    size === "full" ? "w-[calc(100vw-1rem)] max-w-[60rem] sm:w-[min(60rem,calc(100vw-2rem))]" :
    "w-[calc(100vw-1rem)] max-w-[40rem] sm:w-[min(40rem,calc(100vw-2rem))]";

  const maxW =
    size === "sm" ? "max-w-md" :
    size === "lg" ? "max-w-2xl" :
    size === "xl" ? "max-w-4xl" :
    size === "2xl" ? "max-w-5xl" :
    size === "full" ? "max-w-6xl" :
    "max-w-lg";

  const arrastavel = Boolean(onHeaderMouseDown);
  const emPainel = !arrastavel && !centralizado;
  const x = dragPos?.x || 0;
  const y = dragPos?.y || 0;

  return (
    <div
      className="fixed inset-0 z-[60]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
    >
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-[2px] sm:bg-black/25"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          "fixed inset-0 z-10 pointer-events-none",
          !emPainel && "flex items-center justify-center p-4"
        )}
      >
        <div
          ref={panelRef}
          className={cn(
            "pointer-events-auto flex flex-col gap-0 overflow-hidden outline-none",
            emPainel
              ? cn(
                  "sheet-in absolute inset-y-2 right-2 z-50 h-[calc(100svh-1rem)] rounded-xl border border-border bg-popover shadow-[var(--shadow-modal)] ring-1 ring-foreground/5 sm:inset-y-4 sm:right-4 sm:h-[calc(100svh-2rem)] sm:rounded-2xl",
                  largura
                )
              : cn(
                  "max-h-[calc(100dvh-2rem)] rounded-[14px] border border-border bg-background shadow-[var(--shadow-modal)]",
                  arrastavel ? `absolute left-1/2 top-1/2 w-[calc(100%-2rem)] ${maxW}` : `w-full ${maxW}`,
                  dragging && "select-none"
                )
          )}
          style={
            arrastavel
              ? {
                  transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
                  transition: dragging ? "none" : "transform 0.15s ease-out",
                }
              : undefined
          }
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col flex-1 min-h-0">
            <div
              onMouseDown={onHeaderMouseDown}
              className={cn(
                "relative flex shrink-0 items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-6 sm:py-4",
                arrastavel && (dragging ? "cursor-grabbing" : "cursor-grab")
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                {icon && (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground sm:h-9 sm:w-9">
                    <Icon name={icon} className="text-base" />
                  </span>
                )}
                <div className="min-w-0">
                  <h3 id={titleId} className="text-sm font-semibold leading-5 tracking-tight text-foreground sm:text-base sm:leading-6">
                    {title}
                  </h3>
                  {description && (
                    <p id={descriptionId} className="text-xs text-muted-foreground">{description}</p>
                  )}
                </div>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                onMouseDown={(e) => e.stopPropagation()}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:h-8 sm:w-8 -mr-1 -mt-0.5"
                aria-label="Fechar"
              >
                <Icon name="close" className="text-base" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 custom-scrollbar sm:px-6 sm:py-6">{children}</div>

            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/60 px-4 py-3 sm:px-6 sm:py-4">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
