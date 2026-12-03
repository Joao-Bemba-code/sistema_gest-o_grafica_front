"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";

const ESTADOS = [
  { valor: "activo", label: "Activo" },
  { valor: "inactivo", label: "Inactivo" },
];

export default function CatalogoModal({ open, onClose, item, onConfirm }) {
  const [form, setForm] = useState(() => ({
    nome: item?.nome || "",
    categoria: item?.categoria || "",
    descricao: item?.descricao || "",
    preco: item?.preco || "",
    unidade: item?.unidade || "",
    destaque_b2: item?.destaque_b2 || false,
    estado: item?.estado || "activo",
    responsavel: item?.responsavel || "",
    observacoes: item?.observacoes || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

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
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo}>
            <Icon name="check" className="text-lg" /> Guardar Item
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Nome do Item" obrigatorio>
            <input value={form.nome} onChange={(e) => set("nome", e.target.value)} className={inputCls} placeholder="Nome do produto/serviço" />
          </FormField>
          <FormField label="Categoria">
            <input value={form.categoria} onChange={(e) => set("categoria", e.target.value)} className={inputCls} placeholder="Categoria" />
          </FormField>
          <FormField label="Preço (Kz)">
            <input type="number" value={form.preco} onChange={(e) => set("preco", e.target.value)} className={inputCls} placeholder="0,00" />
          </FormField>
          <FormField label="Unidade">
            <input value={form.unidade} onChange={(e) => set("unidade", e.target.value)} className={inputCls} placeholder="Ex.: un, m², hora" />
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

        <div className="flex gap-3 pt-1">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.destaque_b2}
              onChange={(e) => set("destaque_b2", e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="text-foreground font-medium">Destaque B2 (portefólio empresarial)</span>
          </label>
        </div>

        <FormField label="Descrição">
          <textarea rows={3} value={form.descricao} onChange={(e) => set("descricao", e.target.value)} className={`${inputCls} resize-y`} placeholder="Descrição detalhada do item..." />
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