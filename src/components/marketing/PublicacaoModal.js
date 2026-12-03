"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";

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

export default function PublicacaoModal({ open, onClose, publicacao, onConfirm }) {
  const [form, setForm] = useState(() => ({
    plataforma: publicacao?.plataforma || "instagram",
    data_publicacao: publicacao?.data_publicacao || new Date().toISOString().slice(0, 10),
    hora_publicacao: publicacao?.hora_publicacao || "",
    conteudo: publicacao?.conteudo || "",
    estado: publicacao?.estado || "agendada",
    alcance_meta: publicacao?.alcance_meta ?? "",
    alcance: publicacao?.alcance ?? "",
    responsavel: publicacao?.responsavel || "",
    observacoes: publicacao?.observacoes || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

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
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo}>
            <Icon name="check" className="text-lg" /> Guardar Publicação
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Plataforma" obrigatorio>
            <select value={form.plataforma} onChange={(e) => set("plataforma", e.target.value)} className={inputCls}>
              {PLATAFORMAS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="Estado">
            <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
              {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="Data da Publicação" obrigatorio>
            <input type="date" value={form.data_publicacao} onChange={(e) => set("data_publicacao", e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="Hora">
            <input type="time" value={form.hora_publicacao} onChange={(e) => set("hora_publicacao", e.target.value)} className={inputCls} />
          </FormField>
          <FormField label="Responsável">
            <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável" />
          </FormField>
          <FormField label="Alcance pretendido" hint="Meta de contas a alcançar (o que planeou).">
            <input type="number" min="0" value={form.alcance_meta} onChange={(e) => set("alcance_meta", e.target.value)} className={inputCls} placeholder="0" />
          </FormField>
          <FormField label="Alcance alcançado" hint="Nº real retirado das estatísticas da plataforma.">
            <input type="number" min="0" value={form.alcance} onChange={(e) => set("alcance", e.target.value)} className={inputCls} placeholder="0" />
          </FormField>
        </div>

        <FormField label="Conteúdo" obrigatorio>
          <textarea rows={4} value={form.conteudo} onChange={(e) => set("conteudo", e.target.value)} className={`${inputCls} resize-y`} placeholder="Escreva o conteúdo da publicação..." />
        </FormField>
        <FormField label="Observações">
          <textarea rows={2} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} className={`${inputCls} resize-y`} placeholder="Notas internas..." />
        </FormField>

        {erro && (
          <p role="alert" className="flex items-center gap-2 text-xs font-semibold text-destructive bg-destructive/10 rounded-xl px-3 py-2.5">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}