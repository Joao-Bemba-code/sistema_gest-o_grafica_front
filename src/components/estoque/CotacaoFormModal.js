"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import FornecedorSelect from "./FornecedorSelect";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls, toNum } from "@/lib/estoque";

export default function CotacaoFormModal({ open, onClose, fornecedores, materiais = [], onConfirm, limiteAprovacao = 0 }) {
  const [form, setForm] = useState({
    fornecedor: "",
    material_id: "",
    descricao: "",
    valor_total: "",
    prazo_entrega: "",
    validade: "",
    data_cotacao: new Date().toISOString().slice(0, 10),
    observacoes: "",
  });
  const [ficheiros, setFicheiros] = useState([]);
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const confirmar = async () => {
    setErro("");
    const fornecedorNome = String(form.fornecedor || "").trim();
    if (!fornecedorNome) { setErro("Informe o fornecedor da cotação"); return; }
    const fornecedor = (fornecedores || []).find((f) => String(f.nome).toLowerCase() === fornecedorNome.toLowerCase());
    const material = (materiais || []).find((m) => String(m.id) === String(form.material_id));
    const valorTotal = toNum(form.valor_total);
    if (!(valorTotal > 0)) { setErro("Informe o valor total da cotação"); return; }
    setSubmetendo(true);
    const ok = await onConfirm({
      fornecedor_id: fornecedor?.id || null,
      fornecedor_nome: fornecedorNome,
      material_id: material?.id || null,
      material_nome: material?.nome || null,
      descricao: form.descricao || material?.nome || "",
      valor_total: valorTotal,
      prazo_entrega: form.prazo_entrega,
      validade: form.validade || null,
      data_cotacao: form.data_cotacao || null,
      observacoes: form.observacoes,
    }, ficheiros);
    setSubmetendo(false);
    if (ok) onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Nova Cotação (RFQ)" icon="request_quote" footer={
      <>
        <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button type="button" onClick={confirmar} loading={submetendo}>Registar Cotação</Button>
      </>
    }>
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Registe a proposta do fornecedor e anexe o ficheiro da cotação (PDF/imagem). Pode associar a um material do stock (o preço base é preenchido) ou registar um serviço/compra direta.
          {limiteAprovacao > 0 && <> Cotações acima de {Number(limiteAprovacao).toLocaleString("pt-AO")} Kz exigem aprovação da Direção antes da compra.</>}
          {" "}Estas cotações podem ser importadas para o quadro comparativo da requisição (botão "Usar cotações registadas").
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Fornecedor" obrigatorio>
            <FornecedorSelect fornecedores={fornecedores || []} value={form.fornecedor} onChange={(v) => set("fornecedor", v)} placeholder="Nome do fornecedor" />
          </FormField>
          <FormField label="Data da cotação">
            <input type="date" className={inputCls} value={form.data_cotacao} onChange={(e) => set("data_cotacao", e.target.value)} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Material (stock) — opcional">
            <select className={inputCls} value={form.material_id} onChange={(e) => {
              const id = e.target.value;
              const mat = (materiais || []).find((m) => String(m.id) === id);
              // Preço base da compra: custo de aquisição (não o preço de venda).
              const precoMat = mat ? toNum(mat.custo_unit) || 0 : 0;
              setForm((f) => ({
                ...f,
                material_id: id,
                descricao: mat?.nome || f.descricao,
                valor_total: precoMat > 0 ? String(precoMat) : f.valor_total,
              }));
            }}>
              <option value="">Sem material / serviço ou compra direta</option>
              {(materiais || []).map((m) => (<option key={m.id} value={String(m.id)}>{m.nome} {m.codigo ? "(" + m.codigo + ")" : ""}</option>))}
            </select>
          </FormField>
          <FormField label="Descrição / item cotado">
            <input className={inputCls} value={form.descricao} onChange={(e) => set("descricao", e.target.value)} placeholder="Ex.: 10 resmas A4 80g / Serviço manutenção" />
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Valor total (Kz)">
            <NumeroInput className={inputCls} min={0} value={form.valor_total} onChange={(e) => set("valor_total", e.target.value)} placeholder="0" />
          </FormField>
          <FormField label="Prazo de entrega">
            <input className={inputCls} value={form.prazo_entrega} onChange={(e) => set("prazo_entrega", e.target.value)} placeholder="Ex.: 3 dias" />
          </FormField>
          <FormField label="Validade">
            <input type="date" className={inputCls} value={form.validade} onChange={(e) => set("validade", e.target.value)} />
          </FormField>
        </div>
        <FormField label="Anexar cotação (PDF/imagem)">
          <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" className={inputCls} onChange={(e) => setFicheiros(Array.from(e.target.files || []))} />
          {ficheiros.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{ficheiros.length} ficheiro(s) selecionado(s)</p>}
        </FormField>
        <FormField label="Observações">
          <textarea rows={2} className={inputCls} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} placeholder="Notas..." />
        </FormField>
        {erro && <p className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error-ink">{erro}</p>}
      </div>
    </Modal>
  );
}
