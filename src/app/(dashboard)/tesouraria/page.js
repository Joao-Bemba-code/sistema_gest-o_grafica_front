"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import TesourariaTab from "@/components/vendas/TesourariaTab";
import ContasBancariasTab from "@/components/tesouraria/ContasBancariasTab";
import ComprovativosTab from "@/components/tesouraria/ComprovativosTab";
import ComissoesTab from "@/components/tesouraria/ComissoesTab";
import DividasClientesTab from "@/components/tesouraria/DividasClientesTab";
import ConciliacaoTab from "@/components/tesouraria/ConciliacaoTab";
import CaixaTab from "@/components/tesouraria/CaixaTab";
import AnaliseFaturasTab from "@/components/tesouraria/AnaliseFaturasTab";
import FacturasAReceberTab from "@/components/tesouraria/FacturasAReceberTab";
import PagamentosFornecedoresTab from "@/components/tesouraria/PagamentosFornecedoresTab";
import GestaoFacturacao from "@/app/(dashboard)/faturacao/page";
import FichasFinancasBar from "@/components/vendas/FichasFinancasBar";
import FichasTesourariaBar from "@/components/vendas/FichasTesourariaBar";
import { podeAtual } from "@/lib/permissoes";

const ABAS = [
  { id: "movimentos", label: "Movimentos", icon: "swap_horiz" },
  { id: "financeiro", label: "Financeiro", icon: "bar_chart" },
  { id: "analise", label: "Faturas em análise", icon: "fact_check" },
  { id: "receber", label: "Facturas a Receber", icon: "request_quote" },
  { id: "fornecedores", label: "Pagamentos a fornecedores", icon: "payments" },
  { id: "contas", label: "Contas e Caixa", icon: "account_balance" },
  { id: "conciliacao", label: "Reconciliação", icon: "fact_check" },
  { id: "caixa", label: "Abertura e fecho", icon: "lock_open" },
  { id: "comprovativos", label: "Comprovativos", icon: "receipt_long" },
  { id: "comissoes", label: "Comissões", icon: "percent" },
  { id: "dividas", label: "Dívidas", icon: "money_off" },
];

export default function TesourariaPage() {
  return (
    <Suspense fallback={null}>
      <ConteudoTesouraria />
    </Suspense>
  );
}

function ConteudoTesouraria() {
  // A aba vem do URL (?tab=…), em sintonia com o submenu vertical da Tesouraria.
  const abaUrl = useSearchParams().get("tab");

  // O menu "Financeiro" aponta para /tesouraria?tab=financeiro: o financeiro
  // passou a fazer parte da tesouraria e mostra a gestão completa da facturação.
  const abas = ABAS.filter((t) => (t.id === "dividas" ? podeAtual("dividas", "ver") : true));

  // Se o utilizador perder o acesso às dívidas, não pode ficar preso numa aba
  // que já não vê.
  const abaVisivel = abas.some((t) => t.id === abaUrl) ? abaUrl : abas[0].id;

  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">Gestão de Tesouraria</h1>
        <p className="mt-1 text-xs font-medium text-muted-foreground">Caixa, bancos e pagamentos.</p>
      </div>

      <TesourariaTab aba={abaVisivel}>
        {abaVisivel === "financeiro" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <FichasFinancasBar />
              <FichasTesourariaBar />
            </div>
            <GestaoFacturacao />
          </div>
        )}
        {abaVisivel === "analise" && <AnaliseFaturasTab />}
        {abaVisivel === "receber" && <FacturasAReceberTab />}
        {abaVisivel === "fornecedores" && <PagamentosFornecedoresTab />}
        {abaVisivel === "contas" && <ContasBancariasTab />}
        {abaVisivel === "conciliacao" && <ConciliacaoTab />}
        {abaVisivel === "caixa" && <CaixaTab />}
        {abaVisivel === "comprovativos" && <ComprovativosTab />}
        {abaVisivel === "comissoes" && <ComissoesTab />}
        {abaVisivel === "dividas" && <DividasClientesTab />}
      </TesourariaTab>
    </div>
  );
}
