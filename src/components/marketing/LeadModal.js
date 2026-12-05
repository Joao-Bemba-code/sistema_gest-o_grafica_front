"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";

const ORIGENS = ["Website", "Redes Sociais", "Indicação", "Evento", "Telefone", "Email", "Outro"];
const INTERESSES = ["Artes Gráficas", "Formação Profissional", "Soluções Digitais", "Outro"];
const PLATAFORMAS = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  x: "X",
  outro: "Outro",
};

// Identificação curta da publicação usada na lista de origem do lead.
function rotuloPublicacao(p) {
  const data = String(p.data_publicacao || "").split("-").reverse().join("/");
  const texto = String(p.conteudo || "").replace(/\s+/g, " ").slice(0, 40);
  return `${PLATAFORMAS[p.plataforma] || "Outro"} · ${data || "—"} — ${texto}`;
}

const ESTADOS = [
  { valor: "novo", label: "Novo" },
  { valor: "contactado", label: "Contactado" },
  { valor: "qualificado", label: "Qualificado" },
  { valor: "convertido", label: "Convertido" },
  { valor: "perdido", label: "Perdido" },
];

export default function LeadModal({ open, onClose, lead, publicacoes = [], unidades = [], onConfirm }) {
  const [form, setForm] = useState(() => ({
    nome: lead?.nome || "",
    empresa: lead?.empresa || "",
    email: lead?.email || "",
    telefone: lead?.telefone || "",
    origem: lead?.origem || "Website",
    publicacao_id: lead?.publicacao_id ? String(lead.publicacao_id) : "",
    interesse: lead?.interesse || (unidades.length ? unidades[0].nome : "Artes Gráficas"),
    estado: lead?.estado || "novo",
    responsavel: lead?.responsavel || "",
    data_registo: lead?.data_registo || new Date().toISOString().slice(0, 10),
    notas: lead?.notas || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const valida = () => {
    if (!String(form.nome || "").trim()) { setErro("Informe o nome do lead"); return false; }
    if (!String(form.telefone || "").trim() && !String(form.email || "").trim()) {
      setErro("Informe pelo menos um contacto (telefone ou email)");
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
      title={lead ? "Editar Lead" : "Novo Lead"}
      icon="person_add"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo}>
            <Icon name="check" className="text-lg" /> Guardar Lead
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Nome do Lead" obrigatorio>
            <input value={form.nome} onChange={(e) => set("nome", e.target.value)} className={inputCls} placeholder="Nome completo" />
          </FormField>
          <FormField label="Empresa">
            <input value={form.empresa} onChange={(e) => set("empresa", e.target.value)} className={inputCls} placeholder="Empresa / Organização" />
          </FormField>
          <FormField label="Telefone">
            <input value={form.telefone} onChange={(e) => set("telefone", e.target.value)} className={inputCls} placeholder="+244 9XX XXX XXX" />
          </FormField>
          <FormField label="Email">
            <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls} placeholder="email@empresa.ao" />
          </FormField>
          <FormField label="Origem" obrigatorio>
            <select value={form.origem} onChange={(e) => set("origem", e.target.value)} className={inputCls}>
              {ORIGENS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </FormField>
          <FormField label="Publicação de origem" hint="Liga o lead à publicação das redes sociais que o gerou.">
            <select value={form.publicacao_id} onChange={(e) => set("publicacao_id", e.target.value)} className={inputCls}>
              <option value="">Sem publicação</option>
              {publicacoes.map((p) => (
                <option key={p.id} value={p.id}>{rotuloPublicacao(p)}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Unidade de Negócio" hint="Unidade de negócio do cliente quando o lead for convertido.">
            <select value={form.interesse} onChange={(e) => set("interesse", e.target.value)} className={inputCls}>
              {(unidades.length ? unidades.map((u) => u.nome) : INTERESSES).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </FormField>
          <FormField label="Estado" hint="Ao marcar como Convertido, o lead é cadastrado automaticamente como cliente na área Comercial.">
            <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
              {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="Responsável">
            <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável pelo lead" />
          </FormField>
          <FormField label="Data de Registo" obrigatorio hint="SLA de 24h é calculado automaticamente a partir desta data.">
            <input type="date" value={form.data_registo} onChange={(e) => set("data_registo", e.target.value)} className={inputCls} />
          </FormField>
        </div>

        <FormField label="Notas">
          <textarea rows={3} value={form.notas} onChange={(e) => set("notas", e.target.value)} className={`${inputCls} resize-y`} placeholder="Informações adicionais sobre o lead..." />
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