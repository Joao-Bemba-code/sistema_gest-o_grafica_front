"use client";

import { cn } from "@/lib/utils";
import Icon from "@/components/Icon";
import { Button } from "./Button";
import { inputCls } from "@/lib/formClasses";

/**
 * Modelo "ledger" da referência (Delivery Console): um único frame com
 * border e fundo subtil que envolve o cabeçalho da secção (título +
 * subtítulo + botão primário + Filtros), a linha de filtros
 * (campo ▾ contém ▾ pesquisa limpar) e a tabela com cabeçalhos
 * ordenáveis e badges de estado.
 *
 * Usado por todas as páginas de listagem do KAMGEST.
 */

/* ── Frame ─────────────────────────────────────────────────────────── */

export function Ledger({ rotulo, children, className }) {
  return (
    <section
      aria-label={rotulo}
      className={cn("rounded-xl border border-border bg-muted/50 overflow-hidden", className)}
    >
      {children}
    </section>
  );
}

/* ── Cabeçalho da secção ───────────────────────────────────────────── */

export function LedgerHeader({
  titulo,
  subtitulo,
  novo,
  aoNovo,
  onToggleFiltros,
  filtrosAbertos,
  children,
  className,
}) {
  const temAcoes = Boolean(novo || onToggleFiltros || children);
  if (!titulo && !subtitulo && !temAcoes) return null;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 px-4 py-3", className)}>
      <div className="min-w-0">
        {titulo && (
          <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">{titulo}</h2>
        )}
        {subtitulo && (
          <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">{subtitulo}</p>
        )}
      </div>
      {temAcoes && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {children}
          {novo && (
            <Button size="sm" onClick={aoNovo}>
              <Icon name="add" className="text-base" />
              <span className="whitespace-nowrap">{novo}</span>
            </Button>
          )}
          {onToggleFiltros && (
            <button
              type="button"
              onClick={onToggleFiltros}
              aria-expanded={Boolean(filtrosAbertos)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                filtrosAbertos
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : "border-border bg-background text-foreground hover:bg-muted"
              )}
            >
              <Icon name="filter_list" className="text-base" />
              Filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Linha de filtros (campo ▾ contém ▾ pesquisa limpar) ──────────── */

export function FilterRow({
  termo,
  setTermo,
  aoLimpar,
  placeholder = "Pesquisar...",
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5 px-4 py-2.5">
      <input
        value={termo}
        onChange={(e) => setTermo?.(e.target.value)}
        placeholder={placeholder}
        aria-label="Pesquisar"
        className={`${inputCls} basis-40 sm:w-64 sm:basis-auto sm:flex-none`}
      />
      {termo && (
        <button
          type="button"
          onClick={aoLimpar}
          className="inline-flex h-8 items-center rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted-foreground whitespace-nowrap transition-colors hover:bg-muted"
        >
          Limpar
        </button>
      )}
    </div>
  );
}

/* ── Badge de estado (6px, 12px, tom por estado) ──────────────────── */

const TONS = {
  success: "bg-success/15 text-success-ink border-success/25",
  warning: "bg-warning/15 text-warning-ink border-warning/25",
  error: "bg-error/15 text-error-ink border-error/25",
  info: "bg-info/15 text-info-ink border-info/25",
  primary: "bg-primary/15 text-primary border-primary/25",
  neutral: "bg-muted/60 text-muted-foreground border-border",
};

export function StatusBadge({ tom = "neutral", children, className }) {
  return (
    <span
      className={cn(
        "relative inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium",
        TONS[tom] || TONS.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

/* ── Tabela (cabeçalhos ordenáveis + linhas com divisor) ──────────── */

export function LedgerTable({ children, className }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full min-w-[560px] border-collapse text-sm text-foreground", className)}>
        {children}
      </table>
    </div>
  );
}

export function LedgerTh({ children, className, onSort, ativo = false }) {
  if (onSort) {
    return (
      <th className={cn("h-8 border-b border-border bg-muted/40 px-2 first:pl-4 last:pr-4 text-left align-middle text-sm font-medium text-foreground whitespace-nowrap", className)}>
        <button
          type="button"
          onClick={onSort}
          className="inline-flex h-7 -ml-2 items-center gap-1 rounded-lg px-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          {children}
          {ativo && <Icon name="unfold_more" className="text-xs" />}
        </button>
      </th>
    );
  }
  return <th className={cn("h-8 border-b border-border bg-muted/40 px-2 first:pl-4 last:pr-4 text-left align-middle text-sm font-medium text-foreground whitespace-nowrap", className)}>{children}</th>;
}

export function LedgerTr({ children, className, onClick }) {
  return (
    <tr
      onClick={onClick}
      className={cn("border-b border-border last:border-b-0 odd:bg-card/50 even:bg-transparent transition-colors hover:bg-muted/50", onClick && "cursor-pointer", className)}
    >
      {children}
    </tr>
  );
}

export function LedgerTd({ children, className }) {
  return <td className={cn("px-2 py-3 first:pl-4 last:pr-4 align-middle", className)}>{children}</td>;
}

/* ── Célula de identificador (id + meta por baixo) ────────────────── */

export function IdCell({ id, meta, aoAbrir, className }) {
  return (
    <button
      type="button"
      onClick={aoAbrir}
      className={cn("group/ref block max-w-full text-left", aoAbrir && "cursor-pointer", className)}
    >
      <span className="block truncate border-b border-transparent py-0.5 text-xs font-medium text-foreground transition-colors group-hover/ref:border-primary">
        {id}
      </span>
      {meta && <span className="block truncate text-xs text-muted-foreground">{meta}</span>}
    </button>
  );
}

/* ── Estado vazio ─────────────────────────────────────────────────── */

export function LedgerEmpty({ icone = "inbox", children }) {
  return (
    <div className="px-4 py-14 text-center text-muted-foreground">
      <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-muted/60">
        <Icon name={icone} className="text-2xl opacity-50" />
      </span>
      <p className="mx-auto max-w-sm text-sm font-medium text-muted-foreground">{children}</p>
    </div>
  );
}
