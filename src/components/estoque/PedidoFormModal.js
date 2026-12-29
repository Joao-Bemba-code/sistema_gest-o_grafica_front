"use client";

import { useEffect, useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import FornecedorSelect from "./FornecedorSelect";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls, toNum } from "@/lib/estoque";
import { FormField } from "@/components/ui/FormField";
import { obterParametros } from "@/services/pedidos";

function vencimentoPadrao() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function kz(v) {
  return Number(v || 0).toLocaleString("pt-AO", { maximumFractionDigits: 2 });
}

// Compra usa o custo de aquisição, nunca o preço de venda (custo + margem).
function precoSugerido(material) {
  if (!material) return "";
  const valor = material.custo_unit ?? material.preco_compra ?? material.preco_custo ?? material.preco ?? "";
  return valor === "" || valor == null ? "" : String(valor);
}

// O valor da cotação escolhida passa a ser o total da compra: distribui esse
// total pelos itens (proporcional ao valor actual de cada linha) para que o
// preço unitário e o total da requisição fiquem coerentes com a cotação.
function aplicarValoresCotacao(itens, cotacao) {
  const valorTotal = toNum(cotacao?.valor_total);
  if (!(valorTotal > 0) || !Array.isArray(itens) || !itens.length) return itens;
  const totaisLinha = itens.map((i) => toNum(i.quantidade) * toNum(i.preco_unit));
  const somaTotais = totaisLinha.reduce((s, v) => s + v, 0);
  const quantidades = itens.map((i) => toNum(i.quantidade));
  const somaQuantidades = quantidades.reduce((s, v) => s + v, 0);
  const pesos = somaTotais > 0
    ? totaisLinha
    : somaQuantidades > 0
      ? quantidades
      : itens.map(() => 1);
  const somaPesos = pesos.reduce((s, v) => s + v, 0) || 1;
  let acumulado = 0;
  return itens.map((item, idx) => {
    const ultimo = idx === itens.length - 1;
    const valorLinha = ultimo
      ? Math.max(0, valorTotal - acumulado)
      : Number(((valorTotal * pesos[idx]) / somaPesos).toFixed(2));
    if (!ultimo) acumulado = Number((acumulado + valorLinha).toFixed(2));
    const quantidade = toNum(item.quantidade);
    const precoUnit = quantidade > 0 ? Number((valorLinha / quantidade).toFixed(2)) : toNum(item.preco_unit);
    return { ...item, preco_unit: String(precoUnit) };
  });
}

const PRIORIDADES = [
  { valor: "normal", label: "Normal" },
  { valor: "urgente", label: "Urgente" },
  { valor: "reposicao", label: "Reposição de stock" },
];

const LINHA_COTACAO_VAZIA = () => ({
  fornecedor: "",
  valor_total: "",
  prazo_entrega: "",
  condicao_pagamento: "",
  selecionada: false,
});

function cotacoesIniciais(inicial) {
  const lista = Array.isArray(inicial.cotacoes) ? inicial.cotacoes : [];
  const linhas = lista.map((c) => ({
    fornecedor: c.fornecedor || c.fornecedor_nome || "",
    valor_total: c.valor_total != null ? String(c.valor_total) : "",
    prazo_entrega: c.prazo_entrega || "",
    condicao_pagamento: c.condicao_pagamento || "",
    selecionada: !!c.selecionada,
  }));
  while (linhas.length < 3) linhas.push(LINHA_COTACAO_VAZIA());
  return linhas;
}

export default function PedidoFormModal({ open, onClose, fornecedores, materiais, materialInicial, nomeUsuario, onConfirm, podeAprovar = false }) {
  const inicial = materialInicial || {};
  const itensIniciais = Array.isArray(inicial.itens) && inicial.itens.length
    ? inicial.itens.map((i) => ({
        material_id: i.material_id != null ? String(i.material_id) : "",
        descricao: i.descricao || i.nome || "",
        quantidade: i.quantidade != null ? String(i.quantidade) : "",
        data_necessaria: i.data_necessaria || "",
        preco_unit: i.preco_unit != null ? String(i.preco_unit) : "",
      }))
    : [{
        material_id: inicial.id != null ? String(inicial.id) : "",
        descricao: "",
        quantidade: "",
        data_necessaria: "",
        preco_unit: precoSugerido(inicial.material || inicial),
      }];
  const [form, setForm] = useState(() => ({
    fornecedor: inicial.fornecedor || "",
    setor_solicitante: inicial.setor_solicitante || "",
    solicitado_por: inicial.solicitado_por || nomeUsuario || "",
    prioridade: inicial.prioridade || "normal",
    justificativa: inicial.justificativa || "",
    cotado_por: inicial.cotado_por || nomeUsuario || "",
    data_pedido: inicial.data_pedido || hojeISO(),
    moeda: inicial.moeda || "AOA",
    cambio: inicial.cambio != null ? String(inicial.cambio) : "1",
    observacoes: inicial.observacoes || "",
    forma_pagamento: "a_vista",
    data_vencimento: "",
    compra_direta: !!inicial.compra_direta,
    cotacao_id: inicial.cotacao_id || null,
    aprovar_agora: false,
    itens: itensIniciais,
    cotacoes: cotacoesIniciais(inicial),
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const [parametros, setParametros] = useState(null);

  // Parâmetros de compras (alçada e cotações obrigatórias) definidos em Configurações.
  useEffect(() => {
    if (!open) return;
    let ativo = true;
    obterParametros()
      .then((p) => { if (ativo) setParametros(p); })
      .catch(() => {});
    return () => { ativo = false; };
  }, [open]);

  // Só fornecedores activos (não inactivos nem anulados) podem receber cotações.
  const fornecedoresAtivos = useMemo(
    () => (fornecedores || []).filter((f) => (f.nome || f.razao_social) && f.ativo !== false && !f.anulado),
    [fornecedores]
  );

  const setItem = (idx, campo, valor) =>
    setForm((f) => ({
      ...f,
      itens: f.itens.map((item, i) => (i === idx ? { ...item, [campo]: valor } : item)),
    }));

  const adicionarItem = () =>
    setForm((f) => ({ ...f, itens: [...f.itens, { material_id: "", descricao: "", quantidade: "", data_necessaria: "", preco_unit: "" }] }));

  const removerItem = (idx) =>
    setForm((f) => ({ ...f, itens: f.itens.filter((_, i) => i !== idx) }));

  const trocarMaterial = (idx, id) => {
    const material = (materiais || []).find((m) => String(m.id) === String(id));
    setForm((f) => ({
      ...f,
      itens: f.itens.map((item, i) =>
        i === idx
          ? {
              ...item,
              material_id: id,
              descricao: material?.nome || item.descricao,
              preco_unit: precoSugerido(material) || item.preco_unit,
            }
          : item
      ),
    }));
  };

  const setCotacao = (idx, campo, valor) =>
    setForm((f) => {
      const cotacoes = f.cotacoes.map((c, i) => (i === idx ? { ...c, [campo]: valor } : c));
      const alterada = cotacoes[idx];
      const mexeuNoPrecoOuFornecedor = campo === "valor_total" || campo === "fornecedor";
      if (alterada?.selecionada && mexeuNoPrecoOuFornecedor) {
        return {
          ...f,
          cotacoes,
          fornecedor: campo === "fornecedor" ? String(valor || "") : f.fornecedor,
          itens: campo === "valor_total" ? aplicarValoresCotacao(f.itens, alterada) : f.itens,
        };
      }
      return { ...f, cotacoes };
    });

  // Só uma cotação pode ser a escolhida (seleção única). Ao escolher, o
  // fornecedor e os preços dos itens passam a refletir a cotação selecionada.
  const escolherCotacao = (idx) =>
    setForm((f) => {
      const cotacoes = f.cotacoes.map((c, i) => ({ ...c, selecionada: i === idx ? !c.selecionada : false }));
      const escolhida = cotacoes[idx];
      if (escolhida?.selecionada) {
        return {
          ...f,
          cotacoes,
          fornecedor: escolhida.fornecedor ? String(escolhida.fornecedor) : f.fornecedor,
          itens: aplicarValoresCotacao(f.itens, escolhida),
        };
      }
      return { ...f, cotacoes };
    });

  const adicionarCotacao = () =>
    setForm((f) => ({ ...f, cotacoes: [...f.cotacoes, LINHA_COTACAO_VAZIA()] }));

  const removerCotacao = (idx) =>
    setForm((f) => ({
      ...f,
      cotacoes: f.cotacoes.length > 1 ? f.cotacoes.filter((_, i) => i !== idx) : f.cotacoes,
    }));

  const alterarPagamento = (forma) =>
    setForm((f) => ({
      ...f,
      forma_pagamento: forma,
      data_vencimento: forma === "credito" ? f.data_vencimento || vencimentoPadrao() : "",
    }));

  const compraDireta = !!form.compra_direta;
  const itensValidos = form.itens.filter((i) => {
    if (!(toNum(i.quantidade) > 0)) return false;
    if (compraDireta && !i.material_id) return String(i.descricao || "").trim().length > 0;
    return !!i.material_id;
  });
  const fornecedorSelecionado = (fornecedores || []).find((f) => String(f.nome || f.razao_social || "").trim().toLowerCase() === String(form.fornecedor || "").trim().toLowerCase());
  // Fornecedor internacional ou transitário: a compra passa por importação.
  const necessitaImportacao = !!fornecedorSelecionado && (fornecedorSelecionado.ambito === "internacional" || fornecedorSelecionado.despachante_aduaneiro === true || fornecedorSelecionado.despachante_aduaneiro === 1 || fornecedorSelecionado.despachante_aduaneiro === "1" || fornecedorSelecionado.despachante_aduaneiro === "true");
  const moedaExibida = necessitaImportacao ? (form.moeda || "AOA") : "AOA";
  const totalPedido = itensValidos.reduce((s, i) => s + toNum(i.quantidade) * toNum(i.preco_unit), 0);
  const cotacoesPreenchidas = form.cotacoes.filter((c) => String(c.fornecedor || "").trim());
  const cotacaoSelecionada = cotacoesPreenchidas.find((c) => c.selecionada);
  const cotacoesAcima = Number(parametros?.cotacoesAcima) || 0;
  const minCotacoes = Number(parametros?.minCotacoes) || 0;
  const exigeCotacoes = !necessitaImportacao && !compraDireta && cotacoesAcima > 0 && minCotacoes > 0 && totalPedido > cotacoesAcima;
  const faltaCotacoes = exigeCotacoes ? Math.max(0, minCotacoes - cotacoesPreenchidas.length) : 0;
  const limiteDirecao = Number(parametros?.limiteDirecao) || 0;
  const exigeDirecao = limiteDirecao > 0 && totalPedido > limiteDirecao;

  const valida = () => {
    if (!String(form.fornecedor || "").trim()) { setErro("Informe o fornecedor do pedido"); return false; }
    if (!itensValidos.length) {
      setErro(compraDireta
        ? "Adicione pelo menos um item com descrição (ou material) e quantidade"
        : "Adicione pelo menos um material com quantidade");
      return false;
    }
    if (!necessitaImportacao) {
      const semPreco = itensValidos.find((i) => !(toNum(i.preco_unit) > 0));
      if (semPreco) {
        const material = (materiais || []).find((m) => String(m.id) === String(semPreco.material_id));
        setErro(`Informe o preço unitário de ${material?.nome || semPreco.descricao || "todos os itens"} — toda compra deve ter preço.`);
        return false;
      }
    }
    if (!necessitaImportacao && form.compra_direta && form.forma_pagamento === "credito" && !form.data_vencimento) {
      setErro("Informe a data de vencimento do crédito");
      return false;
    }
    if (exigeCotacoes) {
      if (faltaCotacoes > 0) {
        setErro(`Compras acima de ${kz(cotacoesAcima)} Kz exigem pelo menos ${minCotacoes} cotações no quadro comparativo (faltam ${faltaCotacoes}).`);
        return false;
      }
      if (!cotacaoSelecionada) {
        setErro("Marque a cotação selecionada (a escolhida) no quadro comparativo.");
        return false;
      }
    } else if (cotacoesPreenchidas.length > 0 && !cotacaoSelecionada) {
      setErro("No quadro de cotações, marque a cotação selecionada (a escolhida) ou limpe as linhas.");
      return false;
    }
    return true;
  };

  const confirmar = async () => {
    setErro("");
    if (!valida()) return;
    const fornecedorNome = String(form.fornecedor).trim();
    const fornecedor = (fornecedores || []).find((f) => String(f.nome || "").toLowerCase() === fornecedorNome.toLowerCase());
    const itens = itensValidos.map((i) => ({
      material_id: i.material_id ? Number(i.material_id) : null,
      nome: compraDireta ? String(i.descricao || "").trim() : undefined,
      quantidade: String(i.quantidade),
      data_necessaria: i.data_necessaria || null,
      preco_unit: necessitaImportacao ? "0" : String(toNum(i.preco_unit)),
    }));
    const cotacoes = cotacoesPreenchidas.map((c) => {
      const f = fornecedoresAtivos.find((x) => String(x.nome || "").trim().toLowerCase() === String(c.fornecedor || "").trim().toLowerCase());
      return {
        fornecedor_id: f?.id || null,
        fornecedor: String(c.fornecedor).trim(),
        valor_total: toNum(c.valor_total),
        prazo_entrega: c.prazo_entrega,
        condicao_pagamento: c.condicao_pagamento,
        selecionada: !!c.selecionada,
      };
    });
    setSubmetendo(true);
    const ok = await onConfirm({
      fornecedor_id: fornecedor?.id || null,
      fornecedor_nome: fornecedorNome,
      solicitado_por: form.solicitado_por,
      setor_solicitante: form.setor_solicitante,
      prioridade: form.prioridade,
      justificativa: form.justificativa,
      cotado_por: form.cotado_por,
      data_pedido: form.data_pedido || undefined,
      observacoes: form.observacoes,
      moeda: moedaExibida,
      cambio: 1,
      importacao: necessitaImportacao,
      compra_direta: necessitaImportacao ? false : compraDireta,
      forma_pagamento: necessitaImportacao ? null : form.forma_pagamento,
      data_vencimento: !necessitaImportacao && form.forma_pagamento === "credito" ? form.data_vencimento : null,
      cotacoes: cotacoes.length ? cotacoes : null,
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
      description="Ficha CMP-REQ-001 — identifique o pedido, os materiais e o quadro de cotações."
      icon="shopping_cart"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo}>
            <Icon name="check" className="text-lg" /> Guardar Requisição
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Fornecedor" obrigatorio>
            <FornecedorSelect
              value={form.fornecedor}
              onChange={(v) => setForm((f) => ({ ...f, fornecedor: v }))}
              fornecedores={fornecedores}
              placeholder="Procurar fornecedor activo ou escrever novo..."
              required
            />
          </FormField>
          <FormField label="Setor Solicitante">
            <input
              value={form.setor_solicitante}
              onChange={(e) => setForm((f) => ({ ...f, setor_solicitante: e.target.value }))}
              className={inputCls}
              placeholder="Ex: Produção, Administração, Stock..."
            />
          </FormField>
          <FormField label="Data do Pedido">
            <input
              type="date"
              value={form.data_pedido}
              onChange={(e) => setForm((f) => ({ ...f, data_pedido: e.target.value }))}
              className={inputCls}
            />
          </FormField>
          <FormField label="Solicitante">
            <input
              value={form.solicitado_por}
              onChange={(e) => setForm((f) => ({ ...f, solicitado_por: e.target.value }))}
              className={inputCls}
              placeholder="Responsável pelo pedido"
            />
          </FormField>
          <FormField label="Prioridade">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Prioridade do pedido">
              {PRIORIDADES.map((p) => {
                const ativo = form.prioridade === p.valor;
                return (
                  <button
                    key={p.valor}
                    type="button"
                    aria-pressed={ativo}
                    onClick={() => setForm((f) => ({ ...f, prioridade: p.valor }))}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                      ativo
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-accent"
                    }`}
                  >
                    {ativo && <Icon name="check" className="text-sm" />}
                    {p.label}
                  </button>
                );
              })}
            </div>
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

        {!necessitaImportacao && (
          <div className="rounded-xl border border-border/60 p-1.5 bg-muted/30">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" role="group" aria-label="Tipo de compra">
              <button
                type="button"
                aria-pressed={!compraDireta}
                onClick={() => setForm((f) => ({ ...f, compra_direta: false }))}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  !compraDireta ? "border-primary bg-card shadow-sm" : "border-transparent hover:bg-card/60"
                }`}
              >
                <Icon name={!compraDireta ? "radio_button_checked" : "radio_button_unchecked"} className={`mt-px text-base shrink-0 ${!compraDireta ? "text-primary" : "text-muted-foreground"}`} />
                <span>
                  <span className="block text-xs font-bold text-foreground">Compra para Stock</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">Material registado. Na receção, as quantidades entram automaticamente no Stock.</span>
                </span>
              </button>
              <button
                type="button"
                aria-pressed={compraDireta}
                onClick={() => setForm((f) => ({ ...f, compra_direta: true }))}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  compraDireta ? "border-primary bg-card shadow-sm" : "border-transparent hover:bg-card/60"
                }`}
              >
                <Icon name={compraDireta ? "radio_button_checked" : "radio_button_unchecked"} className={`mt-px text-base shrink-0 ${compraDireta ? "text-primary" : "text-muted-foreground"}`} />
                <span>
                  <span className="block text-xs font-bold text-foreground">Compra directa (serviço / consumo)</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">Não movimenta Stock. Na receção só se confirma a entrega. O pagamento é registado pelo Financeiro.</span>
                </span>
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-border/60 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-muted/50 border-b border-border/60">
            <p className="text-xs font-medium text-muted-foreground tracking-wider">
              {necessitaImportacao
                ? "1. Materiais do pedido — preço na importação"
                : compraDireta
                  ? "1. Itens da compra directa — preço obrigatório"
                  : "1. Materiais do pedido — preço obrigatório"}
            </p>
            <Button type="button" size="sm" variant="outline" onClick={adicionarItem}>
              <Icon name="add" className="text-base" /> Adicionar {compraDireta && !necessitaImportacao ? "item" : "material"}
            </Button>
          </div>
          <div className="divide-y divide-border/60">
            {form.itens.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 px-4 py-3 items-end">
                <div className={necessitaImportacao ? "sm:col-span-6" : "sm:col-span-3"}>
                  <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">
                    {compraDireta && !necessitaImportacao ? "Descrição do serviço / artigo" : "Material"}
                  </span>
                  {compraDireta && !necessitaImportacao ? (
                    <input
                      value={item.descricao || ""}
                      onChange={(e) => setItem(idx, "descricao", e.target.value)}
                      className={inputCls}
                      placeholder="Ex: Serviço de manutenção, tinteiro..."
                    />
                  ) : (
                    <select
                      value={item.material_id}
                      onChange={(e) => trocarMaterial(idx, e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Seleccionar material...</option>
                      {(materiais || []).map((m) => (
                        <option key={m.id} value={m.id}>{m.nome} {m.unidade ? `(${m.unidade})` : ""}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className={necessitaImportacao ? "sm:col-span-2" : "sm:col-span-2"}>
                  <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Quantidade</span>
                  <NumeroInput value={item.quantidade} onChange={(e) => setItem(idx, "quantidade", e.target.value)} className={inputCls} placeholder="0" />
                </div>
                <div className={necessitaImportacao ? "sm:col-span-3" : "sm:col-span-2"}>
                  <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Data necessária</span>
                  <input type="date" value={item.data_necessaria || ""} onChange={(e) => setItem(idx, "data_necessaria", e.target.value)} className={inputCls} />
                </div>
                {!necessitaImportacao && (
                  <>
                    <div className="sm:col-span-2">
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
                      aria-label="Remover item"
                      className="w-8 h-8 rounded border border-error/30 bg-error/10 text-error-ink hover:bg-error hover:text-white flex items-center justify-center transition-colors"
                    >
                      <Icon name="close" className="text-base" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-border/60 bg-muted/30">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground tracking-wider">TOTAL DA COMPRA</span>
              {exigeDirecao && !necessitaImportacao && (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning-ink">
                  <Icon name="gavel" className="text-xs" /> Exige aprovação da Direção
                </span>
              )}
            </div>
            <span className={necessitaImportacao ? "text-xs font-semibold text-info-ink" : "text-sm font-bold tabular-nums text-foreground"}>
              {necessitaImportacao
                ? "Definido no processo de importação"
                : `${totalPedido.toLocaleString("pt-AO", { maximumFractionDigits: 2 })} ${moedaExibida}`}
            </span>
          </div>
        </div>

        {!necessitaImportacao && !compraDireta && (
          <div className="rounded-xl border border-border/60 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 py-3 bg-muted/50 border-b border-border/60">
              <div>
                <p className="text-xs font-medium text-muted-foreground tracking-wider">2. QUADRO COMPARATIVO DE COTAÇÕES (ÁREA DE COMPRAS)</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {cotacoesAcima > 0 && minCotacoes > 0
                    ? `Acima de ${kz(cotacoesAcima)} Kz são obrigatórias pelo menos ${minCotacoes} cotações. Só fornecedores activos aparecem na lista.`
                    : "Preencha as propostas recebidas e marque a escolhida. Só fornecedores activos aparecem na lista."}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-1.5">
                <Button type="button" size="sm" variant="outline" onClick={adicionarCotacao}>
                  <Icon name="add" className="text-base" /> Adicionar cotação
                </Button>
              </div>
            </div>
            {exigeCotacoes && (
              <p className={`flex items-center gap-2 px-4 py-2 text-[11px] font-semibold ${faltaCotacoes > 0 ? "bg-warning/10 text-warning-ink" : "bg-success/10 text-success-ink"}`}>
                <Icon name={faltaCotacoes > 0 ? "warning" : "check_circle"} className="text-sm" />
                {faltaCotacoes > 0
                  ? `Faltam ${faltaCotacoes} cotação(ões) para cumprir a regra (${cotacoesPreenchidas.length}/${minCotacoes}).`
                  : cotacaoSelecionada
                    ? "Regra cumprida: cotações mínimas e seleção marcada."
                    : "Cotações mínimas cumpridas. Marque a cotação selecionada."}
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/20 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="w-8 px-3 py-2 text-left">Nº</th>
                    <th className="px-2 py-2 text-left">Fornecedor homologado</th>
                    <th className="w-32 px-2 py-2 text-left">Valor total (Kz)</th>
                    <th className="w-32 px-2 py-2 text-left">Prazo de entrega</th>
                    <th className="w-36 px-2 py-2 text-left">Cond. pagamento</th>
                    <th className="w-20 px-2 py-2 text-center">Seleção</th>
                    <th className="w-9 px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {form.cotacoes.map((c, idx) => (
                    <tr key={idx} className={`border-b border-border/40 last:border-0 ${c.selecionada ? "bg-success/5" : ""}`}>
                      <td className="px-3 py-2 font-semibold text-muted-foreground">{idx + 1}.</td>
                      <td className="px-2 py-1.5">
                        <input
                          list="fornecedores-cotacao"
                          value={c.fornecedor}
                          onChange={(e) => setCotacao(idx, "fornecedor", e.target.value)}
                          className={inputCls}
                          placeholder="Escolher ou escrever fornecedor..."
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <NumeroInput value={c.valor_total} onChange={(e) => setCotacao(idx, "valor_total", e.target.value)} className={inputCls} placeholder="0,00" />
                      </td>
                      <td className="px-2 py-1.5">
                        <input value={c.prazo_entrega} onChange={(e) => setCotacao(idx, "prazo_entrega", e.target.value)} className={inputCls} placeholder="Ex: 5 dias" />
                      </td>
                      <td className="px-2 py-1.5">
                        <input value={c.condicao_pagamento} onChange={(e) => setCotacao(idx, "condicao_pagamento", e.target.value)} className={inputCls} placeholder="Ex: 30 dias" />
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <input
                          type="checkbox"
                          checked={!!c.selecionada}
                          onChange={() => escolherCotacao(idx)}
                          aria-label={`Marcar cotação ${idx + 1} como selecionada`}
                          className="h-4 w-4 accent-primary cursor-pointer"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        {form.cotacoes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removerCotacao(idx)}
                            aria-label="Remover cotação"
                            className="w-7 h-7 rounded border border-error/30 bg-error/10 text-error-ink hover:bg-error hover:text-white flex items-center justify-center transition-colors"
                          >
                            <Icon name="close" className="text-sm" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <datalist id="fornecedores-cotacao">
              {fornecedoresAtivos.map((f) => (
                <option key={f.id || f.nome} value={f.nome || f.razao_social} />
              ))}
            </datalist>
            <div className="px-4 py-3 border-t border-border/60 space-y-3">
              <FormField label="Justificativa da Escolha">
                <textarea
                  rows={2}
                  value={form.justificativa}
                  onChange={(e) => setForm((f) => ({ ...f, justificativa: e.target.value }))}
                  className={`${inputCls} resize-none`}
                  placeholder="Porque foi escolhida esta cotação (preço, prazo, qualidade, histórico...)"
                />
              </FormField>
              <FormField label="Cotado por (Área de Compras)">
                <input
                  value={form.cotado_por}
                  onChange={(e) => setForm((f) => ({ ...f, cotado_por: e.target.value }))}
                  className={inputCls}
                  placeholder="Nome de quem fez as cotações"
                />
              </FormField>
            </div>
          </div>
        )}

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
