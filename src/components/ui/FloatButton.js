"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import Icon from "@/components/Icon";

/**
 * Botão de Ação Flutuante (FAB).
 * Fica fixo no canto inferior direito, visível mesmo ao rolar longas listas,
 * para o utilizador criar rapidamente um novo registo (material, orçamento,
 * fatura, cadastro, etc.) sem ter de voltar ao topo da página.
 *
 * Uso:
 *   <FloatButton href="/estoque/novo" label="Novo Material" icon="add" />
 *   <FloatButton onClick={abrirModal} label="Novo Cadastro" icon="person_add" />
 */
export default function FloatButton({ href, onClick, icon = "add", label, className }) {
  const classes = cn(
    "fixed bottom-6 right-6 z-50",
    "inline-flex items-center gap-2 h-11 rounded-lg px-4",
    "bg-primary text-primary-foreground shadow-sm",
    "hover:bg-primary/90 transition-colors",
    "font-medium text-sm",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
    className
  );

  const inner = (
    <>
      <Icon name={icon} className="text-[18px]" />
      {label && <span>{label}</span>}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-label={label || "Criar novo"}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={classes} aria-label={label || "Criar novo"}>
      {inner}
    </button>
  );
}
