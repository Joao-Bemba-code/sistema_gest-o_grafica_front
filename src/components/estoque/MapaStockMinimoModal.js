"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { toNum } from "@/lib/estoque";
import { gerarMapaStockMinimoPDF } from "@/lib/estoquePdf";

// Estilo da ficha em papel (P&B, igual ao modelo STK-MIN-001).
const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle whitespace-nowrap";
const tdFicha = "border border-black px-2 py-1 align-top text-[11px] text-black";

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function numeroOuTraco(v) {
  const n = toNum(v);
  return n > 0 ? n.toLocaleString("pt-AO", { maximumFractionDigits: 2 }) : "—";
}

// Criticidade indicativa conforme o estado do stock: esgotado = A (vital),
// em ponto de reposição = B (importante), normal = C (corrente).
function criticidadeDe(item) {
  if (item.status === "esgotado") return "A";
  if (item.status === "repor") return "B";
  return "C";
}

export function pontoReposicaoDe(item) {
  const pr = toNum(item.ponto_ressuprimento);
  return pr > 0 ? pr : toNum(item.estoque_min);
}

export function precisaPedir(item) {
  const pr = pontoReposicaoDe(item);
  return pr > 0 && toNum(item.estoque_disponivel) <= pr;
}

// Mapa de Controlo de Stock Mínimo e Ponto de Reposição (STK-MIN-001): materiais
// críticos com stock mínimo, ponto de reposição e saldo atual.
export default function MapaStockMinimoModal({ open, onClose, materiais = [], org = {} }) {
  const [dataConferencia, setDataConferencia] = useState(hojeISO());

  const itens = useMemo(() => {
    return (materiais || [])
      .filter((m) => m.mover_estoque !== false && (toNum(m.estoque_min) > 0 || toNum(m.ponto_ressuprimento) > 0))
      .sort((a, b) => {
        const pa = precisaPedir(a) ? 0 : 1;
        const pb = precisaPedir(b) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return String(a.nome || "").localeCompare(String(b.nome || ""), "pt");
      });
  }, [materiais]);

  const linhas = [...itens];
  while (linhas.length < 8) linhas.push(null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mapa de Controlo de Stock Mínimo e Ponto de Reposição"
      description="STK-MIN-001 · Monitorização de materiais críticos de consumo recorrente e gatilho automático de compra."
      icon="list"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={() => gerarMapaStockMinimoPDF(itens, { org, dataConferencia })}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug" style={{ colorScheme: "light" }}>
        {/* Cabeçalho do modelo */}
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-lg font-extrabold tracking-tight leading-tight">MAPA DE CONTROLO DE STOCK MÍNIMO E PONTO DE REPOSIÇÃO</p>
            <p className="text-[11px] text-neutral-600">Monitorização de materiais críticos de consumo recorrente e gatilho automático de compra</p>
          </div>
          <div className="w-72 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> STK-MIN-001</p>
            <p className="mt-1 flex items-center gap-1.5">
              <b>Data Conferência:</b>
              <input
                type="date"
                value={dataConferencia}
                onChange={(e) => setDataConferencia(e.target.value)}
                className="border border-black bg-white px-1.5 py-0.5 text-[11px] text-black outline-none"
                aria-label="Data de conferência"
              />
            </p>
          </div>
        </div>

        {/* Tabela do modelo */}
        <div className="overflow-x-auto mt-2">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className={`${thFicha} w-[10%]`}>Cód. Artigo</th>
                <th className={thFicha}>Descrição do Material Crítico</th>
                <th className={`${thFicha} w-[5%] text-center`}>Crit.</th>
                <th className={`${thFicha} w-[6%] text-center`}>Unid.</th>
                <th className={`${thFicha} w-[8%] text-center`}>CMD (Dia)</th>
                <th className={`${thFicha} w-[8%] text-center`}>Lead Time (Dias)</th>
                <th className={`${thFicha} w-[8%] text-center`}>Stock Mín. (SM)</th>
                <th className={`${thFicha} w-[8%] text-center`}>Ponto Rep. (PR)</th>
                <th className={`${thFicha} w-[8%] text-center`}>Saldo Atual</th>
                <th className={`${thFicha} w-[13%] text-center`}>Situação / Ação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((m, idx) => {
                if (!m) {
                  return (
                    <tr key={`vazia-${idx}`}>
                      {Array.from({ length: 9 }).map((_, i) => <td key={i} className={tdFicha}>&nbsp;</td>)}
                      <td className={`${tdFicha} text-center whitespace-nowrap text-neutral-500`}>[ ] OK [ ] Pedir</td>
                    </tr>
                  );
                }
                const pedir = precisaPedir(m);
                return (
                  <tr key={m.id}>
                    <td className={`${tdFicha} font-semibold whitespace-nowrap`}>{m.codigo || "—"}</td>
                    <td className={tdFicha}>{m.nome || "—"}</td>
                    <td className={`${tdFicha} text-center font-semibold`}>{criticidadeDe(m)}</td>
                    <td className={`${tdFicha} text-center`}>{m.unidade || ""}</td>
                    <td className={tdFicha} />
                    <td className={tdFicha} />
                    <td className={`${tdFicha} text-right tabular-nums`}>{numeroOuTraco(m.estoque_min)}</td>
                    <td className={`${tdFicha} text-right tabular-nums`}>{numeroOuTraco(pontoReposicaoDe(m))}</td>
                    <td className={`${tdFicha} text-right tabular-nums font-semibold`}>{toNum(m.estoque_disponivel).toLocaleString("pt-AO", { maximumFractionDigits: 2 })}</td>
                    <td className={`${tdFicha} text-center whitespace-nowrap`}>
                      [ {pedir ? " " : "X"} ] OK [ {pedir ? "X" : " "} ] Pedir
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td colSpan={7} className={`${tdFicha} font-bold`}>
                  Legenda: Crit. = Criticidade (A: Vital | B: Importante | C: Corrente) • Regra: Se Saldo Atual ≤ PR, emitir REQ imediatamente.
                </td>
                <td colSpan={3} className={`${tdFicha} font-bold whitespace-nowrap`}>
                  Responsável Conferência: ______________________
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-600">
          {itens.length} material(is) com stock mínimo definido. CMD (dia) e Lead Time (dias) são preenchidos na conferência. Criticidade indicativa: A = esgotado, B = no ponto de reposição, C = normal.
        </p>
      </div>
    </Modal>
  );
}
