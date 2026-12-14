"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Icon from "@/components/Icon";
import NumeroInput from "@/components/ui/NumeroInput";
import SugestaoSelect from "@/components/ui/SugestaoSelect";
import { Button } from "@/components/ui/Button";
import { inputCls, especificacoesObjeto, normalizarFamilia, dimensaoPadrao, dimensoesFolhaMaterial, dimensoesFormatoFinal, encaixeGuilhotina, calcCustoParcialFolha, temComposicao, ehProduto, tipoChaveDe } from "@/lib/estoque";

export const formatosSugeridos = ["A3", "A4", "A5", "A6", "A7", "A8", "A9", "B4", "B5", "66x96", "70x100"];

const tabs = [
  { key: "cliente", label: "Dados do Cliente", icon: "person" },
  { key: "servicos", label: "Descrição dos Serviços", icon: "list" },
  { key: "valores", label: "Valores e Condições", icon: "payments" },
];

export const blankMaterial = { material_id: "", descricao: "", unidade: "un", quantidade: "", preco_venda: 0, custo_total: 0, mover_estoque: true, usar_parcial: false, formato_final: "", largura_final: "", altura_final: "", pecas_por_folha: 1, preco_folha: 0 };
export const blankItem = { descricao: "", quantidade: "", valorUnitario: 0, total: 0, materiais: [{ ...blankMaterial }] };
export const blankServico = { servico_id: "", descricao: "", mob: 1, prazoExecucao: 1, prazoUnidade: "dias", valorHora: 0, duracaoHoras: 8, total: 0 };

export const blankForm = {
  cliente_id: "",
  cliente: "", empresa: "", nif: "", telefone: "", email: "",
  itens: [{ ...blankItem, materiais: [{ ...blankMaterial }] }],
  servicos: [{ ...blankServico }],
  iva: "", descontoPercentual: "", aumentoPercentual: "", prazoExecucao: "", condicoesPagamento: "100% antecipado", observacoes: "",
};

export function precoUnitMaterial(m) {
  return Number(m.preco_venda) || 0;
}

export function custoParcialDoMaterial(m) {
  if (!m.usar_parcial || !ehFolhaMaterial(m)) return null;
  return calcCustoParcialFolha(m, m.formato_final, m.largura_final, m.altura_final);
}

export function custoTotalMaterial(m) {
  if (m.usar_parcial) {
    const calc = calcCustoParcialFolha(m, m.formato_final, m.largura_final, m.altura_final);
    if (calc && calc.pecas_por_folha > 1) {
      return (Number(m.quantidade) || 0) * (calc.preco_peca || 0);
    }
  }
  return (Number(m.quantidade) || 0) * (Number(m.preco_venda) || 0);
}

export function custoUnitItem(it) {
  return (it.materiais || []).reduce((s, m) => s + custoTotalMaterial(m), 0);
}

// Preço de venda por unidade de um item composto manualmente: soma total dos
// materiais dividida pela quantidade de unidades do item.
export function precoUnitComposto(it) {
  const qtd = Number(it?.quantidade) || 0;
  const soma = custoUnitItem(it);
  return qtd > 0 ? Number((soma / qtd).toFixed(2)) : 0;
}

export function itemComposto(it) {
  return !!it?.produtoAplicado || (it?.materiais || []).some((m) => m.material_id);
}

export function recalcularItem(it) {
  const valorUnitario = itemComposto(it) ? precoUnitComposto(it) : Number(it?.valorUnitario) || 0;
  const qtd = Number(it?.quantidade) || 0;
  const total = qtd > 0 ? Number((qtd * valorUnitario).toFixed(2)) : valorUnitario;
  return { valorUnitario, total };
}

export function totalQuantidadeItem(it) {
  const preco = Number(it?.valorUnitario) || 0;
  const qtd = Number(it?.quantidade) || 0;
  return qtd > 0 ? Number((qtd * preco).toFixed(2)) : preco;
}

// Linhas de material de um produto composto: quantidade por unidade do
// produto × quantidade do item; preços e stock vêm do cadastro.
export function materiaisDaComposicao(produto, qtdItem, materiais = []) {
  const comp = Array.isArray(produto?.composicao) ? produto.composicao : [];
  const qtd = Number(qtdItem) || 1;
  return comp
    .filter((c) => c.material_id)
    .map((c) => {
      const mat = materiais.find((m) => String(m.id) === String(c.material_id));
      const qtdPorUnidade = Number(c.quantidade) || 1;
      return {
        ...blankMaterial,
        material_id: String(c.material_id),
        descricao: mat?.nome || mat?.nome_tecnico || "",
        unidade: mat?.unidade || "un",
        tipo_estoque: mat?.tipo_estoque || "",
        formato: mat?.formato || "",
        especificacoes: mat?.especificacoes || {},
        categoria: mat?.categoria || null,
        preco_venda: Number(mat?.preco_venda) || 0,
        preco_folha: Number(mat?.preco_venda) || 0,
        quantidade: Number((qtdPorUnidade * qtd).toFixed(4)),
        usar_parcial: false,
        mover_estoque: mat?.mover_estoque !== false,
      };
    });
}

export function recalcularServico(sv) {
  const mob = Number(sv.mob) || 1;
  const prazo = Number(sv.prazoExecucao) || 0;
  const unidade = sv.prazoUnidade || "dias";
  let duracaoHoras;
  if (unidade === "minutos") {
    duracaoHoras = Number((prazo / 60).toFixed(2));
  } else if (unidade === "horas") {
    duracaoHoras = prazo;
  } else {
    duracaoHoras = prazo * 8;
  }
  if (duracaoHoras <= 0) duracaoHoras = 8;
  const valorHora = Number(sv.valorHora) || 0;
  const total = mob * duracaoHoras * valorHora;
  return { duracaoHoras, total: Number(total.toFixed(2)) };
}

const CONDICOES = ["100% antecipado", "50% de sinal + 50% na entrega", "Outro"];

function ehPapel(m) {
  return !!m && normalizarFamilia(m.categoria?.familia) === "papeis";
}

// Categoria efetiva do material: a ligada no cadastro ou, quando não existe,
// a que foi escrita à mão (família/grupo) nas especificações.
function categoriaEfetiva(m) {
  if (m?.categoria?.tipo) return m.categoria;
  const esp = especificacoesObjeto(m?.especificacoes);
  const grupo = esp.grupo || esp.categoria;
  return grupo ? { tipo: tipoChaveDe(grupo) } : null;
}

function ehArtigoProduto(m) {
  return ehProduto(categoriaEfetiva(m));
}

// Mesma regra do campo de descrição do item: encontra no cadastro o
// artigo/produto cujo nome (ou nome técnico) bate com o texto dado.
export function encontrarProdutoArquivo(materiais, nome) {
  const alvo = String(nome || "").trim().toLowerCase();
  if (!alvo) return null;
  return (
    (materiais || [])
      .filter((m) => ehArtigoProduto(m) || temComposicao(m))
      .find((m) => String(m.nome || m.nome_tecnico || "").trim().toLowerCase() === alvo) || null
  );
}

// Qualquer material do cadastro (inclui matéria-prima): usado para herdar o
// preço de venda quando a descrição bate com um artigo do stock.
export function encontrarMaterialPorNome(materiais, nome) {
  const alvo = String(nome || "").trim().toLowerCase();
  if (!alvo) return null;
  return (
    (materiais || []).find(
      (m) => String(m.nome || m.nome_tecnico || "").trim().toLowerCase() === alvo
    ) || null
  );
}

function ehFolhaMaterial(m) {
  if (!m) return false;
  const unidade = String(m.unidade || "").toLowerCase();
  const tipoEstoque = String(m.tipo_estoque || "").toLowerCase();
  if (tipoEstoque === "folha" || unidade === "folha" || unidade === "resma") return true;
  return !!dimensionaveisFolha(m);
}

function ehMaterialImpressao(m) {
  if (!m) return false;
  const nome = String(m.nome || m.nome_tecnico || m.descricao || "").toLowerCase();
  if (nome.includes("toner") || nome.includes("tinta")) return true;
  const unidade = String(m.unidade || "").toLowerCase();
  return unidade === "g" || unidade === "kg";
}

function folhasDeMaterial(m) {
  if (!m) return 0;
  const qtd = Number(m.quantidade) || 0;
  const unidade = String(m.unidade || "").toLowerCase();
  const tipoEstoque = String(m.tipo_estoque || "").toLowerCase();
  if (unidade === "resma") return qtd * 500;
  if (unidade === "folha" || tipoEstoque === "folha") return qtd;
  return 0;
}

export function gramasTonerParaFolhas(folhas) {
  const n = Number(folhas) || 0;
  if (n <= 0) return 0;
  return Number((n / 25).toFixed(2));
}

function dimensionaveisFolha(m) {
  const dims = dimensoesFolhaMaterial(m);
  return dims && dims.largura > 0 && dims.altura > 0 ? dims : null;
}

function dimensionaveld(m) {
  return !!dimensionaveisFolha(m);
}

function dimensoesFolha(m) {
  const esp = especificacoesObjeto(m?.especificacoes);
  const dims = dimensaoPadrao(
    m?.formato,
    Number(m?.largura) || Number(esp.largura) || 0,
    Number(m?.altura) || Number(esp.altura) || 0
  );
  if (dims) return `${dims.largura}×${dims.altura} mm`;
  return "";
}

export function resumoFolha(m) {
  if (!m) return "";
  const partes = [];
  if (m.formato) partes.push(String(m.formato).toUpperCase());
  const dims = dimensoesFolha(m);
  if (dims) partes.push(dims);
  const gram = Number(m.gramagem) || 0;
  if (gram > 0) partes.push(`${gram} g/m²`);
  return partes.join(" · ");
}

function Campo({ label, children, obrigatorio, full }) {
  return (
    <label className={`flex flex-col gap-1.5 ${full ? "sm:col-span-2" : ""}`}>
      <span className="text-xs font-medium text-muted-foreground">
        {label} {obrigatorio && <span className="text-error-ink" aria-hidden="true">*</span>}
      </span>
      {children}
    </label>
  );
}

export default function OrcamentoForm({ formId = "form-orcamento", form, setField, setForm, onSubmit, onClienteSelect, clientes = [], materiais = [], servicosCatalogo = [], valorHoraServicos = 0, limiteInfo = null }) {
  const [tab, setTab] = useState("cliente");
  const id = (sufixo) => `${formId}-${sufixo}`;
  const produtosComposicao = materiais.filter((m) => temComposicao(m));
  const materiaisEstoque = materiais.filter((m) => m.mover_estoque !== false);

  // O campo Empresa é texto livre, mas com as empresas já registadas nos
  // clientes como sugestões — evita escrever "Kamatambu" e "Kamatambu Lda.".
  const empresasSugeridas = useMemo(() => {
    const mapa = new Map();
    const adicionar = (valor) => {
      const texto = String(valor || "").trim();
      if (texto) mapa.set(texto.toLowerCase(), texto);
    };
    clientes.forEach((c) => adicionar(c.empresa));
    adicionar(form.empresa);
    return [...mapa.values()].sort((a, b) => a.localeCompare(b, "pt"));
  }, [clientes, form.empresa]);

  useEffect(() => {
    const vh = Number(valorHoraServicos) || 0;
    if (vh <= 0) return;
    setForm((p) => ({
      ...p,
      servicos: (p.servicos || []).map((sv) => (!sv.valorHora ? { ...sv, valorHora: vh } : sv)),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valorHoraServicos]);

  // Rola o formulário até ao fim para o item novo ficar visível quando a lista
  // já é longa.
  const scrollRef = useRef(null);
  const rolarParaFim = () => {
    setTimeout(() => {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }, 50);
  };
  const addItem = () => {
    setForm((p) => ({ ...p, itens: [...p.itens, { ...blankItem, materiais: [{ ...blankMaterial }] }] }));
    rolarParaFim();
  };
  const removeItem = (idx) => setForm((p) => ({ ...p, itens: p.itens.filter((_, i) => i !== idx) }));

  const setItem = (idx, key, val) => {
    setForm((p) => {
      const itens = [...p.itens];
      itens[idx] = { ...itens[idx], [key]: val };
      if (key === "valorUnitario") {
        itens[idx].valorUnitario = Number(val) || 0;
        itens[idx].total = totalQuantidadeItem(itens[idx]);
      } else if (key === "quantidade") {
        if (itens[idx].produtoAplicado) {
          const produto = materiais.find((m) => String(m.id) === String(itens[idx].produtoAplicado));
          if (produto) {
            const qtd = Number(val) || 0;
            itens[idx].materiais = materiaisDaComposicao(produto, qtd > 0 ? qtd : 1, materiais);
            if (!(Number(itens[idx].valorUnitario) > 0)) {
              itens[idx].valorUnitario = Number(produto.preco_venda) || Number(produto.custo_unit) || 0;
            }
            itens[idx].total = totalQuantidadeItem(itens[idx]);
            return { ...p, itens };
          }
        }
        // Item composto manualmente: o preço por unidade segue a soma dos materiais dividida pela quantidade.
        if ((itens[idx].materiais || []).some((mm) => mm.material_id)) {
          itens[idx].valorUnitario = precoUnitComposto(itens[idx]);
        }
        itens[idx].total = totalQuantidadeItem(itens[idx]);
      }
      return { ...p, itens };
    });
  };

  const aplicarComposicao = (idx, produtoId) => {
    setForm((p) => {
      const produto = materiais.find((m) => String(m.id) === String(produtoId));
      if (!produto) return p;
      const itens = [...p.itens];
      const it = { ...itens[idx] };
      const qtdItem = Number(it.quantidade) || 1;
      const novasMat = materiaisDaComposicao(produto, qtdItem, materiais);
      if (novasMat.length === 0) return p;
      it.materiais = novasMat;
      it.descricao = produto.nome || produto.nome_tecnico || it.descricao;
      if (!(Number(it.valorUnitario) > 0)) {
        it.valorUnitario = Number(produto.preco_venda) || Number(produto.custo_unit) || 0;
      }
      it.produtoAplicado = produto.id;
      it.total = totalQuantidadeItem(it);
      itens[idx] = it;
      return { ...p, itens };
    });
  };

  const atualizarDescricaoItem = (idx, nome) => {
    setForm((p) => {
      const itens = [...p.itens];
      itens[idx] = { ...itens[idx], descricao: nome };
      const match = encontrarProdutoArquivo(materiais, nome);
      if (match) {
        if (itens[idx].produtoAplicado !== match.id) {
          const it = { ...itens[idx] };
          const qtdItem = Number(it.quantidade) || 1;
          const comp = Array.isArray(match.composicao) ? match.composicao : [];
          it.materiais = comp.length > 0 ? materiaisDaComposicao(match, qtdItem, materiais) : [];
          if (!(Number(it.valorUnitario) > 0)) {
            it.valorUnitario = Number(match.preco_venda) || Number(match.custo_unit) || 0;
          }
          it.produtoAplicado = match.id;
          it.total = totalQuantidadeItem(it);
          itens[idx] = it;
        }
        return { ...p, itens };
      }
      // Não é produto acabado: se o nome bater com um material do stock
      // (ex.: papel), herda só o preço de venda por unidade.
      itens[idx].produtoAplicado = null;
      const mat = encontrarMaterialPorNome(materiais, nome);
      if (mat && !(Number(itens[idx].valorUnitario) > 0)) {
        itens[idx].valorUnitario = Number(mat.preco_venda) || Number(mat.custo_unit) || 0;
        itens[idx].total = totalQuantidadeItem(itens[idx]);
      }
      return { ...p, itens };
    });
  };

  const setItemMaterial = (idx, mi, key, val) => {
    setForm((p) => {
      const itens = [...p.itens];
      const mat = [...(itens[idx].materiais || [])];
      mat[mi] = { ...mat[mi], [key]: val };
      if (key === "material_id") {
        const matEstoque = materiaisEstoque.find((m) => String(m.id) === String(val));
        if (matEstoque) {
          const dims = dimensoesFolhaMaterial(matEstoque);
          mat[mi].descricao = matEstoque.nome || matEstoque.nome_tecnico || "";
          mat[mi].unidade = matEstoque.unidade || "un";
          mat[mi].tipo_estoque = matEstoque.tipo_estoque || "";
          mat[mi].formato = matEstoque.formato || "";
          mat[mi].largura_mm = dims?.largura ?? (matEstoque.largura || 0);
          mat[mi].altura_mm = dims?.altura ?? (matEstoque.altura || 0);
          mat[mi].especificacoes = matEstoque.especificacoes || {};
          mat[mi].categoria = matEstoque.categoria || null;
          mat[mi].preco_venda = Number(matEstoque.preco_venda) || Number(matEstoque.custo_unit) || 0;
          mat[mi].preco_folha = mat[mi].preco_venda;
          mat[mi].mover_estoque = matEstoque.mover_estoque !== false;
          mat[mi].usar_parcial = false;
          mat[mi].formato_final = "";
          // Preserva a quantidade ja inserida: se o utilizador escreveu a
          // quantidade antes de seleccionar o material, ela nao se perde.
          // Se ainda estiver vazia, herda a quantidade do item (quando > 0)
          // para que fique visivel e editavel.
          if (mat[mi].quantidade === undefined || mat[mi].quantidade === null) {
            mat[mi].quantidade = "";
          }
          if (String(mat[mi].quantidade).trim() === "" && Number(itens[idx].quantidade) > 0) {
            mat[mi].quantidade = String(itens[idx].quantidade);
          }
          mat[mi].largura_final = "";
          mat[mi].altura_final = "";
          mat[mi].pecas_por_folha = 1;
        } else {
          mat[mi].descricao = "";
          mat[mi].preco_venda = 0;
        }
      }
      mat[mi].custo_total = Number(custoTotalMaterial(mat[mi]).toFixed(2));
      const calcParcial = custoParcialDoMaterial(mat[mi]);
      mat[mi].pecas_por_folha = calcParcial ? calcParcial.pecas_por_folha : 1;
      itens[idx] = { ...itens[idx], materiais: mat, produtoAplicado: null };
      // Item composto manualmente: preço por unidade = soma dos materiais (totais do serviço) / quantidade de unidades.
      if ((itens[idx].materiais || []).some((mm) => mm.material_id)) {
        itens[idx].valorUnitario = precoUnitComposto(itens[idx]);
      }
      itens[idx].total = totalQuantidadeItem(itens[idx]);
      return { ...p, itens };
    });
  };

  const addMaterial = (idx) =>
    setForm((p) => {
      const itens = [...p.itens];
      itens[idx] = { ...itens[idx], materiais: [...(itens[idx].materiais || []), { ...blankMaterial }] };
      return { ...p, itens };
    });

  const removeMaterial = (idx, mi) =>
    setForm((p) => {
      const itens = [...p.itens];
      itens[idx] = { ...itens[idx], materiais: (itens[idx].materiais || []).filter((_, i) => i !== mi), produtoAplicado: null };
      // Item composto manualmente: preço por unidade = soma dos materiais restantes / quantidade de unidades.
      if ((itens[idx].materiais || []).some((mm) => mm.material_id)) {
        itens[idx].valorUnitario = precoUnitComposto(itens[idx]);
      }
      itens[idx].total = totalQuantidadeItem(itens[idx]);
      return { ...p, itens };
    });

  const addServico = () => setForm((p) => ({ ...p, servicos: [...(p.servicos || []), { ...blankServico, valorHora: Number(valorHoraServicos) || 0 }] }));
  const removeServico = (idx) => setForm((p) => (p.servicos.length <= 1 ? p : { ...p, servicos: p.servicos.filter((_, i) => i !== idx) }));

  const selecionarServico = (idx, servicoId) => {
    const catalogo = (servicosCatalogo || []).find((s) => String(s.id) === String(servicoId));
    setForm((p) => {
      const servicos = [...(p.servicos || [])];
      if (catalogo) {
        servicos[idx] = {
          ...servicos[idx],
          servico_id: catalogo.id,
          descricao: catalogo.nome,
          valorHora: Number(valorHoraServicos) || Number(servicos[idx].valorHora) || 0,
        };
      } else {
        servicos[idx] = { ...servicos[idx], servico_id: "", descricao: "" };
      }
      const calc = recalcularServico(servicos[idx]);
      servicos[idx].duracaoHoras = calc.duracaoHoras;
      servicos[idx].total = calc.total;
      return { ...p, servicos };
    });
  };

  const setServico = (idx, key, val) => {
    setForm((p) => {
      const servicos = [...(p.servicos || [])];
      servicos[idx] = { ...servicos[idx], [key]: val };
      const calc = recalcularServico(servicos[idx]);
      servicos[idx].duracaoHoras = calc.duracaoHoras;
      servicos[idx].total = calc.total;
      return { ...p, servicos };
    });
  };

  const subtotalCalc = form.itens.reduce((s, it) => s + (Number(it.total) || 0), 0) + (form.servicos || []).reduce((s, sv) => s + (Number(sv.total) || 0), 0);
  const descontoPct = Number(form.descontoPercentual) || 0;
  const aumentoPct = Number(form.aumentoPercentual) || 0;
  // Desconto apenas em percentagem (sobre o subtotal).
  const descontoCalc = subtotalCalc * (descontoPct / 100);
  const aumentoCalc = aumentoPct > 0 ? subtotalCalc * (aumentoPct / 100) : 0;
  const ivaCalc = Number(form.iva) || 0;
  const totalCalc = subtotalCalc - descontoCalc + aumentoCalc + ivaCalc;

return (
      <form id={formId} onSubmit={onSubmit} className="space-y-4">
      <div role="tablist" aria-label="Secções do orçamento" className="seg-track">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            aria-controls={`${formId}-painel-${t.key}`}
            id={id(`tab-${t.key}`)}
            onClick={() => setTab(t.key)}
            className={`seg-tab ${tab === t.key ? "is-active" : ""}`}
          >
            <Icon name={t.icon} className="text-lg" />
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="flex h-[640px] max-h-[calc(100svh-11rem)] flex-col overflow-hidden rounded-[14px] border border-border bg-card shadow-sm">
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 custom-scrollbar">
          
          {tab === "cliente" && (
          <div className="rounded-[14px] border border-border bg-card shadow-sm p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Campo label="Cliente" obrigatorio full>
              <select required aria-required="true" name="cliente_id" value={form.cliente_id || ""} onChange={onClienteSelect} className={inputCls}>
                <option value="">Selecionar cliente...</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome || c.razao_social}{c.empresa ? ` — ${c.empresa}` : ""}</option>
                ))}
              </select>
            </Campo>
            {limiteInfo && (
              <div className={`sm:col-span-2 rounded-[14px] border px-4 py-3 text-xs ${
                limiteInfo.bloqueado
                  ? "border-error/30 bg-error/10 text-error-ink"
                  : "border-border bg-muted/40 text-muted-foreground"
              }`} role={limiteInfo.bloqueado ? "alert" : undefined}>
                <p className="flex items-center gap-2 font-semibold">
                  <Icon name={limiteInfo.bloqueado ? "error" : "info"} className="text-base" />
                  {limiteInfo.bloqueado ? "Orçamento bloqueado" : "Situação de crédito"}
                </p>
                <p className="mt-1 font-medium">
                  Dívida em aberto: Kz {Number(limiteInfo.saldo || 0).toLocaleString("pt-AO")}
                  {Number(limiteInfo.limite) > 0 && ` · Limite: Kz ${Number(limiteInfo.limite).toLocaleString("pt-AO")}`}
                </p>
                {Number(limiteInfo.juro) > 0 && (
                  <p className="mt-0.5">Inclui Kz {Number(limiteInfo.juro).toLocaleString("pt-AO")} de juro por dívida vencida (prazo de {Number(limiteInfo.prazoDias) || 0} dias).</p>
                )}
                {limiteInfo.bloqueado && (
                  <p className="mt-1">{limiteInfo.mensagem}</p>
                )}
                {!limiteInfo.bloqueado && limiteInfo.desbloqueado && (
                  <p className="mt-1 font-medium text-success-ink">Crédito autorizado pela Administração.</p>
                )}
              </div>
            )}
            <Campo label="Empresa">
              <SugestaoSelect
                id={id("empresa")}
                value={form.empresa || ""}
                opcoes={empresasSugeridas}
                onChange={(valor) => setField("empresa", valor)}
                placeholder={empresasSugeridas.length ? "Seleccionar ou escrever..." : "Nome da empresa"}
                icon="badge"
              />
            </Campo>
            <Campo label="NIF" obrigatorio>
              <input required aria-required="true" name="nif" value={form.nif} onChange={(e) => setField("nif", e.target.value)} className={inputCls} placeholder="Nº de identificação fiscal" />
            </Campo>
            <Campo label="Telefone" obrigatorio>
              <input required aria-required="true" name="telefone" value={form.telefone} onChange={(e) => setField("telefone", e.target.value)} className={inputCls} placeholder="+244 9XX XXX XXX" />
            </Campo>
            <Campo label="Email">
              <input name="email" type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} className={inputCls} placeholder="cliente@email.com" />
            </Campo>
          </div>
        )}

        {tab === "servicos" && (
          <div className="rounded-[14px] border border-border bg-card shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Itens do orçamento</span>
              <Button type="button" variant="ghost" size="sm" onClick={addItem}><Icon name="add_circle" className="text-sm" /> Adicionar Item</Button>
            </div>

            {form.itens.length === 0 && (
              <div className="text-center py-6 text-muted-foreground rounded-[14px] border border-dashed border-border/40">
                <Icon name="inventory_2" className="text-3xl block mx-auto mb-2 opacity-30" />
                <p className="text-xs">Sem itens — pode ir directamente para a tab <strong>Serviços</strong> se pretende apenas cobrar mão de obra.</p>
                <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={addItem}><Icon name="add_circle" className="text-sm" /> Adicionar Item</Button>
              </div>
            )}

            {form.itens.map((it, idx) => (
              <div key={idx} className="bg-muted/50 rounded-[14px] p-2.5 space-y-2 shadow-sm">
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 sm:col-span-6 flex flex-col gap-1">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Descrição do Produto *</span>}
                    <input
                      required
                      aria-required="true"
                      list={`${formId}-produtos-arquivo`}
                      value={it.descricao}
                      onChange={(e) => atualizarDescricaoItem(idx, e.target.value)}
                      className={inputCls}
                      placeholder={materiais.length > 0 ? "Escrever ou escolher artigo do stock (Ex: Cartão de visita, Papel A4)..." : "Ex: Caderno A5, Cartão de visita"}
                    />
                    <datalist id={`${formId}-produtos-arquivo`}>
                      {[...materiais]
                        .sort((a, b) => String(a.nome || a.nome_tecnico || "").localeCompare(String(b.nome || b.nome_tecnico || ""), "pt"))
                        .map((m) => (
                          <option key={m.id} value={m.nome || m.nome_tecnico}>
                            {Number(m.preco_venda) > 0 ? ` · Kz ${Number(m.preco_venda).toLocaleString("pt-AO")}` : ""}
                          </option>
                        ))}
                    </datalist>
                  </div>
                  <div className="col-span-4 sm:col-span-2 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Quantidade *</span>}
                    <NumeroInput required aria-required="true" value={it.quantidade} onChange={(e) => setItem(idx, "quantidade", e.target.value)} className={inputCls} placeholder="0" />
                  </div>
                  <div className="col-span-4 sm:col-span-3 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Preço Venda/Un.</span>}
                    <NumeroInput value={it.valorUnitario} onChange={(e) => setItem(idx, "valorUnitario", e.target.value)} className={inputCls} placeholder="0" />
                  </div>
                  <div className="col-span-4 sm:col-span-1 flex justify-center">
                    {form.itens.length > 0 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(idx)} title="Remover item" className="text-error-ink">
                        <Icon name="close" className="text-sm" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="border-t border-border/40 pt-2.5 space-y-2">
                  {produtosComposicao.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-medium text-muted-foreground">Produto acabado (aplicar composição)</span>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            aplicarComposicao(idx, e.target.value);
                            e.target.value = "";
                          }
                        }}
                        className={inputCls}
                        aria-label="Aplicar composição de produto acabado"
                      >
                        <option value="">— Escolher produto acabado —</option>
                        {produtosComposicao.map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {pr.nome || pr.nome_tecnico}
                            {Number(pr.preco_venda) > 0 ? ` · Kz ${Number(pr.preco_venda).toLocaleString("pt-AO")}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Materiais do estoque</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => addMaterial(idx)}><Icon name="add_circle" className="text-sm" /> Adicionar material</Button>
                  </div>
                  {materiais.length === 0 && (
                    <p className="text-xs text-muted-foreground">Ainda não há materiais no estoque. Adicione materiais no módulo Estoque.</p>
                  )}
                  {(it.materiais || []).map((m, mi) => (
                    <div key={mi} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-12 sm:col-span-3 flex flex-col gap-1.5">
                        <select value={m.material_id || ""} onChange={(e) => setItemMaterial(idx, mi, "material_id", e.target.value)} className={inputCls} aria-label="Material">
                          <option value="">Selecionar material...</option>
                          {materiaisEstoque.map((mat) => (
                            <option key={mat.id} value={mat.id}>
                              {mat.nome || mat.nome_tecnico} — {mat.unidade || "un"}
                              {ehPapel(mat) && resumoFolha(mat) ? ` · ${resumoFolha(mat)}` : ""}
                              {Number(mat.quantidade) > 0 ? ` (${Number(mat.quantidade).toLocaleString("pt-AO")} disp.)` : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-5 sm:col-span-3 flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <NumeroInput value={m.quantidade} onChange={(e) => setItemMaterial(idx, mi, "quantidade", e.target.value)} className="h-9 w-full min-w-[7rem] rounded-lg border border-input bg-background px-2 py-1.5 text-sm font-bold text-foreground transition-[color,border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" placeholder={m.usar_parcial && m.pecas_por_folha > 1 ? "Peças totais" : "Qtd. total"} aria-label="Quantidade total do serviço" />
                          {(() => {
                            if (m.usar_parcial && m.pecas_por_folha > 1) return <span className="text-xs font-mono text-primary font-bold shrink-0">peça{Number(m.quantidade) !== 1 ? "s" : ""}</span>;
                            return m.unidade ? <span className="text-xs font-mono text-primary font-bold shrink-0">{m.unidade}</span> : null;
                          })()}
                        </div>
                      </div>
                      <div className="col-span-3 sm:col-span-2 flex flex-col gap-1.5">
                        <div className="px-2.5 py-2 bg-muted border-input rounded-lg text-xs font-mono text-muted-foreground truncate">{`Kz ${Number(m.preco_venda || 0).toLocaleString("pt-AO")}`}</div>
                      </div>
                      <div className="col-span-3 sm:col-span-2 flex flex-col gap-1.5">
                        <div className="px-2.5 py-2 bg-muted border-input rounded-lg text-xs font-bold font-mono text-foreground truncate">{`Kz ${Number(m.custo_total || 0).toLocaleString("pt-AO")}`}</div>
                      </div>
                      <div className="col-span-1 flex justify-center">
                        {it.materiais.length > 1 && (
                          <Button type="button" variant="ghost" size="icon" onClick={() => removeMaterial(idx, mi)} title="Remover material" className="text-error-ink"><Icon name="close" className="text-sm" /></Button>
                        )}
                      </div>
                      {(() => {
                        const sel = materiais.find((mt) => String(mt.id) === String(m.material_id));
                        const resumo = ehPapel(sel) ? resumoFolha(sel) : "";
                        return resumo ? (
                          <div className="col-span-12 flex items-center gap-1.5 text-xs text-primary">
                            <Icon name="straighten" className="text-sm text-primary" />
                            <span className="font-mono">Formato: <strong>{resumo}</strong></span>
                          </div>
                        ) : null;
                      })()}
                      {(() => {
                        const sel = materiais.find((mt) => String(mt.id) === String(m.material_id));
                        if (!ehMaterialImpressao(sel)) return null;
                        const totalFolhas = (it.materiais || []).reduce((s, mm) => s + folhasDeMaterial(mm), 0);
                        if (totalFolhas <= 0) return null;
                        const gramas = gramasTonerParaFolhas(totalFolhas);
                        const unidade = String(sel.unidade || "").toLowerCase();
                        const pv = Number(sel.preco_venda) || Number(sel.custo_unit) || 0;
                        const precoPorG = unidade === "kg" ? pv / 1000 : pv;
                        const custo = gramas * precoPorG;
                        const nome = sel.nome || sel.nome_tecnico || "toner/tinta";
                        return (
                          <div className="col-span-12 text-xs text-muted-foreground">
                            ≈ {gramas} g de {nome} p/ imprimir {totalFolhas.toLocaleString("pt-AO")} folha{totalFolhas !== 1 ? "s" : ""}
                            {custo > 0 && <> · Kz {custo.toLocaleString("pt-AO")}</>}
                          </div>
                        );
                      })()}
                      {(() => {
                        const sel = materiais.find((mt) => String(mt.id) === String(m.material_id));
                        const dims = dimensionaveisFolha(m);
                        if (!dims) return null;
                        const calc = calcCustoParcialFolha(m, m.formato_final, m.largura_final, m.altura_final);
                        return (
                          <div className="col-span-12 flex flex-col gap-2 border border-primary/20 bg-primary/5 rounded-[14px] p-3 shadow-sm">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={!!m.usar_parcial}
                                onChange={(e) => setItemMaterial(idx, mi, "usar_parcial", e.target.checked)}
                                className="w-4 h-4 rounded accent-primary"
                              />
                              <span className="text-xs font-semibold text-foreground">Usar apenas parte da folha (formato menor)</span>
                              <span className="ml-auto text-xs font-mono text-muted-foreground">{dims.largura}×{dims.altura} mm</span>
                            </label>
                            {m.usar_parcial && (
                              <>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div className="flex flex-col gap-1">
                                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Formato final da peça</span>
                                    <input
                                      list={`${formId}-formatos-finais`}
                                      value={m.formato_final || ""}
                                      onChange={(e) => setItemMaterial(idx, mi, "formato_final", e.target.value)}
                                      className={inputCls}
                                      placeholder="Ex: A7"
                                    />
                                    <datalist id={`${formId}-formatos-finais`}>
                                      {formatosSugeridos.map((f) => <option key={f} value={f} />)}
                                    </datalist>
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Largura (mm) opcional</span>
                                    <NumeroInput value={m.largura_final} onChange={(e) => setItemMaterial(idx, mi, "largura_final", e.target.value)} className={inputCls} placeholder="—" />
                                  </div>
                                  <div className="flex flex-col gap-1">
                                    <span className="text-xs uppercase tracking-wider text-muted-foreground">Altura (mm) opcional</span>
                                    <NumeroInput value={m.altura_final} onChange={(e) => setItemMaterial(idx, mi, "altura_final", e.target.value)} className={inputCls} placeholder="—" />
                                  </div>
                                </div>
                                {calc && calc.pecas_por_folha > 1 && (
                                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono">
                                    <span className="text-primary"><Icon name="grid_view" className="inline text-xs mr-1" />{calc.pecas_por_folha} peças / folha</span>
                                    <span className="text-foreground">{Number(m.quantidade) || 0} peça{Number(m.quantidade) !== 1 ? "s" : ""} = <strong>{Math.ceil((Number(m.quantidade) || 0) / calc.pecas_por_folha).toLocaleString("pt-AO")} folha{Math.ceil((Number(m.quantidade) || 0) / calc.pecas_por_folha) !== 1 ? "s" : ""}</strong></span>
                                    <span className="text-muted-foreground">Preço por folha: {`Kz ${Number(m.preco_venda || 0).toLocaleString("pt-AO")}`} · peça: {`Kz ${calc.preco_peca.toLocaleString("pt-AO")}`}</span>
                                  </div>
                                )}
                                {m.usar_parcial && (!calc || calc.pecas_por_folha <= 1) && (
                                  <p className="text-xs text-error-ink">
                                    Informe o formato final da peça (ou largura/altura) menor que {dims.largura}×{dims.altura} mm. A quantidade acima conta em folhas.
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-border/40 pt-2.5">
                    <div className="flex items-center justify-between px-2.5 py-2 bg-muted border-input rounded-lg">
                      <span className="text-xs font-medium text-muted-foreground">Custo materiais (total do serviço)</span>
                      <span className="text-xs font-bold font-mono text-foreground">{`Kz ${custoUnitItem(it).toLocaleString("pt-AO")}`}</span>
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-2 bg-primary/10 border border-primary/30 rounded-lg">
                      <span className="text-xs font-medium text-muted-foreground">Total do item</span>
                      <span className="text-xs font-bold font-mono text-primary">{`Kz ${(it.total || 0).toLocaleString("pt-AO")}`}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between pt-3 border-t border-border/40">
              <span className="text-xs font-medium text-muted-foreground">Serviços</span>
              <Button type="button" variant="ghost" size="sm" onClick={addServico}><Icon name="add_circle" className="text-sm" /> Adicionar serviço</Button>
            </div>

            {(form.servicos || []).map((sv, idx) => (
              <div key={idx} className="bg-muted/50 rounded-[14px] p-2.5 space-y-2 shadow-sm">
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 sm:col-span-4 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Serviço</span>}
                    <select value={sv.servico_id || ""} onChange={(e) => selecionarServico(idx, e.target.value)} className={inputCls}>
                      <option value="">Seleccionar serviço...</option>
                      {(servicosCatalogo || []).map((s) => (
                        <option key={s.id} value={s.id}>{s.nome}{s.categoria ? ` (${s.categoria.nome})` : ""}</option>
                      ))}
                    </select>
                    {!sv.servico_id && sv.descricao && (
                      <input value={sv.descricao} onChange={(e) => setServico(idx, "descricao", e.target.value)} className={`${inputCls} mt-1`} placeholder="Ou digite a descrição..." />
                    )}
                  </div>
                  <div className="col-span-6 sm:col-span-2 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Trabalhadores</span>}
                    <NumeroInput value={sv.mob} onChange={(e) => setServico(idx, "mob", e.target.value)} className={inputCls} placeholder="1" />
                  </div>
                  <div className="col-span-6 sm:col-span-2 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Prazo</span>}
                    <div className="flex flex-col gap-1.5">
                      <NumeroInput value={sv.prazoExecucao} onChange={(e) => setServico(idx, "prazoExecucao", e.target.value)} className={inputCls} placeholder="1" />
                      <select value={sv.prazoUnidade || "dias"} onChange={(e) => setServico(idx, "prazoUnidade", e.target.value)} className={inputCls}>
                        <option value="minutos">minutos</option>
                        <option value="horas">horas</option>
                        <option value="dias">dias</option>
                      </select>
                    </div>
                  </div>
                  <div className="col-span-6 sm:col-span-2 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Valor/Hora</span>}
                    <div className="px-2.5 py-2 bg-muted border border-border/40 rounded-lg text-xs font-bold font-mono text-foreground">{`Kz ${Number(sv.valorHora || 0).toLocaleString("pt-AO")}`}</div>
                  </div>
                  <div className="col-span-6 sm:col-span-2 flex flex-col gap-1.5">
                    {idx === 0 && <span className="text-xs font-medium text-muted-foreground">Total</span>}
                    <div className="px-2.5 py-2 bg-primary/10 border border-primary/30 rounded-lg text-xs font-bold font-mono text-primary">{`Kz ${(sv.total || 0).toLocaleString("pt-AO")}`}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>Trabalhadores: <strong className="text-foreground">{sv.mob || 1}</strong></span>
                  <span>Duração: <strong className="text-foreground">{sv.duracaoHoras || 8}h</strong> ({sv.prazoExecucao || 1} {sv.prazoUnidade === "horas" ? "hora" + (Number(sv.prazoExecucao) !== 1 ? "s" : "") : sv.prazoUnidade === "minutos" ? "minuto" + (Number(sv.prazoExecucao) !== 1 ? "s" : "") : "dia" + (Number(sv.prazoExecucao) !== 1 ? "s" : "")})</span>
                  {(form.servicos || []).length > 1 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeServico(idx)} title="Remover serviço" className="text-error-ink ml-auto"><Icon name="close" className="text-sm" /></Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "valores" && (
          <div className="rounded-[14px] border border-border bg-card shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Campo label="IVA (Kz) — Opcional">
              <NumeroInput name="iva" value={form.iva} onChange={(e) => setField("iva", e.target.value)} className={inputCls} placeholder="0" />
            </Campo>
            <Campo label="Desconto (%) — sobre o subtotal">
              <NumeroInput name="descontoPercentual" value={form.descontoPercentual} onChange={(e) => setField("descontoPercentual", e.target.value)} className={inputCls} placeholder="0" />
            </Campo>
            <Campo label="Aumento / Juro (%) — sobre o subtotal">
              <NumeroInput name="aumentoPercentual" value={form.aumentoPercentual} onChange={(e) => setField("aumentoPercentual", e.target.value)} className={inputCls} placeholder="0" />
            </Campo>
            <Campo label="Prazo de Execução" obrigatorio>
              <input required aria-required="true" name="prazoExecucao" value={form.prazoExecucao} onChange={(e) => setField("prazoExecucao", e.target.value)} className={inputCls} placeholder="Ex: 5 dias úteis" />
            </Campo>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">Condições de Pagamento *</span>
              <div className="flex gap-2 flex-wrap">
                {CONDICOES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setField("condicoesPagamento", c)}
                    aria-pressed={form.condicoesPagamento === c}
                    className={`inline-flex h-8 items-center px-3 rounded-[14px] border text-xs font-medium transition-all ${
                      form.condicoesPagamento === c ? "border-primary bg-primary/10 text-primary" : "border-input bg-background text-muted-foreground hover:border-outline"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {!CONDICOES.includes(form.condicoesPagamento) && (
                <input required aria-required="true" className={`${inputCls} mt-1`} placeholder="Especificar condições..." value={form.condicoesPagamento} onChange={(e) => setField("condicoesPagamento", e.target.value)} />
              )}
            </div>
            <Campo label="Observações" full>
              <textarea name="observacoes" rows={3} value={form.observacoes} onChange={(e) => setField("observacoes", e.target.value)} className={`${inputCls} resize-none`} placeholder="Notas adicionais..." />
            </Campo>

            <div className="bg-muted/50 rounded-[14px] p-4 flex items-center justify-between sm:col-span-2 shadow-sm">
              <div className="text-xs font-mono text-muted-foreground space-y-0.5">
                <p>Subtotal: <strong className="text-foreground">{`Kz ${subtotalCalc.toLocaleString("pt-AO")}`}</strong></p>
                {descontoCalc > 0 && <p>Desconto{descontoPct > 0 ? ` (${descontoPct}%)` : ""}: <strong className="text-success-ink">{`-Kz ${descontoCalc.toLocaleString("pt-AO")}`}</strong></p>}
                {aumentoCalc > 0 && <p>Aumento{aumentoPct > 0 ? ` (${aumentoPct}%)` : ""}: <strong className="text-warning-ink">{`+Kz ${aumentoCalc.toLocaleString("pt-AO")}`}</strong></p>}
                {ivaCalc > 0 && <p>IVA: <strong className="text-foreground">{`Kz ${ivaCalc.toLocaleString("pt-AO")}`}</strong></p>}
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-muted-foreground">Total</p>
                <p className="text-lg font-bold font-mono text-primary">{`Kz ${totalCalc.toLocaleString("pt-AO")}`}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </form>
  );
}
