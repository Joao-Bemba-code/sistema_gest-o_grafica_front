"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { useToast } from "@/components/Toast";
import { listarFaturas } from "@/services/faturacao";
import { listarMovimentos } from "@/services/tesouraria";
import { listarContas } from "@/services/contasBancarias";
import { buscarOrganizacao } from "@/services/configuracoes";
import {
  gerarPosicaoTesourariaPdf,
  gerarRecebimentoTesourariaPdf,
  gerarOrdemPagamentoPdf,
  gerarReconciliacaoBancariaPdf,
  gerarFundoCaixaPdf,
  gerarFluxoCaixaPdf,
} from "@/lib/tesourariaFichasPdf";

const FICHAS = [
  { id: "f01", label: "01 Contas e Caixa", gerar: ({ contas, movimentos, empresa }) => gerarPosicaoTesourariaPdf({ contas, movimentos, empresa }) },
  {
    id: "f02",
    label: "02 Recebimento",
    gerar: ({ movimentos, empresa }) => {
      const ent = movimentos.filter((m) => m.tipo === "entrada");
      if (!ent.length) throw new Error("Não há recebimentos registados.");
      return gerarRecebimentoTesourariaPdf(ent[0], empresa);
    },
  },
  {
    id: "f03",
    label: "03 Ordem de Pagamento",
    gerar: ({ movimentos, empresa }) => {
      const sai = movimentos.filter((m) => m.tipo === "saida");
      if (!sai.length) throw new Error("Não há saídas registadas.");
      return gerarOrdemPagamentoPdf(sai[0], empresa);
    },
  },
  { id: "f04", label: "04 Reconciliação", gerar: ({ contas, movimentos, empresa }) => gerarReconciliacaoBancariaPdf({ contas, movimentos, empresa }) },
  { id: "f05", label: "05 Fundo de Caixa", gerar: ({ movimentos, empresa }) => gerarFundoCaixaPdf(movimentos, empresa) },
  { id: "f06", label: "06 Fluxo de Caixa", gerar: ({ faturas, contas, empresa }) => gerarFluxoCaixaPdf({ faturas, contas, empresa }) },
];

function listaDe(dados) {
  if (Array.isArray(dados)) return dados;
  return Array.isArray(dados?.data) ? dados.data : [];
}

export default function FichasTesourariaBar() {
  const { addToast } = useToast();
  const [aGerar, setAGerar] = useState("");

  const gerar = async (ficha) => {
    if (aGerar) return;
    setAGerar(ficha.id);
    try {
      const [faturas, movimentos, contas, empresa] = await Promise.all([
        listarFaturas().catch(() => []),
        listarMovimentos().catch(() => []),
        listarContas().catch(() => []),
        buscarOrganizacao().catch(() => null),
      ]);
      await ficha.gerar({
        faturas: listaDe(faturas),
        movimentos: listaDe(movimentos),
        contas: listaDe(contas),
        empresa: empresa || {},
      });
    } catch (err) {
      addToast?.(err?.message || "Erro ao gerar a ficha de tesouraria", "error");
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
