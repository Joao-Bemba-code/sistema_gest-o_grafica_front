"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import { listarFaturas } from "@/services/faturacao";
import { listarMovimentos } from "@/services/tesouraria";
import { buscarOrganizacao } from "@/services/configuracoes";
import {
  gerarPlanoContasPdf,
  gerarContasReceberPdf,
  gerarContasPagarPdf,
  gerarApuramentoFiscalPdf,
  gerarOrcamentoDesviosPdf,
  gerarDrePdf,
} from "@/lib/financasPdf";

const FICHAS = [
  { id: "f01", label: "01 Plano de Contas", gerar: ({ empresa }) => gerarPlanoContasPdf(empresa) },
  { id: "f02", label: "02 Contas a Receber", gerar: ({ faturas, empresa }) => gerarContasReceberPdf(faturas, empresa) },
  { id: "f03", label: "03 Contas a Pagar", gerar: ({ movimentos, empresa }) => gerarContasPagarPdf(movimentos, empresa) },
  { id: "f04", label: "04 Apuramento Fiscal", gerar: ({ faturas, empresa }) => gerarApuramentoFiscalPdf(faturas, empresa) },
  { id: "f05", label: "05 Orçamento e Desvios", gerar: ({ movimentos, empresa }) => gerarOrcamentoDesviosPdf(movimentos, empresa) },
  { id: "f06", label: "06 DRE por Unidade", gerar: ({ faturas, movimentos, empresa }) => gerarDrePdf(faturas, movimentos, empresa) },
];

function listaDe(dados) {
  if (Array.isArray(dados)) return dados;
  return Array.isArray(dados?.data) ? dados.data : [];
}

export default function FichasFinancasBar() {
  const { addToast } = useToast();
  const [aGerar, setAGerar] = useState("");

  const gerar = async (ficha) => {
    if (aGerar) return;
    setAGerar(ficha.id);
    try {
      const [faturas, movimentos, empresa] = await Promise.all([
        listarFaturas().catch(() => []),
        listarMovimentos().catch(() => []),
        buscarOrganizacao().catch(() => null),
      ]);
      await ficha.gerar({
        faturas: listaDe(faturas),
        movimentos: listaDe(movimentos),
        empresa: empresa || {},
      });
    } catch (err) {
      addToast?.(err?.message || "Erro ao gerar a ficha de finanças", "error");
    } finally {
      setAGerar("");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {FICHAS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => gerar(f)}
          disabled={Boolean(aGerar)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60 disabled:pointer-events-none disabled:opacity-50"
        >
          <Icon name="picture_as_pdf" className="text-base text-muted-foreground" />
          {aGerar === f.id ? "A gerar…" : f.label}
        </button>
      ))}
    </div>
  );
}
