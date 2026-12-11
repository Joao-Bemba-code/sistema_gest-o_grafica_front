"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LuArrowRight, LuMenu, LuMoon, LuSun, LuX } from "react-icons/lu";
import { marca, navegacao } from "@/content/landingPage";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

export default function LandingNav() {
  const { dark, toggleTheme } = useTheme();
  const [aberto, setAberto] = useState(false);
  const [rolado, setRolado] = useState(false);
  const botaoRef = useRef(null);

  useEffect(() => {
    const aoRolar = () => setRolado(window.scrollY > 8);
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    if (!aberto) return undefined;
    const aoTeclar = (e) => {
      if (e.key === "Escape") {
        setAberto(false);
        botaoRef.current?.focus();
      }
    };
    document.addEventListener("keydown", aoTeclar);
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = overflowAnterior;
    };
  }, [aberto]);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <div
        className={cn(
          "mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 rounded-full border px-2.5 backdrop-blur-xl transition-all duration-300 sm:px-3",
          rolado
            ? "border-border bg-background/90 shadow-[var(--shadow-dropdown)]"
            : "border-border/70 bg-background/70"
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-label={`${marca.nome} — início`}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground">
            K
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-[15px] font-semibold tracking-tight text-foreground">
              {marca.nome}
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:inline">
              gráfica
            </span>
          </span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-0.5 lg:flex">
          {navegacao.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {item.rotulo}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {dark ? <LuSun className="h-4 w-4" /> : <LuMoon className="h-4 w-4" />}
          </button>
          <Link
            href="/login"
            className="rounded-full px-3 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Entrar
          </Link>
          <a
            href="#contacto"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Pedir demonstração
            <LuArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <button
          ref={botaoRef}
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-controls="menu-landing"
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 md:hidden"
        >
          {aberto ? <LuX className="h-5 w-5" /> : <LuMenu className="h-5 w-5" />}
        </button>
      </div>

      {aberto && (
        <div
          id="menu-landing"
          className="mx-auto mt-2 max-w-6xl overflow-hidden rounded-3xl border border-border bg-background/95 p-3 shadow-[var(--shadow-dropdown)] backdrop-blur-xl md:hidden"
        >
          <nav aria-label="Principal (móvel)" className="flex flex-col">
            {navegacao.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setAberto(false)}
                className="rounded-xl px-3 py-3 text-sm text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {item.rotulo}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {dark ? <LuSun className="h-4 w-4" /> : <LuMoon className="h-4 w-4" />}
              {dark ? "Tema claro" : "Tema escuro"}
            </button>
            <Link
              href="/login"
              onClick={() => setAberto(false)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Entrar
            </Link>
            <a
              href="#contacto"
              onClick={() => setAberto(false)}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Pedir demonstração
              <LuArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
