"use client";

import { useState } from "react";
import { LuCheck } from "react-icons/lu";
import { precos } from "@/content/landingPage";
import { cn } from "@/lib/utils";

const formatador = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 });

function kz(valor) {
  return `${formatador.format(valor)} Kz`;
}

export default function PricingSection() {
  const [periodo, setPeriodo] = useState("mensal");
  const anual = periodo === "anual";

  return (
    <div>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-brand-ink">
            {precos.etiqueta}
          </p>
          <h2 className="mt-3 text-balance font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-foreground sm:text-5xl">
            {precos.titulo}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {precos.descricao}
          </p>
        </div>

        <div
          role="group"
          aria-label="Periodicidade do pagamento"
          className="inline-flex shrink-0 items-center rounded-full border border-border bg-muted p-1"
        >
          {[
            { id: "mensal", rotulo: "Mensal" },
            { id: "anual", rotulo: "Anual" },
          ].map((opcao) => (
            <button
              key={opcao.id}
              type="button"
              onClick={() => setPeriodo(opcao.id)}
              aria-pressed={periodo === opcao.id}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                periodo === opcao.id
                  ? "bg-brand text-brand-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opcao.rotulo}
              {opcao.id === "anual" && (
                <span className="rounded-full bg-brand-foreground/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                  2 meses
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {precos.planos.map((plano) => {
          const valor = anual ? plano.precoAnualMensal : plano.precoMensal;
          return (
            <div
              key={plano.nome}
              className={cn(
                "relative flex flex-col rounded-3xl border bg-card/80 p-6 backdrop-blur-sm transition-all duration-300",
                plano.destaque
                  ? "border-brand/40 ring-1 ring-brand/25 shadow-[var(--shadow-card-hover)]"
                  : "border-border hover:border-brand/30"
              )}
            >
              {plano.destaque && (
                <span className="absolute -top-3 left-6 rounded-full bg-brand px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-brand-foreground">
                  Mais escolhido
                </span>
              )}

              <h3 className="font-display text-lg font-semibold tracking-[-0.02em] text-foreground">
                {plano.nome}
              </h3>
              <p className="mt-2 min-h-10 text-sm leading-relaxed text-muted-foreground">
                {plano.resumo}
              </p>

              <div className="mt-6 flex items-baseline gap-1.5">
                {valor == null ? (
                  <span className="font-display text-2xl font-semibold tracking-[-0.03em] text-foreground">
                    Sob consulta
                  </span>
                ) : (
                  <>
                    <span className="font-display text-3xl font-semibold tracking-[-0.035em] text-foreground">
                      {kz(valor)}
                    </span>
                    <span className="text-sm text-muted-foreground">/mês</span>
                  </>
                )}
              </div>
              <p className="mt-1 h-5 text-xs text-muted-foreground">
                {valor != null && anual ? "cobrado anualmente" : ""}
              </p>

              <a
                href={plano.href}
                className={cn(
                  "mt-5 inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  plano.destaque
                    ? "bg-brand text-brand-foreground hover:bg-brand/90"
                    : "border border-border text-foreground hover:bg-muted"
                )}
              >
                {plano.cta}
              </a>

              <ul className="mt-6 space-y-2.5 border-t border-border pt-5">
                {plano.itens.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <LuCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {precos.garantias.map((item) => (
            <li key={item} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <LuCheck className="h-3.5 w-3.5 text-brand-ink" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{precos.nota}</p>
      </div>
    </div>
  );
}
