"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { gerarMapaManutencaoPDF, estadoOsConcluido } from "@/lib/manutencaoPdf";
import { inputCls } from "@/lib/estoque";

const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[10px] font-bold text-black align-middle";
const tdFicha = "border border-black px-2 py-1 align-middle text-[10px] text-black";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function dataCurta(v) {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-AO");
}

function tipoTexto(tipo) {
  const l = String(tipo || "").toLowerCase();
  if (l.includes("prevent")) return "[X] P [ ] C";
  if (l.includes("corret")) return "[ ] P [X] C";
  return "[ ] P [ ] C";
}

function estadoTexto(v) {
  return estadoOsConcluido(v) ? "[ ] Curso [X] Concl." : "[X] Curso [ ] Concl.";
}

// Mapa Geral de Controlo de Manutenção (PAT-MAN-002).
export default function MapaManutencaoModal({ open, onClose, maquinas = [], org = {} }) {
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());

  const linhas = useMemo(() => {
    const res = [];
    const noPeriodo = (v) => {
      if (!v) return false;
      const d = new Date(v);
      return !isNaN(d.getTime()) && d.getMonth() + 1 === Number(mes) && d.getFullYear() === Number(ano);
    };
    (Array.isArray(maquinas) ? maquinas : []).forEach((m) => {
      (Array.isArray(m.manutencoes) ? m.manutencoes : []).forEach((x) => {
        if (noPeriodo(x.data || x.data_manutencao)) res.push({ m, x });
      });
    });
    return res;
  }, [maquinas, mes, ano]);
  const total = linhas.reduce((s, r) => s + (Number(r.x.custo) || 0), 0);
  const corpo = linhas.map(({ m, x }) => [
    x.os || x.numero_os || "",
    dataCurta(x.data || x.data_manutencao),
    m.numero_patrimonial || m.codigo || "",
    m.nome_comum || "",
    tipoTexto(x.tipo),
    x.fornecedor || x.tecnico || "",
    Number(x.custo) > 0 ? Number(x.custo).toLocaleString("pt-AO") : "",
    estadoTexto(x.estado || x.status),
  ]);
  while (corpo.length < 8) corpo.push(["", "", "", "", "[ ] P [ ] C", "", "", "[ ] Curso [ ] Concl."]);
  const anos = Array.from(new Set([hoje.getFullYear(), ...linhas.map((r) => new Date(r.x.data || r.x.data_manutencao).getFullYear())])).sort();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mapa Geral de Controlo de Manutenção"
      description="PAT-MAN-002 · Acompanhamento global das ordens de serviço."
      icon="build"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={() => gerarMapaManutencaoPDF(maquinas, { org, mes: Number(mes), ano: Number(ano) })}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black leading-snug mx-auto max-w-6xl" style={{ colorScheme: "light" }}>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold text-black">{org?.nome || "KAMGEST"}</p>
          <div className="flex items-center gap-2 text-[11px] text-neutral-700">
            <span>Período:</span>
            <select className={`${inputCls} !h-7 !w-auto !py-0 text-[11px]`} value={mes} onChange={(e) => setMes(Number(e.target.value))} aria-label="Mês">
              {MESES.map((m, i) => <option key={m} value={i + 1}>{String(i + 1).padStart(2, "0")} · {m}</option>)}
            </select>
            <select className={`${inputCls} !h-7 !w-auto !py-0 text-[11px]`} value={ano} onChange={(e) => setAno(Number(e.target.value))} aria-label="Ano">
              {anos.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>

        {/* Cabeçalho do modelo */}
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-base font-extrabold tracking-tight leading-tight uppercase">Mapa Geral de Controlo de Manutenção</p>
            <p className="text-[11px] text-neutral-600">Acompanhamento global das ordens de serviço de máquinas, viaturas e instalações</p>
          </div>
          <div className="w-56 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> PAT-MAN-002</p>
            <p className="mt-1"><b>Período:</b> {String(mes).padStart(2, "0")} / {ano}</p>
          </div>
        </div>

        <table className="w-full border-collapse text-[10px] mt-1">
          <thead>
            <tr>
              <th className={`${thFicha} w-[8%]`}>Nº OS</th>
              <th className={`${thFicha} w-[7%]`}>Data</th>
              <th className={`${thFicha} w-[11%]`}>Cód. PAT</th>
              <th className={`${thFicha} w-[25%]`}>Equipamento / Instalação</th>
              <th className={`${thFicha} w-[11%]`}>Tipo</th>
              <th className={`${thFicha} w-[16%]`}>Fornecedor / Técnico</th>
              <th className={`${thFicha} w-[9%] text-right`}>Custo</th>
              <th className={`${thFicha} w-[13%]`}>Estado</th>
            </tr>
          </thead>
          <tbody>
            {corpo.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={`${tdFicha} ${j === 6 ? "text-right tabular-nums" : ""} ${j === 4 || j === 7 ? "whitespace-nowrap" : ""}`}>{c}</td>
                ))}
              </tr>
            ))}
            <tr>
              <td colSpan={6} className={`${tdFicha} bg-[#ececec] text-right font-bold`}>CUSTO TOTAL DE MANUTENÇÃO NO PERÍODO:</td>
              <td className={`${tdFicha} bg-[#ececec] text-right font-bold tabular-nums`}>{total > 0 ? total.toLocaleString("pt-AO") : ""}</td>
              <td className={`${tdFicha} bg-[#ececec] text-[9px] font-bold`}>Visto: ______</td>
            </tr>
          </tbody>
        </table>

        <p className="mt-2 text-[10px] text-neutral-600">
          Regra de alçada: ordens de serviço acima de 200.000,00 Kz seguem o Capítulo 2 (dupla assinatura).
          Ordens de manutenção não podem ser fracionadas para contornar esse limite.
        </p>
      </div>
    </Modal>
  );
}
