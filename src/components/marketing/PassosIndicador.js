"use client";

import Icon from "@/components/Icon";

// Cabeçalho de passos (1, 2, 3) dos formulários de registo de Marketing, no
// mesmo modelo do registo do Comercial. Cada passo é clicável para saltar
// directamente para os campos desse passo.
export default function PassosIndicador({ titulos = [], passo = 1, setPasso }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Passos do registo">
      {titulos.map((titulo, i) => {
        const n = i + 1;
        const activo = n === passo;
        const feito = n < passo;
        return (
          <li key={n} className="flex flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => setPasso && setPasso(n)}
              aria-current={activo ? "step" : undefined}
              className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition-colors ${
                activo
                  ? "border-primary bg-primary/10 text-primary"
                  : feito
                    ? "border-border bg-muted/40 text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted/40"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                  activo
                    ? "bg-primary text-primary-foreground"
                    : feito
                      ? "bg-success/20 text-success-ink"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {feito ? <Icon name="check" className="text-sm" /> : n}
              </span>
              <span className="hidden text-[11px] font-medium leading-tight sm:block">{titulo}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
