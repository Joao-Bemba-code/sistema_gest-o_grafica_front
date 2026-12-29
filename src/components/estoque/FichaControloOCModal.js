"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { toNum } from "@/lib/estoque";
import { gerarControloOCPDF } from "@/lib/estoquePdf";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

// Estilo da ficha em papel (P&B, igual ao modelo CMP-REG-001).
const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle whitespace-nowrap";
const tdFicha = "border border-black px-2 py-1 align-top text-[11px] text-black";
const selectFicha = "border border-black bg-white px-1.5 py-0.5 text-[11px] text-black outline-none";

function dataCurta(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

function descricaoResumida(p) {
  return (p.itens || []).map((i) => i.nome).filter(Boolean).join(", ");
}

function previsaoEntrega(p) {
  const datas = (p.itens || [])
    .map((i) => i.data_necessaria)
    .filter(Boolean)
    .map((d) => new Date(d))
    .filter((d) => !isNaN(d.getTime()))
    .sort((a, b) => a - b);
  return datas.length ? datas[0].toLocaleDateString("pt-AO") : "—";
}

// Ficha de Controlo de Ordens de Compra (CMP-REG-001): mapa cronológico das OC
// do período, com valor comprometido e conferência.
export default function FichaControloOCModal({ open, onClose, pedidos = [], org = {} }) {
  const agora = new Date();
  const [mes, setMes] = useState(agora.getMonth() + 1);
  const [ano, setAno] = useState(agora.getFullYear());

  const anos = useMemo(() => {
    const s = new Set([new Date().getFullYear()]);
    (pedidos || []).forEach((p) => {
      const d = new Date(p.data_pedido || p.createdAt);
      if (!isNaN(d.getTime())) s.add(d.getFullYear());
    });
    return [...s].sort((a, b) => b - a);
  }, [pedidos]);

  const doPeriodo = useMemo(() => {
    return (pedidos || [])
      .filter((p) => !["cancelado", "rejeitado"].includes(p.estado))
      .filter((p) => {
        const d = new Date(p.data_pedido || p.createdAt);
        return !isNaN(d.getTime()) && d.getMonth() + 1 === mes && d.getFullYear() === ano;
      })
      .sort((a, b) => new Date(a.data_pedido || a.createdAt) - new Date(b.data_pedido || b.createdAt));
  }, [pedidos, mes, ano]);

  const totalPeriodo = doPeriodo.reduce((s, p) => s + toNum(p.total), 0);
  // Só dados reais do sistema: uma linha por OC do período (sem linhas em branco).
  const linhas = [...doPeriodo];
  const statusDe = (p) => {
    if (p.estado === "recebido") return { aberta: " ", entregue: "X" };
    if (p.estado === "pendente") return { aberta: " ", entregue: " ", nota: "Por aprovar" };
    return { aberta: "X", entregue: " " };
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha de Controlo de Ordens de Compra (OC)"
      description="CMP-REG-001 · Mapa cronológico de acompanhamento de pedidos, prazos de entrega e execução financeira."
      icon="list"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={() => gerarControloOCPDF(doPeriodo, { mes, ano, org })}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug" style={{ colorScheme: "light" }}>
        {/* Cabeçalho do modelo */}
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-lg font-extrabold tracking-tight leading-tight">FICHA DE CONTROLO DE ORDENS DE COMPRA</p>
            <p className="text-[11px] text-neutral-600">Mapa cronológico de acompanhamento de pedidos, prazos de entrega e execução financeira</p>
          </div>
          <div className="w-72 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> CMP-REG-001</p>
            <p className="mt-1 flex items-center gap-1">
              <b>Período:</b>
              <select value={mes} onChange={(e) => setMes(Number(e.target.value))} className={`${selectFicha} min-w-[7.5rem]`} aria-label="Mês do período">
                {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <span>/</span>
              <select value={ano} onChange={(e) => setAno(Number(e.target.value))} className={`${selectFicha} min-w-[4.5rem]`} aria-label="Ano do período">
                {anos.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </p>
          </div>
        </div>

        {/* Mapa cronológico */}
        <div className="overflow-x-auto mt-2">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className={`${thFicha} w-[11%]`}>Nº OC</th>
                <th className={`${thFicha} w-[8%]`}>Data</th>
                <th className={`${thFicha} w-[10%]`}>Ref. REQ</th>
                <th className={`${thFicha} w-[19%]`}>Fornecedor</th>
                <th className={thFicha}>Descrição Resumida</th>
                <th className={`${thFicha} w-[10%] text-right`}>Valor Total</th>
                <th className={`${thFicha} w-[8%]`}>Prev. Entr.</th>
                <th className={`${thFicha} w-[12%] text-center`}>Status</th>
              </tr>
            </thead>
            <tbody>
              {linhas.length === 0 && (
                <tr>
                  <td colSpan={8} className={`${tdFicha} text-center italic text-neutral-600`}>
                    Sem ordens de compra registadas neste período.
                  </td>
                </tr>
              )}
              {linhas.map((p, idx) => (
                <tr key={p ? p.id : `vazia-${idx}`}>
                  {p ? (
                    <>
                      <td className={`${tdFicha} font-semibold whitespace-nowrap`}>{p.numero}</td>
                      <td className={`${tdFicha} whitespace-nowrap`}>{dataCurta(p.data_pedido)}</td>
                      <td className={`${tdFicha} whitespace-nowrap`}>{p.numero}</td>
                      <td className={tdFicha}>{p.fornecedor_nome || "—"}</td>
                      <td className={tdFicha}>{descricaoResumida(p) || "—"}</td>
                      <td className={`${tdFicha} text-right tabular-nums whitespace-nowrap`}>
                        {toNum(p.total) > 0 ? toNum(p.total).toLocaleString("pt-AO", { maximumFractionDigits: 2 }) : "—"}
                      </td>
                      <td className={`${tdFicha} whitespace-nowrap`}>{previsaoEntrega(p)}</td>
                      <td className={`${tdFicha} text-center whitespace-nowrap`}>
                        [ {statusDe(p).aberta} ] Aberta [ {statusDe(p).entregue} ] Entregue
                        {statusDe(p).nota ? <span className="block text-[9px] text-neutral-600">{statusDe(p).nota}</span> : null}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className={tdFicha}>&nbsp;</td>
                      <td className={tdFicha} />
                      <td className={tdFicha} />
                      <td className={tdFicha} />
                      <td className={tdFicha} />
                      <td className={tdFicha} />
                      <td className={tdFicha} />
                      <td className={`${tdFicha} text-center whitespace-nowrap text-neutral-500`}>[ ] Aberta [ ] Entregue</td>
                    </>
                  )}
                </tr>
              ))}
              <tr>
                <td colSpan={5} className={`${tdFicha} text-right font-bold whitespace-nowrap`}>
                  VALOR TOTAL COMPROMETIDO NO PERÍODO:
                </td>
                <td className={`${tdFicha} text-right font-extrabold tabular-nums whitespace-nowrap`}>
                  {totalPeriodo.toLocaleString("pt-AO", { maximumFractionDigits: 2 })}
                </td>
                <td colSpan={2} className={`${tdFicha} font-bold whitespace-nowrap`}>
                  Conferido por: ______________________
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-600">
          {doPeriodo.length} ordem(ns) de compra no período {MESES[mes - 1]} / {ano}. A requisição e a ordem de compra usam o mesmo número (KPED-xxxx).
        </p>
      </div>
    </Modal>
  );
}
