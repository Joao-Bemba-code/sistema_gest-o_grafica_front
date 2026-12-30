"use client";

import { useMemo } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { gerarFichaGeralManutencaoPDF } from "@/lib/patrimonioPdf";

const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle";
const tdFicha = "border border-black px-2 py-1 align-top text-[11px] text-black";

// Ficha Geral de Manutenção (PAT-MAN-003): todos os bens patrimoniais que
// estão neste momento em manutenção.
export default function FichaGeralManutencaoModal({ open, onClose, bens = [], org = {} }) {
  const lista = useMemo(() => {
    return (bens || [])
      .filter((b) => b.estado === "manutencao")
      .sort((a, b) => String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt"));
  }, [bens]);

  const linhas = [...lista];
  while (linhas.length < 8) linhas.push(null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha Geral de Manutenção"
      description="PAT-MAN-003 · Bens patrimoniais que estão em manutenção."
      icon="handyman"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button onClick={() => gerarFichaGeralManutencaoPDF(lista, { org })}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug" style={{ colorScheme: "light" }}>
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-lg font-extrabold tracking-tight leading-tight">FICHA GERAL DE MANUTENÇÃO</p>
            <p className="text-[11px] text-neutral-600">Bens patrimoniais que estão em manutenção</p>
          </div>
          <div className="w-60 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> PAT-MAN-003</p>
            <p className="mt-1"><b>Data:</b> {new Date().toLocaleDateString("pt-AO")}</p>
            <p className="mt-1"><b>Em manutenção:</b> {lista.length}</p>
          </div>
        </div>

        <div className="overflow-x-auto mt-2">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className={`${thFicha} w-[10%]`}>Cód. PAT</th>
                <th className={thFicha}>Descrição do Bem</th>
                <th className={`${thFicha} w-[16%]`}>Categoria</th>
                <th className={`${thFicha} w-[14%]`}>Localização / Setor</th>
                <th className={`${thFicha} w-[14%]`}>Responsável</th>
                <th className={`${thFicha} w-[20%]`}>Observações / Avaria</th>
                <th className={`${thFicha} w-[10%] text-center`}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((b, idx) => {
                if (!b) {
                  return (
                    <tr key={`vazia-${idx}`}>
                      {Array.from({ length: 7 }).map((_, i) => (
                        <td key={i} className={tdFicha}>&nbsp;</td>
                      ))}
                    </tr>
                  );
                }
                const local = [b.unidade_setor, b.localizacao].filter(Boolean).join(" / ");
                return (
                  <tr key={b.id}>
                    <td className={`${tdFicha} font-semibold whitespace-nowrap`}>{b.codigo || `PAT-${b.id}`}</td>
                    <td className={tdFicha}>{b.nome || "—"}</td>
                    <td className={tdFicha}>{b.categoria || "—"}</td>
                    <td className={tdFicha}>{local || "—"}</td>
                    <td className={tdFicha}>{b.responsavel_guarda || "—"}</td>
                    <td className={tdFicha}>{b.observacoes || "—"}</td>
                    <td className={`${tdFicha} text-center whitespace-nowrap`}>Em manutenção</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-600">
          {lista.length === 0
            ? "Nenhum bem em manutenção neste momento."
            : `${lista.length} bem(ns) em manutenção.`}
        </p>
      </div>
    </Modal>
  );
}
