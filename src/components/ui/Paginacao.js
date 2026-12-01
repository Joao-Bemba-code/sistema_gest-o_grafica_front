"use client";

import { useMemo, useState } from "react";
import Icon from "@/components/Icon";

const TAMANHOS = [10, 25, 50, 100];

/**
 * Paginação para listas longas.
 * A posição é derivada; quando a lista muda (filtro/pesquisa) ou o tamanho muda,
 * volta para a primeira página válida.
 */
export function usePaginacao({ items = [], tamanhoInicial = 10 }) {
  const [tamanho, setTamanho] = useState(tamanhoInicial);
  const [nav, setNav] = useState(null);

  const total = items.length;
  const totalPaginas = Math.max(1, Math.ceil(total / tamanho));
  const token = `${total}:${tamanho}`;

  const pagina = Math.min(nav && nav.token === token ? nav.pagina : 1, totalPaginas);

  const setPagina = (p) => {
    const alvo = typeof p === "function" ? p(pagina) : p;
    setNav({ token, pagina: Math.min(Math.max(1, alvo), totalPaginas) });
  };

  const visiveis = useMemo(
    () => items.slice((pagina - 1) * tamanho, pagina * tamanho),
    [items, pagina, tamanho]
  );

  return {
    visiveis,
    pagina,
    setPagina,
    tamanho,
    setTamanho,
    totalPaginas,
    total,
    de: total === 0 ? 0 : (pagina - 1) * tamanho + 1,
    ate: Math.min(pagina * tamanho, total),
  };
}

export default function Paginacao({ pagina, setPagina, totalPaginas, total, de, ate, tamanho, setTamanho, label = "registos" }) {
  if (total === 0) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-3 px-4 py-3 sm:flex-row">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Linhas por página</span>
        <select
          value={tamanho}
          onChange={(e) => setTamanho(Number(e.target.value))}
          className="h-8 rounded-lg border border-input bg-background px-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-label={`Linhas por página (${label})`}
        >
          {TAMANHOS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground tabular-nums">
          <span className="font-medium text-foreground">{de}</span> - <span className="font-medium text-foreground">{ate}</span> de <span className="font-medium text-foreground">{total}</span>
        </span>
        {totalPaginas > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              disabled={pagina === 1}
              aria-label="Página anterior"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
            >
              <Icon name="chevron_left" className="text-base" />
            </button>
            <button
              type="button"
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              disabled={pagina === totalPaginas}
              aria-label="Página seguinte"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40 disabled:pointer-events-none"
            >
              <Icon name="chevron_right" className="text-base" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}