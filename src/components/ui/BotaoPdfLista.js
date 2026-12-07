"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import { buscarOrganizacao } from "@/services/configuracoes";
import { exportarRelatorioPDF } from "@/lib/relatoriosExport";

// Exportação em PDF das listas do Comercial: usa os registos que já estão
// visíveis na aba (portanto, com os filtros aplicados) e o modelo de marca
// dos restantes relatórios.
export default function BotaoPdfLista({
  titulo,
  resumo = [],
  cabecalhos = [],
  linhas = [],
  className = "",
}) {
  const { addToast } = useToast();
  const [aGerar, setAGerar] = useState(false);

  const exportar = async () => {
    if (aGerar) return;
    setAGerar(true);
    try {
      const org = (await buscarOrganizacao().catch(() => null)) || {};
      await exportarRelatorioPDF({ titulo, org, resumo, cabecalhos, linhas });
      addToast("PDF gerado com os registos filtrados", "success");
    } catch {
      addToast("Erro ao gerar o PDF", "error");
    } finally {
      setAGerar(false);
    }
  };

  return (
    <button
      type="button"
      onClick={exportar}
      disabled={aGerar}
      className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60 disabled:opacity-60 ${className}`}
    >
      <Icon name="picture_as_pdf" className="text-base" /> {aGerar ? "A gerar…" : "PDF"}
    </button>
  );
}
