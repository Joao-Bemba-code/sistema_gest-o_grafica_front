"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { gerarFichaManutencaoPDF, periodicidadeModelo } from "@/lib/manutencaoPdf";

// Estilo da ficha em papel (P&B, igual ao modelo PAT-MAN-001).
const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle";
const tdFicha = "border border-black px-2 py-1 align-middle text-[11px] text-black";
const fichaSelect = "border border-black bg-white px-1.5 py-0.5 text-[11px] text-black outline-none";

function dataCurta(v) {
  if (!v) return "____/____/20____";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "____/____/20____" : d.toLocaleDateString("pt-AO");
}

function tipoTexto(tipo) {
  const l = String(tipo || "").toLowerCase();
  if (l.includes("prevent")) return "[X] P [ ] C";
  if (l.includes("corret")) return "[ ] P [X] C";
  return "[ ] P [ ] C";
}

const PERIODICIDADES = [
  { id: "mensal", label: "Mensal" },
  { id: "trimestral", label: "Trimestral" },
  { id: "semestral", label: "Semestral" },
];

// Ficha Individual de Manutenção de Equipamento (PAT-MAN-001).
export default function FichaManutencaoModal({ open, onClose, maquinas = [], org = {}, maquinaInicial = null }) {
  const lista = useMemo(
    () => [...maquinas].sort((a, b) => String(a.nome_comum || "").localeCompare(String(b.nome_comum || ""), "pt")),
    [maquinas]
  );
  const [maqId, setMaqId] = useState(() => {
    if (maquinaInicial?.id != null) return String(maquinaInicial.id);
    return lista[0]?.id != null ? String(lista[0].id) : "";
  });
  const maq = lista.find((m) => String(m.id) === String(maqId)) || lista[0] || null;
  const codigo = maq ? (maq.numero_patrimonial || maq.codigo || `PAT-${maq.id}`) : "PAT-________";
  const intervencoes = Array.isArray(maq?.manutencoes) ? maq.manutencoes : [];
  const linhas = intervencoes.slice();
  while (linhas.length < 8) linhas.push(null);
  const total = intervencoes.reduce((s, x) => s + (Number(x.custo) || 0), 0);
  const selPeriodo = periodicidadeModelo(maq?.manutencao_periodicidade);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha Individual de Manutenção de Equipamento"
      description="PAT-MAN-001 · Histórico técnico de intervenções preventivas e corretivas por ativo."
      icon="handyman"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button disabled={!maq} onClick={() => maq && gerarFichaManutencaoPDF(maq, org)}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug mx-auto max-w-4xl" style={{ colorScheme: "light" }}>
        <p className="mb-2 text-[11px] font-bold text-black">{org?.nome || "KAMGEST"}</p>

        {/* Cabeçalho do modelo */}
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-base font-extrabold tracking-tight leading-tight uppercase">
              Ficha Individual de Manutenção de Equipamento
            </p>
            <p className="text-[11px] text-neutral-600">Histórico técnico de intervenções preventivas e corretivas por ativo</p>
          </div>
          <div className="w-64 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> PAT-MAN-001</p>
            <p className="mt-1 flex items-center gap-1.5">
              <b>Cód. Ativo:</b>
              <select
                value={maq ? String(maq.id) : ""}
                onChange={(e) => setMaqId(e.target.value)}
                className={`${fichaSelect} max-w-[9rem]`}
                aria-label="Escolher a máquina"
              >
                {lista.length === 0 && <option value="">Sem máquinas registadas</option>}
                {lista.map((m) => (
                  <option key={m.id} value={m.id}>{m.numero_patrimonial || m.codigo || `MAQ-${m.id}`} · {m.nome_comum}</option>
                ))}
              </select>
            </p>
            <p className="mt-1 font-bold">{codigo}</p>
          </div>
        </div>

        {/* Identificação */}
        <table className="w-full border-collapse text-[11px] mt-2">
          <tbody>
            <tr>
              <th className={`${thFicha} w-[20%]`}>Equipamento:</th>
              <td className={`${tdFicha} w-[40%]`}>{maq?.nome_comum || ""}</td>
              <th className={`${thFicha} w-[16%]`}>Nº Série:</th>
              <td className={tdFicha}>{maq?.numero_serie || ""}</td>
            </tr>
            <tr>
              <th className={thFicha}>Unidade / Setor:</th>
              <td className={tdFicha}>{maq?.localizacao || ""}</td>
              <th className={thFicha}>Periodicidade Prev.:</th>
              <td className={tdFicha}>
                <span className="flex flex-wrap gap-x-2">
                  {PERIODICIDADES.map((p) => (
                    <span key={p.id} className="whitespace-nowrap">[{selPeriodo === p.id ? "X" : " "}] {p.label}</span>
                  ))}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Histórico */}
        <div className="mt-3 bg-[#111111] text-white px-2.5 py-1 text-[11px] font-bold tracking-wide">
          HISTÓRICO DE INTERVENÇÕES TÉCNICAS
        </div>
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr>
              <th className={`${thFicha} w-[11%]`}>Data</th>
              <th className={`${thFicha} w-[13%]`}>Tipo</th>
              <th className={`${thFicha} w-[35%]`}>Descrição da Avaria / Serviço Executado</th>
              <th className={`${thFicha} w-[18%]`}>Peças Substituídas</th>
              <th className={`${thFicha} w-[12%] text-right`}>Custo Total</th>
              <th className={`${thFicha} w-[11%]`}>Técnico / Forn.</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((x, i) => (
              <tr key={i}>
                <td className={tdFicha}>{x ? dataCurta(x.data || x.data_manutencao).replace("____/____/20____", "") : ""}</td>
                <td className={`${tdFicha} whitespace-nowrap`}>{x ? tipoTexto(x.tipo) : "[ ] P [ ] C"}</td>
                <td className={tdFicha}>{x ? (x.intervencao || x.descricao || "") : ""}</td>
                <td className={tdFicha}>{x ? (x.pecas || "") : ""}</td>
                <td className={`${tdFicha} text-right tabular-nums`}>{x && Number(x.custo) > 0 ? Number(x.custo).toLocaleString("pt-AO") : ""}</td>
                <td className={tdFicha}>{x ? (x.tecnico || x.fornecedor || "") : ""}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={4} className={`${tdFicha} bg-[#ececec] text-right font-bold`}>
                CUSTO ACUMULADO DE MANUTENÇÃO DO EQUIPAMENTO:
              </td>
              <td className={`${tdFicha} bg-[#ececec] text-right font-bold tabular-nums`}>
                {total > 0 ? total.toLocaleString("pt-AO") : ""}
              </td>
              <td className={`${tdFicha} bg-[#ececec] text-[10px] font-bold`}>P=Prev | C=Corr</td>
            </tr>
          </tbody>
        </table>

        {/* Assinaturas */}
        <div className="flex gap-2 mt-3">
          {["Responsável de Compras e Património", "Validação da Direção (custos ≥ 201.000,00 Kz)"].map((rotulo) => (
            <div key={rotulo} className="flex-1 border border-black px-2 pt-6 pb-1.5 text-center text-[10px]">
              <div className="border-t border-black mb-1" />
              {rotulo}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
