"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import FornecedorSelect from "./FornecedorSelect";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls, toNum } from "@/lib/estoque";
import { FormField } from "@/components/ui/FormField";

function vencimentoPadrao() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

// Compra usa o custo de aquisição, nunca o preço de venda (custo + margem).
function precoSugerido(material) {
  if (!material) return "";
  const valor = material.custo_unit ?? material.preco_compra ?? material.preco_custo ?? material.preco ?? "";
  return valor === "" || valor == null ? "" : String(valor);
}

export default function PedidoFormModal({ open, onClose, fornecedores, materiais, materialInicial, nomeUsuario, onConfirm, podeAprovar = false }) {
  const inicial = materialInicial || {};
  const itensIniciais = Array.isArray(inicial.itens) && inicial.itens.length
    ? inicial.itens.map((i) => ({
        material_id: i.material_id != null ? String(i.material_id) : "",
        descricao: i.descricao || i.nome || "",
        quantidade: i.quantidade != null ? String(i.quantidade) : "",
        preco_unit: i.preco_unit != null ? String(i.preco_unit) : "",
      }))
    : [{
        material_id: inicial.id != null ? String(inicial.id) : "",
        descricao: "",
        quantidade: "",
        preco_unit: precoSugerido(inicial.material || inicial),
      }];
  const [form, setForm] = useState(() => ({
    fornecedor: inicial.fornecedor || "",
    moeda: inicial.moeda || "AOA",
    cambio: inicial.cambio != null ? String(inicial.cambio) : "1",
    solicitado_por: nomeUsuario || "",
    observacoes: inicial.observacoes || "",
    forma_pagamento: "a_vista",
    data_vencimento: "",
    compra_direta: !!inicial.compra_direta,
    cotacao_id: inicial.cotacao_id || null,
    aprovar_agora: false,
    itens: itensIniciais,
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  const setItem = (idx, campo, valor) =>
    setForm((f) => ({
      ...f,
      itens: f.itens.map((item, i) => (i === idx ? { ...item, [campo]: valor } : item)),
    }));

  const adicionarItem = () =>
    setForm((f) => ({ ...f, itens: [...f.itens, { material_id: "", descricao: "", quantidade: "", preco_unit: "" }] }));

  const removerItem = (idx) =>
    setForm((f) => ({ ...f, itens: f.itens.filter((_, i) => i !== idx) }));

  const trocarMaterial = (idx, id) => {
    const material = (materiais || []).find((m) => String(m.id) === String(id));
    setForm((f) => ({
      ...f,
      itens: f.itens.map((item, i) =>
        i === idx
          ? { ...item, material_id: id, preco_unit: necessitaImportacao ? "0" : (precoSugerido(material) || item.preco_unit) }
          : item
      ),
    }));
  };

  const alterarPagamento = (forma) =>
    setForm((f) => ({
      ...f,
      forma_pagamento: forma,
      data_vencimento: forma === "credito" ? f.data_vencimento || vencimentoPadrao() : "",
    }));

  const itensValidos = form.itens.filter((i) => i.material_id && toNum(i.quantidade) > 0);
  const fornecedorSelecionado = (fornecedores || []).find((f) => String(f.nome || f.razao_social || "").trim().toLowerCase() === String(form.fornecedor || "").trim().toLowerCase());
  // Fornecedor internacional ou transitário: a compra passa por importação.
  // A requisição leva só o material e a quantidade; o preço entra no processo
  // de importação. A aprovação é a mesma de uma compra normal.
  const necessitaImportacao = !!fornecedorSelecionado && (fornecedorSelecionado.ambito === "internacional" || fornecedorSelecionado.despachante_aduaneiro === true || fornecedorSelecionado.despachante_aduaneiro === 1 || fornecedorSelecionado.despachante_aduaneiro === "1" || fornecedorSelecionado.despachante_aduaneiro === "true");
  const moedaExibida = necessitaImportacao ? (form.moeda || "AOA") : "AOA";
  const totalPedido = itensValidos.reduce((s, i) => s + toNum(i.quantidade) * toNum(i.preco_unit), 0);

  const valida = () => {
    if (!String(form.fornecedor || "").trim()) { setErro("Informe o fornecedor do pedido"); return false; }
    if (!itensValidos.length) { setErro("Adicione pelo menos um material com quantidade"); return false; }
    if (!necessitaImportacao) {
      const semPreco = itensValidos.find((i) => !(toNum(i.preco_unit) > 0));
      if (semPreco) {
        const material = (materiais || []).find((m) => String(m.id) === String(semPreco.material_id));
        setErro(`Informe o preço unitário de ${material?.nome || "todos os materiais"} — toda compra deve ter preço.`);
        return false;
      }
    }
    if (!necessitaImportacao && form.forma_pagamento === "credito" && !form.data_vencimento) {
      setErro("Informe a data de vencimento do crédito");
      return false;
    }
    return true;
  };

  const confirmar = async () => {
    setErro("");
    if (!valida()) return;
    const fornecedorNome = String(form.fornecedor).trim();
    const fornecedor = fornecedores.find((f) => String(f.nome).toLowerCase() === fornecedorNome.toLowerCase());
    const itens = itensValidos.map((i) => ({
      material_id: Number(i.material_id),
      quantidade: String(i.quantidade),
      preco_unit: necessitaImportacao ? "0" : String(toNum(i.preco_unit)),
    }));
    setSubmetendo(true);
    const ok = await onConfirm({
      fornecedor_id: fornecedor?.id || null,
      fornecedor_nome: fornecedorNome,
      solicitado_por: form.solicitado_por,
      observacoes: form.observacoes,
      moeda: moedaExibida,
      cambio: 1,
      importacao: necessitaImportacao,
      forma_pagamento: necessitaImportacao ? null : form.forma_pagamento,
      data_vencimento: !necessitaImportacao && form.forma_pagamento === "credito" ? form.data_vencimento : null,
      itens,
    });
    setSubmetendo(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nova Requisição de Compra (RC)"
      icon="shopping_cart"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo}>
            <Icon name="check" className="text-lg" /> Guardar Pedido
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Fornecedor" obrigatorio>
            <FornecedorSelect
              value={form.fornecedor}
              onChange={(v) => setForm((f) => ({ ...f, fornecedor: v }))}
              fornecedores={fornecedores}
              placeholder="Procurar fornecedor ou escrever novo..."
              required
            />
          </FormField>
          <FormField label="Solicitado por">
            <input value={form.solicitado_por} onChange={(e) => setForm((f) => ({ ...f, solicitado_por: e.target.value }))} className={inputCls} placeholder="Responsável pelo pedido" />
          </FormField>
          {necessitaImportacao && (
            <FormField label="Moeda">
              <select value={form.moeda} onChange={(e) => setForm((f) => ({ ...f, moeda: e.target.value }))} className={inputCls}>
                <option value="AOA">AOA — Kwanza</option>
                <option value="EUR">EUR — Euro</option>
                <option value="USD">USD — Dólar</option>
              </select>
            </FormField>
          )}
        </div>

        {necessitaImportacao && (
          <p className="flex items-start gap-2 rounded-xl border border-info/30 bg-info/10 px-3 py-2.5 text-xs text-info-ink">
            <Icon name="flight_land" className="mt-px text-base shrink-0" />
            <span>
              Fornecedor internacional ou transitário: esta requisição segue por importação.
              Indique só o material e a quantidade. O preço e os custos entram no processo de importação.
            </span>
          </p>
        )}

        <div className="rounded-xl border border-border/60 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-muted/50 border-b border-border/60">
            <p className="text-xs font-medium text-muted-foreground tracking-wider">
              {necessitaImportacao ? "Materiais do pedido — preço na importação" : "Materiais do pedido — preço obrigatório"}
            </p>
            <Button type="button" size="sm" variant="outline" onClick={adicionarItem}>
              <Icon name="add" className="text-base" /> Adicionar material
            </Button>
          </div>
          <div className="divide-y divide-border/60">
            {form.itens.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 px-4 py-3 items-end">
                <div className={necessitaImportacao ? "sm:col-span-7" : "sm:col-span-4"}>
                  <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Material</span>
                  <select
                    value={item.material_id}
                    onChange={(e) => trocarMaterial(idx, e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Seleccionar material...</option>
                    {materiais.map((m) => (
                      <option key={m.id} value={m.id}>{m.nome} {m.unidade ? `(${m.unidade})` : ""}</option>
                    ))}
                  </select>
                </div>
                <div className={necessitaImportacao ? "sm:col-span-3" : "sm:col-span-2"}>
                  <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Quantidade</span>
                  <NumeroInput value={item.quantidade} onChange={(e) => setItem(idx, "quantidade", e.target.value)} className={inputCls} placeholder="0" />
                </div>
                {!necessitaImportacao && (
                  <>
                    <div className="sm:col-span-3">
                      <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Preço unit. ({moedaExibida}) *</span>
                      <NumeroInput value={item.preco_unit} onChange={(e) => setItem(idx, "preco_unit", e.target.value)} className={inputCls} placeholder="0,00" />
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Total ({moedaExibida})</span>
                      <input readOnly value={toNum(toNum(item.quantidade) * toNum(item.preco_unit)).toLocaleString("pt-AO", { maximumFractionDigits: 2 })} className={`${inputCls} tabular-nums`} />
                    </div>
                  </>
                )}
                <div className="sm:col-span-1 flex justify-end">
                  {form.itens.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removerItem(idx)}
                      aria-label="Remover material"
                      className="w-8 h-8 rounded border border-error/30 bg-error/10 text-error-ink hover:bg-error hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Icon name="close" className="text-base" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-border/60 bg-muted/30">
            <span className="text-xs font-medium text-muted-foreground tracking-wider">Total da compra</span>
            <span className={necessitaImportacao ? "text-xs font-semibold text-info-ink" : "text-sm font-bold tabular-nums text-foreground"}>
              {necessitaImportacao
                ? "Definido no processo de importação"
                : `${totalPedido.toLocaleString("pt-AO", { maximumFractionDigits: 2 })} ${moedaExibida}`}
            </span>
          </div>
        </div>

        {necessitaImportacao ? (
          <p className="rounded-xl border border-border/60 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
            O pagamento é tratado no processo de importação (despachante, câmbio e custos).
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Forma de pagamento" obrigatorio>
              <select value={form.forma_pagamento} onChange={(e) => alterarPagamento(e.target.value)} className={inputCls}>
                <option value="a_vista">À vista (paga agora)</option>
                <option value="credito">Crédito do fornecedor (pagar depois)</option>
              </select>
            </FormField>
            {form.forma_pagamento === "credito" && (
              <FormField label="Data de vencimento" obrigatorio>
                <input type="date" value={form.data_vencimento} onChange={(e) => setForm((f) => ({ ...f, data_vencimento: e.target.value }))} className={inputCls} />
              </FormField>
            )}
          </div>
        )}

        <FormField label="Observações">
          <textarea
            rows={2}
            value={form.observacoes}
            onChange={(e) => setForm((f) => ({ ...f, observacoes: e.target.value }))}
            className={`${inputCls} resize-none`}
            placeholder="Condições de entrega, prazo do crédito, notas para o fornecedor..."
          />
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
