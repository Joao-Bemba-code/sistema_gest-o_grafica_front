"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { inputCls } from "@/lib/estoque";

const ESTADOS_DEVOLUCAO = [
  { valor: "conforme", label: "Conforme" },
  { valor: "com_avaria", label: "Com avaria" },
  { valor: "com_falta_acessorio", label: "Com falta de acessório" },
];

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

export default function TermoDevolucaoModal({ open, termo, guardando, onClose, onConfirm }) {
  const [form, setForm] = useState(() => ({
    data_devolucao: new Date().toISOString().slice(0, 10),
    estado_devolucao: "conforme",
    recebido_por: "",
    observacoes_devolucao: "",
  }));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submeter = (e) => {
    e.preventDefault();
    onConfirm(form);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registar devolução do bem"
      description={termo ? `${termo.numero} · ${termo.bem_nome || ""}` : ""}
      icon="assignment_return"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="termo-devolucao-form" loading={guardando}>
            Registar devolução
          </Button>
        </>
      }
    >
      {termo && (
        <div className="mb-4 grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs sm:grid-cols-2">
          <p><span className="font-medium text-muted-foreground">Bem:</span> {termo.bem_codigo || "—"} · {termo.bem_nome || "—"}</p>
          <p><span className="font-medium text-muted-foreground">Responsável:</span> {termo.colaborador_nome}</p>
          <p><span className="font-medium text-muted-foreground">Entregue em:</span> {dataStr(termo.data_entrega)}</p>
          <p><span className="font-medium text-muted-foreground">Acessórios:</span> {termo.acessorios || "—"}</p>
        </div>
      )}

      <form id="termo-devolucao-form" onSubmit={submeter} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Data de devolução</span>
          <input type="date" className={inputCls} value={form.data_devolucao} onChange={(e) => set("data_devolucao", e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Estado na devolução</span>
          <select className={inputCls} value={form.estado_devolucao} onChange={(e) => set("estado_devolucao", e.target.value)}>
            {ESTADOS_DEVOLUCAO.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Recebido por (Património)</span>
          <input className={inputCls} value={form.recebido_por} onChange={(e) => set("recebido_por", e.target.value)} placeholder="Deixe vazio para usar o utilizador atual" />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Observações</span>
          <textarea rows={3} className={inputCls} value={form.observacoes_devolucao} onChange={(e) => set("observacoes_devolucao", e.target.value)} placeholder="Avaria, falta de acessório, custos de reparação..." />
        </label>
      </form>
    </Modal>
  );
}
