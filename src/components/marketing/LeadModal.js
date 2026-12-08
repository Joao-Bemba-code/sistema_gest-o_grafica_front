"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import PassosIndicador from "./PassosIndicador";

const ORIGENS = ["Website", "Redes Sociais", "Indicação", "Evento", "Telefone", "Email", "Outro"];
const CANAIS = [
  "WhatsApp Business (937 240 155)",
  "LinkedIn Institucional",
  "Instagram / Facebook",
  "E-mail (@kamatambu.com)",
  "Prospecção / Visita",
];
const TIPOS_CLIENTE = [
  "Instituição pública",
  "Empresa privada",
  "ONG",
  "Associação/Fundação",
  "Organismo internacional",
  "Particular",
  "Outro",
];
const INTERESSES = ["Artes Gráficas", "Formação Profissional", "Soluções Digitais", "Outro"];
const CREDITO = [
  { valor: "regular", label: "Regular" },
  { valor: "alerta", label: "Alerta (>120d)" },
  { valor: "bloqueado", label: "Bloqueado (>150d)" },
];
const TRIAGEM = [
  { valor: "", label: "Ainda não triado" },
  { valor: "qualificado", label: "Qualificado → converter em cliente" },
  { valor: "nutricao", label: "Em nutrição (aguardar orçamento)" },
  { valor: "descartado", label: "Descartado (fora de escopo/crédito)" },
];
const MODALIDADES = [
  "",
  "Cabimentação SIGFE",
  "Sinal 50% a 60%",
  "Pagamento a 100%",
];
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

const PASSOS = [
  "Identificação do lead e origem da captação",
  "Triagem técnica e enquadramento financeiro",
  "Decisão de triagem e encaminhamento comercial",
];

function Secao({ titulo, activo = true, children }) {
  if (!activo) return null;
  return (
    <section className="space-y-3">
      <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {titulo}
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function LeadModal({ open, onClose, lead, publicacoes = [], unidades = [], onConfirm }) {
  const [form, setForm] = useState(() => ({
    nome: lead?.nome || "",
    codigo: lead?.codigo || "",
    empresa: lead?.empresa || "",
    nif: lead?.nif || "",
    tipo_cliente: lead?.tipo_cliente || "Instituição pública",
    email: lead?.email || "",
    telefone: lead?.telefone || "",
    ponto_focal: lead?.ponto_focal || "",
    cargo: lead?.cargo || "",
    departamento: lead?.departamento || "",
    canal: lead?.canal || CANAIS[0],
    origem: lead?.origem || "Website",
    publicacao_id: lead?.publicacao_id ? String(lead.publicacao_id) : "",
    interesse: lead?.interesse || (unidades.length ? unidades[0].nome : "Artes Gráficas"),
    valor_estimado: lead?.valor_estimado ?? "",
    consulta_credito: lead?.consulta_credito || "regular",
    descricao_pedido: lead?.descricao_pedido || "",
    amostra_solicitada: lead?.amostra_solicitada || false,
    modalidade_pagamento: lead?.modalidade_pagamento || "",
    resultado_triagem: lead?.resultado_triagem || "",
    gestor_comercial: lead?.gestor_comercial || "",
    codigo_gerado: lead?.codigo_gerado || "",
    estado: lead?.estado || "novo",
    responsavel: lead?.responsavel || "",
    data_registo: lead?.data_registo || new Date().toISOString().slice(0, 10),
    notas: lead?.notas || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const [passo, setPasso] = useState(1);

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
          <Button variant="outline" onClick={() => (passo === 1 ? onClose() : setPasso((p) => p - 1))}>
            {passo === 1 ? "Cancelar" : "Anterior"}
          </Button>
          {passo < 3 ? (
            <Button onClick={() => setPasso((p) => Math.min(3, p + 1))}>
              Próximo <Icon name="arrow_forward" className="text-lg" />
            </Button>
          ) : (
            <Button onClick={confirmar} loading={submetendo}>
              <Icon name="check" className="text-lg" /> Guardar Lead
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <PassosIndicador titulos={PASSOS} passo={passo} setPasso={setPasso} />
        <Secao titulo="1. Identificação do lead e origem da captação" activo={passo === 1}>
          <FormField label="Código do Registo" hint="Gerado automaticamente (LEAD-AAAA-0000).">
            <input value={form.codigo} readOnly disabled className={inputCls} placeholder="Automático" />
          </FormField>
          <FormField label="Nome do Lead" obrigatorio>
            <input value={form.nome} onChange={(e) => set("nome", e.target.value)} className={inputCls} placeholder="Nome completo" />
          </FormField>
          <FormField label="Entidade / Órgão Público / Empresa">
            <input value={form.empresa} onChange={(e) => set("empresa", e.target.value)} className={inputCls} placeholder="Empresa / Organização" />
          </FormField>
          <FormField label="NIF da Entidade">
            <input value={form.nif} onChange={(e) => set("nif", e.target.value)} className={inputCls} placeholder="Ex.: 541236987" />
          </FormField>
          <FormField label="Tipo de Cliente">
            <select value={form.tipo_cliente} onChange={(e) => set("tipo_cliente", e.target.value)} className={inputCls}>
              {TIPOS_CLIENTE.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
          <FormField label="Canal de Origem">
            <select value={form.canal} onChange={(e) => set("canal", e.target.value)} className={inputCls}>
              {CANAIS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="Telefone">
            <input value={form.telefone} onChange={(e) => set("telefone", e.target.value)} className={inputCls} placeholder="+244 9XX XXX XXX" />
          </FormField>
          <FormField label="Email">
            <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls} placeholder="email@empresa.ao" />
          </FormField>
          <FormField label="Ponto Focal / Decisor">
            <input value={form.ponto_focal} onChange={(e) => set("ponto_focal", e.target.value)} className={inputCls} placeholder="Nome do interlocutor" />
          </FormField>
          <FormField label="Cargo / Departamento">
            <div className="grid grid-cols-2 gap-2">
              <input value={form.cargo} onChange={(e) => set("cargo", e.target.value)} className={inputCls} placeholder="Cargo" />
              <input value={form.departamento} onChange={(e) => set("departamento", e.target.value)} className={inputCls} placeholder="Departamento" />
            </div>
          </FormField>
          <FormField label="Origem">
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
        </Secao>

        <Secao titulo="2. Triagem técnica e enquadramento financeiro" activo={passo === 2}>
          <FormField label="Unidade de Negócio Executora" hint="Unidade do cliente quando o lead for convertido.">
            <select value={form.interesse} onChange={(e) => set("interesse", e.target.value)} className={inputCls}>
              {(unidades.length ? unidades.map((u) => u.nome) : INTERESSES).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </FormField>
          <FormField label="Valor Estimado (Kz)" hint="Faixa operacional padrão: 50.000,00 a 1.500.000,00 Kz.">
            <input type="number" min="0" value={form.valor_estimado} onChange={(e) => set("valor_estimado", e.target.value)} className={inputCls} placeholder="0,00" />
          </FormField>
          <FormField label="Consulta Prévia de Crédito">
            <select value={form.consulta_credito} onChange={(e) => set("consulta_credito", e.target.value)} className={inputCls}>
              {CREDITO.map((c) => <option key={c.valor} value={c.valor}>{c.label}</option>)}
            </select>
          </FormField>
          <FormField label="Modalidade de Pagamento Prevista">
            <select value={form.modalidade_pagamento} onChange={(e) => set("modalidade_pagamento", e.target.value)} className={inputCls}>
              {MODALIDADES.map((m) => <option key={m || "vazio"} value={m}>{m || "Não definida"}</option>)}
            </select>
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Descrição Resumida do Pedido / Especificação Inicial">
              <textarea rows={2} value={form.descricao_pedido} onChange={(e) => set("descricao_pedido", e.target.value)} className={`${inputCls} resize-y`} placeholder="Ex.: Orçamento e amostra física para lote de Agendas B5..." />
            </FormField>
          </div>
          <div className="flex items-center gap-3 sm:col-span-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={form.amostra_solicitada} onChange={(e) => set("amostra_solicitada", e.target.checked)} className="h-4 w-4 accent-primary" />
              <span className="font-medium text-foreground">Amostra física prévia solicitada (1 gratuita)</span>
            </label>
          </div>
        </Secao>

        <Secao titulo="3. Decisão de triagem e encaminhamento comercial" activo={passo === 3}>
          <FormField label="Resultado da Triagem">
            <select value={form.resultado_triagem} onChange={(e) => set("resultado_triagem", e.target.value)} className={inputCls}>
              {TRIAGEM.map((t) => <option key={t.valor || "vazio"} value={t.valor}>{t.label}</option>)}
            </select>
          </FormField>
          <FormField label="Gestor Comercial Designado">
            <input value={form.gestor_comercial} onChange={(e) => set("gestor_comercial", e.target.value)} className={inputCls} placeholder="Responsável comercial" />
          </FormField>
          <FormField label="Código Gerado no Módulo Comercial" hint="Cliente/proposta criados após conversão.">
            <input value={form.codigo_gerado} onChange={(e) => set("codigo_gerado", e.target.value)} className={inputCls} placeholder="CLI-2026-____ / PROP-2026-____" />
          </FormField>
          <FormField label="Estado" hint="Ao marcar como Convertido, o lead é cadastrado automaticamente como cliente.">
            <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
              {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
            </select>
          </FormField>
          <FormField label="Responsável">
            <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável pelo lead" />
          </FormField>
          <FormField label="Data de Registo" obrigatorio hint="SLA de 24h calculado automaticamente (meta interna: ≤ 15 min).">
            <input type="date" value={form.data_registo} onChange={(e) => set("data_registo", e.target.value)} className={inputCls} />
          </FormField>
        </Secao>

        {passo === 3 && (
          <FormField label="Notas">
            <textarea rows={2} value={form.notas} onChange={(e) => set("notas", e.target.value)} className={`${inputCls} resize-y`} placeholder="Informações adicionais sobre o lead..." />
          </FormField>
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
