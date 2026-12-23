"use client";

import { useState } from "react";
import { LuArrowRight, LuCheck } from "react-icons/lu";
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
          className="inline-flex shrink-0 items-center self-start rounded-full border border-border bg-muted p-1 sm:self-auto"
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

      <div className="mt-12 grid items-stretch gap-4 lg:grid-cols-3 lg:gap-5">
        {precos.planos.map((plano) => {
          const valor = anual ? plano.precoAnualMensal : plano.precoMensal;
          const poupanca =
            anual && plano.precoMensal != null && plano.precoAnualMensal != null
              ? (plano.precoMensal - plano.precoAnualMensal) * 12
              : null;

          return (
            <div
              key={plano.nome}
              className={cn(
                "group relative flex flex-col overflow-hidden rounded-[1.75rem] border p-6 backdrop-blur-sm transition-all duration-300 sm:p-7",
                plano.destaque
                  ? "landing-card-sheen border-brand/50 shadow-[var(--shadow-card-hover)] ring-1 ring-brand/25 lg:-translate-y-2"
                  : "border-border bg-card/80 hover:-translate-y-1 hover:border-brand/40 hover:shadow-[var(--shadow-card-hover)]"
              )}
            >
              {plano.destaque && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-brand/20 blur-3xl"
                  />
                  <span className="relative mb-4 inline-flex w-fit rounded-full bg-brand px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-brand-foreground">
                    Mais escolhido
                  </span>
                </>
              )}

              <h3 className="relative font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                {plano.nome}
              </h3>
              <p className="relative mt-2 min-h-10 text-sm leading-relaxed text-muted-foreground">
                {plano.resumo}
              </p>

              <div className="relative mt-6 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                {valor == null ? (
                  <span className="font-display text-[1.7rem] font-semibold tracking-[-0.03em] text-foreground">
                    Sob consulta
                  </span>
                ) : (
                  <>
                    <span className="font-display text-4xl font-semibold tracking-[-0.04em] text-foreground">
                      {kz(valor)}
                    </span>
                    <span className="text-sm text-muted-foreground">/mês</span>
                  </>
                )}
              </div>
              <p className="relative mt-1.5 min-h-6 text-xs text-muted-foreground">
                {valor != null && anual ? (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    cobrado anualmente
                    {poupanca != null && poupanca > 0 && (
                      <span className="rounded-full bg-brand-subtle px-2 py-0.5 font-medium text-brand-ink">
                        poupa {kz(poupanca)}/ano
                      </span>
                    )}
                  </span>
                ) : null}
              </p>

              <a
                href={plano.href}
                className={cn(
                  "relative mt-5 inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  plano.destaque
                    ? "bg-brand text-brand-foreground shadow-[0_12px_30px_-12px_color-mix(in_oklab,var(--brand)_75%,transparent)] hover:-translate-y-0.5 hover:bg-brand/90"
                    : "border border-border bg-background/60 text-foreground hover:border-brand/40 hover:bg-muted"
                )}
              >
                {plano.cta}
                <LuArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>

              <ul className="relative mt-6 space-y-3 border-t border-border pt-5">
                {plano.itens.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-ink">
                      <LuCheck className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-border bg-muted/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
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
