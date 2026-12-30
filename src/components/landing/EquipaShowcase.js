"use client";

import { useEffect, useState } from "react";

const INTERVALO = 9000;
const VELOCIDADE_ESCRITA = 28;
const ATRASO_ESCRITA = 650;

// Efeito de máquina de escrever para a citação do membro.
function CitacaoMembro({ texto }) {
  const [visiveis, setVisiveis] = useState(0);

  useEffect(() => {
    if (!texto) return undefined;

    const reduzir =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduzir) {
      setVisiveis(texto.length);
      return undefined;
    }

    let intervalo;
    const arranque = setTimeout(() => {
      intervalo = setInterval(() => {
        setVisiveis((n) => {
          if (n >= texto.length) {
            clearInterval(intervalo);
            return n;
          }
          return n + 1;
        });
      }, VELOCIDADE_ESCRITA);
    }, ATRASO_ESCRITA);

    return () => {
      clearTimeout(arranque);
      clearInterval(intervalo);
    };
  }, [texto]);

  return (
    <blockquote className="relative mt-5 rounded-2xl bg-muted/75 px-5 py-4 text-sm leading-relaxed text-muted-foreground shadow-[0_14px_34px_-24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] sm:min-h-[6.5rem] sm:text-[15px]">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1 font-display text-4xl leading-none text-brand/50"
      >
        &ldquo;
      </span>
      <span className="relative block pl-3">
        {texto.slice(0, visiveis)}
        {visiveis < texto.length && (
          <span
            aria-hidden="true"
            className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-brand-ink"
          />
        )}
      </span>
    </blockquote>
  );
}

export default function EquipaShowcase({ membros, etiqueta }) {
  const total = membros.length;
  const [ativo, setAtivo] = useState(0);

  // Avança sempre sozinho; o temporizador reinicia a cada troca de membro.
  useEffect(() => {
    if (total < 2) return undefined;
    const id = setTimeout(() => setAtivo((i) => (i + 1) % total), INTERVALO);
    return () => clearTimeout(id);
  }, [ativo, total]);

  if (!total) return null;

  const membro = membros[ativo];

  return (
    <div
      className="relative mt-10"
      role="region"
      aria-roledescription="carrossel"
      aria-label={etiqueta}
    >
      <article
        key={membro.nome}
        className="equipa-troca landing-card-sheen relative mx-auto max-w-4xl overflow-hidden rounded-[2.25rem] p-7 shadow-[0_45px_100px_-55px_rgba(0,0,0,0.55)] sm:p-11"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-brand-ink/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="landing-dot-grid pointer-events-none absolute inset-y-0 right-0 hidden w-1/3 opacity-20 sm:block"
        />

        <div className="relative grid items-center gap-7 sm:grid-cols-[auto_1fr] sm:gap-11">
          <div className="relative mx-auto shrink-0 sm:mx-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-4 rounded-full bg-brand/25 blur-2xl"
            />
            <div className="relative rounded-[2.1rem] bg-gradient-to-br from-brand/70 via-brand/20 to-background/40 p-[3px] shadow-[0_28px_60px_-30px_rgba(0,0,0,0.55)]">
              <img
                src={membro.foto}
                alt={`Retrato de ${membro.nome}`}
                width={192}
                height={192}
                loading="lazy"
                decoding="async"
                className="block h-44 w-44 rounded-[2rem] bg-card object-cover sm:h-52 sm:w-52"
              />
            </div>
          </div>

          <div className="min-w-0 text-center sm:text-left">
            <p className="inline-flex rounded-full bg-background/75 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground shadow-sm backdrop-blur-sm">
              {membro.nota}
            </p>
            <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-[2.6rem] sm:leading-[1.05]">
              {membro.nome}
            </p>
            <p className="mt-1.5 text-sm font-medium tracking-wide text-brand-ink sm:text-base">
              {membro.funcao}
            </p>
            {membro.citacao && (
              <CitacaoMembro key={`${membro.nome}-citacao`} texto={membro.citacao} />
            )}
          </div>
        </div>
      </article>

      {total > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          {membros.map((item, indice) => (
            <button
              key={item.nome}
              type="button"
              onClick={() => setAtivo(indice)}
              aria-label={`Ver ${item.nome}`}
              aria-current={indice === ativo ? "true" : undefined}
              className={`h-1.5 rounded-full outline-none transition-all duration-500 focus-visible:ring-[3px] focus-visible:ring-ring/40 ${
                indice === ativo
                  ? "w-8 bg-brand-ink"
                  : "w-1.5 bg-foreground/20 hover:bg-foreground/40"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
