"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import PassosIndicador from "./PassosIndicador";

const ESTADOS = [
  { valor: "activo", label: "Activo" },
  { valor: "inactivo", label: "Inactivo" },
];
const UNIDADES = [
  "UN-01 Artes Gráficas",
  "UN-02 Academia Kamatambu",
  "UN-03 Ateliê Tecnológico",
  "UN-04 Catálogo HORECA",
];

const PASSOS = [
  "Identificação no portefólio B2B",
  "Condições comerciais padrão",
  "Conformidade editorial",
];

export default function CatalogoModal({ open, onClose, item, onConfirm }) {
  const [form, setForm] = useState(() => ({
    nome: item?.nome || "",
    codigo: item?.codigo || "",
    categoria: item?.categoria || "",
    versao_editorial: item?.versao_editorial || "",
    unidade_portfolio: item?.unidade_portfolio || UNIDADES[0],
    setor: item?.setor || "",
    especificacoes: item?.especificacoes || "",
    descricao: item?.descricao || "",
    preco: item?.preco || "",
    unidade: item?.unidade || "",
    tiragem_minima: item?.tiragem_minima ?? "",
    prazo_entrega: item?.prazo_entrega || "",
    amostra_previa: item?.amostra_previa ?? true,
    regra_adjudicacao: item?.regra_adjudicacao || "",
    checklist: item?.checklist || "",
    destaque_b2: item?.destaque_b2 || false,
    estado: item?.estado || "activo",
    responsavel: item?.responsavel || "",
    observacoes: item?.observacoes || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const [passo, setPasso] = useState(1);

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const valida = () => {
    if (!String(form.nome || "").trim()) { setErro("Informe o nome do item"); return false; }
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
      title={item ? "Editar Item" : "Novo Item de Catálogo"}
      icon="category"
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
              <Icon name="check" className="text-lg" /> Guardar Item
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
            1. Identificação no portefólio B2B
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Código do Artigo B2B" hint="Gerado automaticamente (CAT-AAAA-0000).">
              <input value={form.codigo} readOnly disabled className={inputCls} placeholder="Automático" />
            </FormField>
            <FormField label="Designação Comercial" obrigatorio>
              <input value={form.nome} onChange={(e) => set("nome", e.target.value)} className={inputCls} placeholder="Nome do produto/serviço" />
            </FormField>
            <FormField label="Versão Editorial">
              <input value={form.versao_editorial} onChange={(e) => set("versao_editorial", e.target.value)} className={inputCls} placeholder="Ex.: Rev. 01 / 2026" />
            </FormField>
            <FormField label="Unidade / Linha de Portefólio">
              <select value={form.unidade_portfolio} onChange={(e) => set("unidade_portfolio", e.target.value)} className={inputCls}>
                {UNIDADES.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </FormField>
            <FormField label="Categoria">
              <input value={form.categoria} onChange={(e) => set("categoria", e.target.value)} className={inputCls} placeholder="Categoria" />
            </FormField>
            <FormField label="Setor">
              <input value={form.setor} onChange={(e) => set("setor", e.target.value)} className={inputCls} placeholder="Ex.: Hospitalar, Judicial, Escolar, HORECA" />
            </FormField>
          </div>
          <FormField label="Especificações Técnicas de Produção">
            <textarea rows={3} value={form.especificacoes} onChange={(e) => set("especificacoes", e.target.value)} className={`${inputCls} resize-y`} placeholder="Ex.: B5 (176 × 250 mm), papel 75 g/m², 336 págs., capa dura 2,0–2,5 mm..." />
          </FormField>
        </section>
        )}

        {passo === 2 && (
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            2. Condições comerciais padrão
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Preço Base (Kz)">
              <input type="number" value={form.preco} onChange={(e) => set("preco", e.target.value)} className={inputCls} placeholder="0,00" />
            </FormField>
            <FormField label="Unidade">
              <input value={form.unidade} onChange={(e) => set("unidade", e.target.value)} className={inputCls} placeholder="Ex.: un, m², hora" />
            </FormField>
            <FormField label="Tiragem Mínima">
              <input type="number" min="0" value={form.tiragem_minima} onChange={(e) => set("tiragem_minima", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Prazo de Entrega">
              <input value={form.prazo_entrega} onChange={(e) => set("prazo_entrega", e.target.value)} className={inputCls} placeholder="Ex.: 7 a 10 dias úteis" />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={form.amostra_previa} onChange={(e) => set("amostra_previa", e.target.checked)} className="h-4 w-4 accent-primary" />
              <span className="font-medium text-foreground">Amostra prévia (1 unidade gratuita)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={form.destaque_b2} onChange={(e) => set("destaque_b2", e.target.checked)} className="h-4 w-4 accent-primary" />
              <span className="font-medium text-foreground">Destaque B2 (portefólio empresarial)</span>
            </label>
          </div>
          <FormField label="Regra de Adjudicação">
            <textarea rows={2} value={form.regra_adjudicacao} onChange={(e) => set("regra_adjudicacao", e.target.value)} className={`${inputCls} resize-y`} placeholder="Ex.: Nota de cabimentação SIGFE assinada ou sinal de 50% a 60% após aprovação da amostra." />
          </FormField>
        </section>
        )}

        {passo === 3 && (
        <>
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            3. Conformidade editorial
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Checklist">
              <textarea rows={2} value={form.checklist} onChange={(e) => set("checklist", e.target.value)} className={`${inputCls} resize-y`} placeholder="Tipografia Montserrat 10–12 pt; paleta preto carvão/branco/cinza; contactos oficiais..." />
            </FormField>
            <FormField label="Estado">
              <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
                {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Responsável">
              <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável" />
            </FormField>
          </div>
        </section>
        <FormField label="Descrição">
          <textarea rows={2} value={form.descricao} onChange={(e) => set("descricao", e.target.value)} className={`${inputCls} resize-y`} placeholder="Descrição detalhada do item..." />
        </FormField>
        <FormField label="Observações">
          <textarea rows={2} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} className={`${inputCls} resize-y`} placeholder="Notas internas..." />
        </FormField>
        </>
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
