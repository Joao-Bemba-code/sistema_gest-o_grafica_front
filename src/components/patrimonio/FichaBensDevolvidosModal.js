"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { gerarBensDevolvidosPDF } from "@/lib/patrimonioPdf";

const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle whitespace-nowrap";
const tdFicha = "border border-black px-2 py-1 align-top text-[11px] text-black";
const fichaInput = "border border-black bg-white px-1.5 py-0.5 text-[11px] text-black outline-none";

export const ESTADOS_DEVOLUCAO_LABEL = {
  conforme: "Conforme",
  com_avaria: "Com avaria",
  com_falta_acessorio: "Com falta de acessório",
};

function dataCurta(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

// Ficha de Bens Devolvidos (PAT-DEV-001): lista todos os termos de guarda já
// encerrados com a devolução do bem ao Património.
export default function FichaBensDevolvidosModal({ open, onClose, termos = [], org = {} }) {
  const [busca, setBusca] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");

  const devolvidos = useMemo(() => {
    return (termos || [])
      .filter((t) => t.estado === "devolvido")
      .sort((a, b) => String(b.data_devolucao || "").localeCompare(String(a.data_devolucao || "")));
  }, [termos]);

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return devolvidos.filter((t) => {
      if (estadoFiltro && t.estado_devolucao !== estadoFiltro) return false;
      if (!q) return true;
      const alvo = [
        t.numero,
        t.bem_codigo,
        t.bem_nome,
        t.colaborador_nome,
        t.colaborador_numero,
        t.colaborador_departamento,
        t.recebido_por,
        t.observacoes_devolucao,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return alvo.includes(q);
    });
  }, [devolvidos, busca, estadoFiltro]);

  const conformes = lista.filter((t) => t.estado_devolucao === "conforme").length;
  const comProblema = lista.length - conformes;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha de Bens Devolvidos"
      description="PAT-DEV-001 · Registo dos bens patrimoniais já devolvidos ao Património."
      icon="assignment_return"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button
            onClick={() => gerarBensDevolvidosPDF(lista, { org, estadoFiltro, busca })}
            disabled={lista.length === 0}
          >
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug" style={{ colorScheme: "light" }}>
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-lg font-extrabold tracking-tight leading-tight">FICHA DE BENS DEVOLVIDOS</p>
            <p className="text-[11px] text-neutral-600">Registo dos bens patrimoniais devolvidos ao Património</p>
          </div>
          <div className="w-72 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> PAT-DEV-001</p>
            <p className="mt-1"><b>Data:</b> {new Date().toLocaleDateString("pt-AO")}</p>
            <p className="mt-1">
              <b>Estado:</b>{" "}
              <select
                value={estadoFiltro}
                onChange={(e) => setEstadoFiltro(e.target.value)}
                className={`${fichaInput} max-w-[12rem]`}
                aria-label="Filtrar por estado na devolução"
              >
                <option value="">Todos</option>
                {Object.entries(ESTADOS_DEVOLUCAO_LABEL).map(([valor, label]) => (
                  <option key={valor} value={valor}>{label}</option>
                ))}
              </select>
            </p>
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar bem, colaborador, termo..."
              className={`${fichaInput} mt-1.5 w-full`}
              aria-label="Pesquisar bens devolvidos"
            />
          </div>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-2">
          <div className="flex items-center justify-between border border-black px-2.5 py-1.5">
            <span className="font-bold">BENS DEVOLVIDOS</span>
            <span className="text-base font-extrabold tabular-nums">{lista.length}</span>
          </div>
          <div className="flex items-center justify-between border border-black px-2.5 py-1.5">
            <span className="font-bold">CONFORMES</span>
            <span className="text-base font-extrabold tabular-nums">{conformes}</span>
          </div>
          <div className="flex items-center justify-between border border-black px-2.5 py-1.5">
            <span className="font-bold">COM AVARIA / FALTA</span>
            <span className="text-base font-extrabold tabular-nums">{comProblema}</span>
          </div>
        </div>

        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className={`${thFicha} w-[8%]`}>Termo</th>
                <th className={`${thFicha} w-[8%]`}>Cód. PAT</th>
                <th className={thFicha}>Bem</th>
                <th className={`${thFicha} w-[17%]`}>Colaborador</th>
                <th className={`${thFicha} w-[10%]`}>Departamento</th>
                <th className={`${thFicha} w-[8%]`}>Entrega</th>
                <th className={`${thFicha} w-[8%]`}>Devolução</th>
                <th className={`${thFicha} w-[12%]`}>Estado</th>
                <th className={`${thFicha} w-[12%]`}>Recebido por</th>
                <th className={`${thFicha} w-[14%]`}>Observações</th>
              </tr>
            </thead>
            <tbody>
              {lista.length === 0 ? (
                <tr>
                  <td colSpan={10} className={`${tdFicha} py-6 text-center text-neutral-500`}>
                    {devolvidos.length === 0
                      ? "Ainda não existe nenhum bem devolvido."
                      : "Nenhum bem corresponde aos filtros."}
                  </td>
                </tr>
              ) : (
                lista.map((t) => (
                  <tr key={t.id}>
                    <td className={`${tdFicha} font-semibold whitespace-nowrap`}>{t.numero || "—"}</td>
                    <td className={`${tdFicha} font-semibold whitespace-nowrap`}>{t.bem_codigo || `PAT-${t.bem_id}`}</td>
                    <td className={tdFicha}>{t.bem_nome || "—"}</td>
                    <td className={tdFicha}>
                      {t.colaborador_nome || "—"}
                      {t.colaborador_numero ? <span className="block text-[10px] text-neutral-600">Nº {t.colaborador_numero}</span> : null}
                    </td>
                    <td className={tdFicha}>{t.colaborador_departamento || "—"}</td>
                    <td className={`${tdFicha} whitespace-nowrap`}>{dataCurta(t.data_entrega)}</td>
                    <td className={`${tdFicha} whitespace-nowrap`}>{dataCurta(t.data_devolucao)}</td>
                    <td className={tdFicha}>
                      {ESTADOS_DEVOLUCAO_LABEL[t.estado_devolucao] || t.estado_devolucao || "—"}
                    </td>
                    <td className={tdFicha}>{t.recebido_por || "—"}</td>
                    <td className={tdFicha}>{t.observacoes_devolucao || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[10px] text-neutral-600">
          {lista.length} bem(ns) devolvido(s){estadoFiltro ? ` com estado "${ESTADOS_DEVOLUCAO_LABEL[estadoFiltro]}"` : ""}.
          Devoluções registadas pelos termos de guarda do Património.
        </p>
      </div>
    </Modal>
  );
}
