"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import PassosIndicador from "./PassosIndicador";

const PLATAFORMAS = [
  { valor: "instagram", label: "Instagram" },
  { valor: "facebook", label: "Facebook" },
  { valor: "linkedin", label: "LinkedIn" },
  { valor: "tiktok", label: "TikTok" },
  { valor: "x", label: "X (Twitter)" },
  { valor: "outro", label: "Outro" },
];
const ESTADOS = [
  { valor: "agendada", label: "Agendada" },
  { valor: "publicada", label: "Publicada" },
  { valor: "cancelada", label: "Cancelada" },
];

const PASSOS = [
  "Identificação da publicação",
  "Alcance e tráfego pago",
  "Conteúdo e checklist",
];

export default function PublicacaoModal({ open, onClose, publicacao, campanhas = [], onConfirm }) {
  const [form, setForm] = useState(() => ({
    plataforma: publicacao?.plataforma || "instagram",
    campanha_id: publicacao?.campanha_id ? String(publicacao.campanha_id) : "",
    data_publicacao: publicacao?.data_publicacao || new Date().toISOString().slice(0, 10),
    hora_publicacao: publicacao?.hora_publicacao || "",
    conteudo: publicacao?.conteudo || "",
    cta: publicacao?.cta || "",
    estado: publicacao?.estado || "agendada",
    alcance_meta: publicacao?.alcance_meta ?? "",
    alcance: publicacao?.alcance ?? "",
    verba_paga: publicacao?.verba_paga ?? "",
    ordem_pagamento: publicacao?.ordem_pagamento || "",
    aprovado_por: publicacao?.aprovado_por || "",
    checklist: publicacao?.checklist || "",
    responsavel: publicacao?.responsavel || "",
    observacoes: publicacao?.observacoes || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const [passo, setPasso] = useState(1);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const valida = () => {
    if (!String(form.conteudo || "").trim()) { setErro("Informe o conteúdo da publicação"); return false; }
    if (!form.data_publicacao) { setErro("Informe a data da publicação"); return false; }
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
      title={publicacao ? "Editar Publicação" : "Nova Publicação"}
      icon="share"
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
              <Icon name="check" className="text-lg" /> Guardar Publicação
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
            1. Identificação da publicação
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Código da Peça" hint="Gerado automaticamente (SOC-AAAA-0000).">
              <input value={publicacao?.codigo || ""} readOnly disabled className={inputCls} placeholder="Automático" />
            </FormField>
            <FormField label="Plataforma" obrigatorio>
              <select value={form.plataforma} onChange={(e) => set("plataforma", e.target.value)} className={inputCls}>
                {PLATAFORMAS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Campanha Associada">
              <select value={form.campanha_id} onChange={(e) => set("campanha_id", e.target.value)} className={inputCls}>
                <option value="">Sem campanha</option>
                {campanhas.map((c) => (
                  <option key={c.id} value={c.id}>{c.codigo ? `${c.codigo} — ` : ""}{c.nome}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Estado">
              <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
                {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Data Programada" obrigatorio>
              <input type="date" value={form.data_publicacao} onChange={(e) => set("data_publicacao", e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Hora">
              <input type="time" value={form.hora_publicacao} onChange={(e) => set("hora_publicacao", e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Responsável pela Execução">
              <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável" />
            </FormField>
            <FormField label="Aprovado Por">
              <input value={form.aprovado_por} onChange={(e) => set("aprovado_por", e.target.value)} className={inputCls} placeholder="Aprovação (Bandeja 01)" />
            </FormField>
          </div>
        </section>
        )}

        {passo === 2 && (
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            2. Alcance e tráfego pago
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Alcance Pretendido" hint="Meta de contas a alcançar.">
              <input type="number" min="0" value={form.alcance_meta} onChange={(e) => set("alcance_meta", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Alcance Alcançado" hint="Nº real das estatísticas.">
              <input type="number" min="0" value={form.alcance} onChange={(e) => set("alcance", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Verba Paga (Kz)">
              <input type="number" min="0" value={form.verba_paga} onChange={(e) => set("verba_paga", e.target.value)} className={inputCls} placeholder="0,00" />
            </FormField>
            <FormField label="Ordem de Pagamento">
              <input value={form.ordem_pagamento} onChange={(e) => set("ordem_pagamento", e.target.value)} className={inputCls} placeholder="Ex.: KSCP-TES-F03/____" />
            </FormField>
          </div>
        </section>
        )}

        {passo === 3 && (
        <div className="space-y-5">
        <FormField label="Conteúdo / Legenda Oficial" obrigatorio>
          <textarea rows={4} value={form.conteudo} onChange={(e) => set("conteudo", e.target.value)} className={`${inputCls} resize-y`} placeholder="Escreva o conteúdo da publicação..." />
        </FormField>
        <FormField label="Chamada para Ação (CTA)">
          <input value={form.cta} onChange={(e) => set("cta", e.target.value)} className={inputCls} placeholder="Ex.: WhatsApp 937 240 155 | comercial@kamatambu.com" />
        </FormField>
        <FormField label="Checklist antes de Publicar">
          <textarea rows={2} value={form.checklist} onChange={(e) => set("checklist", e.target.value)} className={`${inputCls} resize-y`} placeholder="Arte final aprovada na Bandeja 01; logótipo discreto; domínio e telefone conferidos." />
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
