"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { toNum } from "@/lib/estoque";
import { gerarLevantamentoPatrimonialPDF } from "@/lib/patrimonioPdf";

// Estilo da ficha em papel (P&B, igual ao modelo PAT-INV-002).
const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle whitespace-nowrap";
const tdFicha = "border border-black px-2 py-1 align-top text-[11px] text-black";
const fichaInput = "border border-black bg-white px-1.5 py-0.5 text-[11px] text-black outline-none";

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function dataCurta(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

// Estado do bem no KAMGEST -> caixa do modelo PAT-INV-002 (Bom / Reparo).
export function estadoLevantamento(estado) {
  return estado === "ativo" ? "bom" : "reparo";
}

const PROPRIEDADE_TXT = { proprio: "Próprio (empresa)", terceiro: "De terceiro", estado: "Do Estado" };
const POSSE_TXT = { empresa: "Na empresa", colaborador: "Com colaborador", terceiro: "Com terceiro" };

function classificacaoBem(b) {
  const prop = PROPRIEDADE_TXT[b.propriedade || "proprio"] || "";
  const dono = b.propriedade !== "proprio" && b.proprietario ? ` (${b.proprietario})` : "";
  return `${prop}${dono} · ${POSSE_TXT[b.posse || "empresa"] || ""}`;
}

// Ficha Geral de Levantamento Patrimonial (PAT-INV-002): conferência física
// consolidada dos bens por unidade ou departamento.
export default function FichaGeralLevantamentoModal({ open, onClose, bens = [], org = {} }) {
  const [unidade, setUnidade] = useState("");
  const [data, setData] = useState(hojeISO());

  const unidades = useMemo(() => {
    const s = new Set();
    (bens || []).forEach((b) => {
      const u = String(b.localizacao || "").trim();
      if (u) s.add(u);
    });
    return [...s].sort((a, b) => a.localeCompare(b, "pt"));
  }, [bens]);

  const lista = useMemo(() => {
    return (bens || [])
      .filter((b) => !unidade || String(b.localizacao || "").trim() === unidade)
      .sort((a, b) => String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt"));
  }, [bens, unidade]);

  const total = lista.reduce((s, b) => s + toNum(b.valor_aquisicao), 0);
  const linhas = [...lista];
  while (linhas.length < 8) linhas.push(null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha Geral de Levantamento Patrimonial"
      description="PAT-INV-002 · Conferência física consolidada de bens por unidade ou departamento."
      icon="fact_check"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={() => gerarLevantamentoPatrimonialPDF(lista, { org, unidade, data })}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug" style={{ colorScheme: "light" }}>
        {/* Cabeçalho do modelo */}
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-lg font-extrabold tracking-tight leading-tight">FICHA GERAL DE LEVANTAMENTO PATRIMONIAL</p>
            <p className="text-[11px] text-neutral-600">Conferência física consolidada de bens por unidade ou departamento</p>
          </div>
          <div className="w-72 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> PAT-INV-002</p>
            <p className="mt-1 flex items-center gap-1.5">
              <b>Unidade/Setor:</b>
              <select
                value={unidade}
                onChange={(e) => setUnidade(e.target.value)}
                className={`${fichaInput} max-w-[10rem]`}
                aria-label="Unidade ou setor"
              >
                <option value="">Todos</option>
                {unidades.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </p>
            <p className="mt-1 text-[10px] text-neutral-600">{unidade || "Todas as unidades"}</p>
          </div>
        </div>

        {/* Tabela do modelo */}
        <div className="overflow-x-auto mt-2">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className={`${thFicha} w-[11%]`}>Cód. PAT</th>
                <th className={thFicha}>Descrição do Bem</th>
                <th className={`${thFicha} w-[18%]`}>Propriedade / Posse</th>
                <th className={`${thFicha} w-[12%]`}>Nº de Série</th>
                <th className={`${thFicha} w-[9%]`}>Data Aq.</th>
                <th className={`${thFicha} w-[10%] text-right`}>Valor</th>
                <th className={`${thFicha} w-[15%] text-center`}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((b, idx) => {
                if (!b) {
                  return (
                    <tr key={`vazia-${idx}`}>
                      {Array.from({ length: 6 }).map((_, i) => <td key={i} className={tdFicha}>&nbsp;</td>)}
                      <td className={`${tdFicha} text-center whitespace-nowrap text-neutral-500`}>[ ] Bom [ ] Reparo</td>
                    </tr>
                  );
                }
                const est = estadoLevantamento(b.estado);
                return (
                  <tr key={b.id}>
                    <td className={`${tdFicha} font-semibold whitespace-nowrap`}>{b.codigo || `PAT-${b.id}`}</td>
                    <td className={tdFicha}>{b.nome || "—"}</td>
                    <td className={tdFicha}>{classificacaoBem(b)}</td>
                    <td className={`${tdFicha} whitespace-nowrap`}>{b.numero_serie || "—"}</td>
                    <td className={`${tdFicha} whitespace-nowrap`}>{dataCurta(b.data_aquisicao)}</td>
                    <td className={`${tdFicha} text-right tabular-nums whitespace-nowrap`}>
                      {toNum(b.valor_aquisicao) > 0 ? toNum(b.valor_aquisicao).toLocaleString("pt-AO", { maximumFractionDigits: 2 }) : "—"}
                    </td>
                    <td className={`${tdFicha} text-center whitespace-nowrap`}>
                      [ {est === "bom" ? "X" : " "} ] Bom [ {est === "reparo" ? "X" : " "} ] Reparo
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={5} className={`${tdFicha} text-right font-bold whitespace-nowrap`}>
                  TOTAL INVENTARIADO NA FOLHA:
                </td>
                <td className={`${tdFicha} text-right font-extrabold tabular-nums whitespace-nowrap`}>
                  {total.toLocaleString("pt-AO", { maximumFractionDigits: 2 })}
                </td>
                <td className={`${tdFicha} font-bold whitespace-nowrap`}>
                  Data:{" "}
                  <input
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    className={fichaInput}
                    aria-label="Data do levantamento"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-600">
          {lista.length} bem(ns) no levantamento {unidade ? `da unidade ${unidade}` : "de todas as unidades"}. Estado: &quot;Em uso&quot; marca Bom; os restantes marcam Reparo.
        </p>
      </div>
    </Modal>
  );
}
