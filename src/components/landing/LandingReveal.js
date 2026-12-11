"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// Entrada suave quando o bloco aparece no ecrã. Trabalha só com atributos do
// DOM (sem setState no efeito) para não provocar renders extra. Tem um
// verificador de scroll como rede de segurança: se o utilizador saltar vários
// ecrãs de uma vez, o IntersectionObserver pode não chegar a ver o bloco e o
// conteúdo ficaria escondido.
export default function LandingReveal({
  as: Tag = "div",
  delay = 0,
  className,
  children,
  ...props
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const reduzir =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduzir || typeof IntersectionObserver === "undefined") {
      el.dataset.visible = "true";
      return undefined;
    }

    let ativo = true;
    let observador;

    const revelar = () => {
      if (!ativo) return;
      ativo = false;
      el.dataset.visible = "true";
      observador?.disconnect();
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
    };

    const aoRolar = () => {
      const rect = el.getBoundingClientRect();
      // Basta o topo ter passado a linha de entrada: assim os blocos que um
      // salto de scroll atravessou sem o observer os ver também aparecem.
      if (rect.top < window.innerHeight * 0.92) revelar();
    };

    observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            revelar();
            return;
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    observador.observe(el);
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar, { passive: true });
    aoRolar();

    return () => {
      ativo = false;
      observador.disconnect();
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
    };
  }, []);

  return (
    <Tag
      ref={ref}
      data-visible="false"
      style={{ "--reveal-delay": `${delay}ms` }}
      className={cn("landing-reveal", className)}
      {...props}
    >
      {children}
    </Tag>
  );
}
