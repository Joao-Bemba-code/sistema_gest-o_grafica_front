"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import PassosIndicador from "./PassosIndicador";

const TIPOS = [
  { valor: "campanha", label: "Campanha" },
  { valor: "rede_social", label: "Rede Social" },
  { valor: "evento", label: "Evento" },
];
const ESTADOS = [
  { valor: "planeada", label: "Planeada" },
  { valor: "activa", label: "Activa" },
  { valor: "concluida", label: "Concluída" },
  { valor: "cancelada", label: "Cancelada" },
];

const PASSOS = [
  "Identificação da campanha",
  "Metas do mapa semanal",
  "Objetivo e observações",
];

export default function CampanhaModal({ open, onClose, campanha, unidades = [], onConfirm }) {
  const [form, setForm] = useState(() => ({
    nome: campanha?.nome || "",
    tipo: campanha?.tipo || "campanha",
    canal: campanha?.canal || "",
    unidade_beneficiaria: campanha?.unidade_beneficiaria || (unidades.length ? unidades[0].nome : ""),
    publico_alvo: campanha?.publico_alvo || "",
    objetivo: campanha?.objetivo || "",
    orcamento: campanha?.orcamento || "",
    meta_alcance: campanha?.meta_alcance ?? "",
    meta_leads: campanha?.meta_leads ?? "",
    meta_amostras: campanha?.meta_amostras ?? "",
    meta_encomendas: campanha?.meta_encomendas ?? "",
    data_inicio: campanha?.data_inicio || "",
    data_fim: campanha?.data_fim || "",
    estado: campanha?.estado || "planeada",
    responsavel: campanha?.responsavel || "",
    observacoes: campanha?.observacoes || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const [passo, setPasso] = useState(1);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const valida = () => {
    if (!String(form.nome || "").trim()) { setErro("Informe o nome da campanha"); return false; }
    if (form.data_inicio && form.data_fim && form.data_fim < form.data_inicio) {
      setErro("A data de fim não pode ser anterior à data de início");
      return false;
    }
    return true;
  };

  const confirmar = async () => {
    setErro("");
    if (!valida()) return;
    setSubmetendo(true);
    const ok = await onConfirm(form);
    setSubmetendo(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={campanha ? "Editar Campanha" : "Nova Campanha"}
      icon="rocket_launch"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={() => (passo === 1 ? onClose() : setPasso((p) => p - 1))}>
            {passo === 1 ? "Cancelar" : "Anterior"}
          </Button>
          {passo < 3 ? (
            <Button onClick={() => setPasso((p) => Math.min(3, p + 1))}>
              Próximo <Icon name="arrow_forward" className="text-lg" />
            </Button>
          ) : (
            <Button onClick={confirmar} loading={submetendo}>
              <Icon name="check" className="text-lg" /> Guardar Campanha
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <PassosIndicador titulos={PASSOS} passo={passo} setPasso={setPasso} />
        {passo === 1 && (
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            1. Identificação da campanha
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Código da Campanha" hint="Gerado automaticamente (CMP-MKT-AAAA-00).">
              <input value={campanha?.codigo || ""} readOnly disabled className={inputCls} placeholder="Automático" />
            </FormField>
            <FormField label="Designação da Campanha" obrigatorio>
              <input value={form.nome} onChange={(e) => set("nome", e.target.value)} className={inputCls} placeholder="Nome da campanha" />
            </FormField>
            <FormField label="Tipo" obrigatorio>
              <select value={form.tipo} onChange={(e) => set("tipo", e.target.value)} className={inputCls}>
                {TIPOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Unidade Beneficiária">
              {unidades.length ? (
                <select value={form.unidade_beneficiaria} onChange={(e) => set("unidade_beneficiaria", e.target.value)} className={inputCls}>
                  <option value="">Sem unidade</option>
                  {unidades.map((u) => <option key={u.id || u.nome} value={u.nome}>{u.nome}</option>)}
                </select>
              ) : (
                <input value={form.unidade_beneficiaria} onChange={(e) => set("unidade_beneficiaria", e.target.value)} className={inputCls} placeholder="Ex.: UN-01 Artes Gráficas" />
              )}
            </FormField>
            <FormField label="Canal">
              <input value={form.canal} onChange={(e) => set("canal", e.target.value)} className={inputCls} placeholder="Ex.: Facebook, Rádio, Outdoors" />
            </FormField>
            <FormField label="Orçamento Aprovado (Kz)">
              <input type="number" value={form.orcamento} onChange={(e) => set("orcamento", e.target.value)} className={inputCls} placeholder="0,00" />
            </FormField>
            <FormField label="Data de Início">
              <input type="date" value={form.data_inicio} onChange={(e) => set("data_inicio", e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Data de Término">
              <input type="date" value={form.data_fim} onChange={(e) => set("data_fim", e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Estado">
              <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
                {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Responsável">
              <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável pela campanha" />
            </FormField>
          </div>
          <FormField label="Público-Alvo">
            <textarea rows={2} value={form.publico_alvo} onChange={(e) => set("publico_alvo", e.target.value)} className={`${inputCls} resize-y`} placeholder="Ex.: Tribunais, procuradorias, escritórios de advocacia, ministérios..." />
          </FormField>
        </section>
        )}

        {passo === 2 && (
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            2. Metas do mapa semanal
          </h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <FormField label="Alcance">
              <input type="number" min="0" value={form.meta_alcance} onChange={(e) => set("meta_alcance", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Leads">
              <input type="number" min="0" value={form.meta_leads} onChange={(e) => set("meta_leads", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Amostras">
              <input type="number" min="0" value={form.meta_amostras} onChange={(e) => set("meta_amostras", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Encomendas">
              <input type="number" min="0" value={form.meta_encomendas} onChange={(e) => set("meta_encomendas", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
          </div>
        </section>
        )}

        {passo === 3 && (
        <div className="space-y-5">
        <FormField label="Objetivo">
          <textarea rows={2} value={form.objetivo} onChange={(e) => set("objetivo", e.target.value)} className={`${inputCls} resize-y`} placeholder="Objectivo da campanha..." />
        </FormField>
        <FormField label="Observações">
          <textarea rows={2} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} className={`${inputCls} resize-y`} placeholder="Notas internas..." />
        </FormField>
        </div>
        )}

        {erro && (
          <p role="alert" className="flex items-center gap-2 text-xs font-semibold text-destructive bg-destructive/10 rounded-xl px-3 py-2.5">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}
