"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Carrossel horizontal com scroll-snap e avanço automático. Sem autoplay
// quando o utilizador interage (hover, foco, toque) ou pede menos movimento.
// O cartão ativo fica maior e os vizinhos diminuem progressivamente, criando
// o efeito de "gráfico de barras" em profundidade.
export default function Carousel({ children, ariaLabel, className, itemClassName }) {
  const trackRef = useRef(null);
  const ativoRef = useRef(0);
  const pausadoRef = useRef(false);
  const [ativo, setAtivo] = useState(0);

  const itens = Children.toArray(children);

  const medir = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const primeiro = el.firstElementChild;
    if (primeiro) {
      // Espaço lateral para que o primeiro e o último cartão consigam ficar
      // centrados no carrossel.
      const margem = Math.max(0, (el.clientWidth - primeiro.offsetWidth) / 2);
      el.style.paddingLeft = `${margem}px`;
      el.style.paddingRight = `${margem}px`;
    }

    const caixa = el.getBoundingClientRect();
    const centro = caixa.left + el.clientWidth / 2;
    let indice = 0;
    let menorDistancia = Infinity;

    [...el.children].forEach((filho, i) => {
      const r = filho.getBoundingClientRect();
      const distancia = Math.abs(r.left + r.width / 2 - centro);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        indice = i;
      }
    });

    ativoRef.current = indice;
    setAtivo((atual) => (atual === indice ? atual : indice));
  }, []);

  const irPara = useCallback((indice) => {
    const el = trackRef.current;
    const filho = el?.children[indice];
    if (!el || !filho) return;
    el.scrollTo({
      left: filho.offsetLeft - (el.clientWidth - filho.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    let frame = 0;
    const aoScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(medir);
    };

    medir();
    el.addEventListener("scroll", aoScroll, { passive: true });
    const observador = new ResizeObserver(medir);
    observador.observe(el);

    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", aoScroll);
      observador.disconnect();
    };
  }, [medir]);

  // Avanço automático, um cartão de cada vez, em ciclo.
  useEffect(() => {
    if (itens.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const id = setInterval(() => {
      if (pausadoRef.current || document.hidden) return;
      irPara((ativoRef.current + 1) % itens.length);
    }, 4200);

    return () => clearInterval(id);
  }, [itens.length, irPara]);

  if (itens.length === 0) return null;

  return (
    <div className={cn("relative", className)}>
      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carrossel"
        aria-label={ariaLabel}
        tabIndex={0}
        onPointerEnter={() => (pausadoRef.current = true)}
        onPointerLeave={() => (pausadoRef.current = false)}
        onPointerDown={() => (pausadoRef.current = true)}
        onFocus={() => (pausadoRef.current = true)}
        onBlur={() => (pausadoRef.current = false)}
        className={cn(
          "landing-carousel flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth py-8 outline-none",
          "focus-visible:ring-[3px] focus-visible:ring-ring/40"
        )}
      >
        {itens.map((item, indice) => {
          const distancia = Math.abs(indice - ativo);
          const lado = indice === ativo ? 0 : Math.sign(indice - ativo);
          const escala =
            distancia === 0 ? 1.08 : Math.max(0.78, 0.94 - (distancia - 1) * 0.06);
          const opacidade =
            distancia === 0 ? 1 : Math.max(0.4, 0.76 - (distancia - 1) * 0.16);
          const deslocamento = Math.min(22, distancia * 9);
          const rotacao = distancia === 0 ? 0 : Math.min(14, 5 + distancia * 3) * lado;

          return (
            <div
              key={item.key}
              className={cn(
                "snap-center shrink-0 transition-[transform,opacity] duration-700 ease-out motion-reduce:transition-none",
                distancia === 0
                  ? "carousel-focus z-10 opacity-100"
                  : "opacity-100",
                itemClassName
              )}
              style={{
                transform: `perspective(1400px) rotateY(${rotacao}deg) translateY(${deslocamento}px) scale(${escala})`,
                opacity: opacidade,
              }}
            >
              {item}
            </div>
          );
        })}
      </div>
    </div>
  );
}
