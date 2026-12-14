"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls } from "@/lib/formClasses";
import { toNum } from "@/lib/estoque";
import { useToast } from "@/components/Toast";
import { buscarOrganizacao } from "@/services/configuracoes";
import { gerarEntradaStockImportacaoPdf } from "@/lib/entradaStockImportacaoPdf";
import { DOCUMENTOS_IMPORTACAO } from "@/lib/importacaoDocumentos";
import {
  listarDocumentos as listarDocumentosImportacao,
  anexarDocumento,
  removerDocumento,
  abrirDocumento,
} from "@/services/importacoes";

export { DOCUMENTOS_IMPORTACAO };

export const ESTADOS_IMPORTACAO = [
  { valor: "encomendada", label: "Encomendada" },
  { valor: "em_transito", label: "Em trânsito" },
  { valor: "em_desalfandegamento", label: "Em desalfandegamento" },
  { valor: "desalfandegado", label: "Desalfandegado" },
  { valor: "concluida", label: "Concluída (no stock)" },
  { valor: "cancelado", label: "Cancelado" },
];

// Fase do processo, para mostrar as secções já alcançadas.
const FASE_ESTADO = {
  encomendada: 0,
  em_transito: 1,
  em_desalfandegamento: 2,
  desalfandegado: 3,
  concluida: 4,
  cancelado: 0,
};

// Canal de conferência da alfândega (ASYCUDA World).
export const CANAIS_CONFERENCIA = [
  { valor: "pendente", label: "Ainda sem canal" },
  { valor: "verde", label: "Verde — libertação rápida" },
  { valor: "azul", label: "Azul — controlo documental posterior" },
  { valor: "amarelo", label: "Amarelo — conferência documental" },
  { valor: "vermelho", label: "Vermelho — verificação física" },
];

// Incoterms usados nas compras de importação.
export const INCOTERMS = ["FOB", "CIF", "CFR", "EXW", "FCA", "DAP"];

// Só as OC aprovadas (ou já enviadas/recebidas) podem ser ligadas a uma importação.
export const ESTADOS_OC_ELEGIVEL = ["aprovado", "enviado", "recebido"];

function hojeISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function formVazio() {
  return {
    pedido_id: "",
    fornecedor_id: "",
    fornecedor_internacional: "",
    transitario: "",
    estado: "encomendada",
    fatura_proforma: "",
    fatura_comercial: "",
    incoterm: "CIF",
    bl_awb: "",
    cnca: "",
    data_envio: "",
    data_prevista_chegada: "",
    frete: "",
    seguro: "",
    du_numero: "",
    manifesto_numero: "",
    data_chegada: "",
    terminal: "",
    du_registado_em: "",
    referencia_rupe: "",
    direitos_aduaneiros: "",
    emolumentos: "",
    iva_importacao: "",
    impostos_especiais: "",
    encargos_pagos: false,
    data_pagamento_encargos: "",
    canal_conferencia: "pendente",
    nota_desalfandegamento: "",
    data_desalfandegamento: "",
    taxas_terminal: "",
    nota_saida: "",
    data_saida: "",
    moeda: "EUR",
    cambio: "1",
    data_cambio_bna: "",
    valor_mercadoria_moeda: "",
    composicao_despachante: "repartido",
    despesas_aduancias: "",
    honorarios_despachante: "",
    armazenagem_transporte: "",
    rececao_confirmada: false,
    data_rececao_fisica: "",
    recebido_por: "",
    armazem_entrada: "",
    estado_conferencia: "conforme",
    motivo_divergencia: "",
    observacoes: "",
    data_processo: hojeISO(),
  };
}

// A reparticao do pagamento ao despachante vem dali: so reembolsos, so
// honorarios do servico, ou as duas partes.
function composicaoDoProcesso(p) {
  if (!p) return "repartido";
  const despesas = toNum(p.despesas_aduancias);
  const honorarios = toNum(p.honorarios_despachante);
  if (despesas > 0 && honorarios <= 0) return "despesas";
  if (honorarios > 0 && despesas <= 0) return "honorarios";
  return "repartido";
}

function formDoProcesso(p) {
  if (!p) return formVazio();
  return {
    pedido_id: p.pedido_id ? String(p.pedido_id) : "",
    fornecedor_id: p.fornecedor_id ? String(p.fornecedor_id) : "",
    fornecedor_internacional: p.fornecedor_internacional || "",
    transitario: p.transitario || "",
    estado: p.estado || "encomendada",
    fatura_proforma: p.fatura_proforma || "",
    fatura_comercial: p.fatura_comercial || "",
    incoterm: p.incoterm || "",
    bl_awb: p.bl_awb || "",
    cnca: p.cnca || "",
    data_envio: p.data_envio ? String(p.data_envio).slice(0, 10) : "",
    data_prevista_chegada: p.data_prevista_chegada ? String(p.data_prevista_chegada).slice(0, 10) : "",
    frete: p.frete ? String(p.frete) : "",
    seguro: p.seguro ? String(p.seguro) : "",
    du_numero: p.du_numero || "",
    manifesto_numero: p.manifesto_numero || "",
    data_chegada: p.data_chegada ? String(p.data_chegada).slice(0, 10) : "",
    terminal: p.terminal || "",
    du_registado_em: p.du_registado_em ? String(p.du_registado_em).slice(0, 10) : "",
    referencia_rupe: p.referencia_rupe || "",
    direitos_aduaneiros: p.direitos_aduaneiros ? String(p.direitos_aduaneiros) : "",
    emolumentos: p.emolumentos ? String(p.emolumentos) : "",
    iva_importacao: p.iva_importacao ? String(p.iva_importacao) : "",
    impostos_especiais: p.impostos_especiais ? String(p.impostos_especiais) : "",
    encargos_pagos: !!p.encargos_pagos,
    data_pagamento_encargos: p.data_pagamento_encargos ? String(p.data_pagamento_encargos).slice(0, 10) : "",
    canal_conferencia: p.canal_conferencia || "pendente",
    nota_desalfandegamento: p.nota_desalfandegamento || "",
    data_desalfandegamento: p.data_desalfandegamento ? String(p.data_desalfandegamento).slice(0, 10) : "",
    taxas_terminal: p.taxas_terminal ? String(p.taxas_terminal) : "",
    nota_saida: p.nota_saida || "",
    data_saida: p.data_saida ? String(p.data_saida).slice(0, 10) : "",
    moeda: p.moeda || "EUR",
    cambio: p.cambio != null ? String(p.cambio) : "1",
    data_cambio_bna: p.data_cambio_bna ? String(p.data_cambio_bna).slice(0, 10) : "",
    // Processos antigos só têm o CIF guardado.
    valor_mercadoria_moeda: p.valor_mercadoria_moeda
      ? String(p.valor_mercadoria_moeda)
      : p.valor_cif_moeda
        ? String(p.valor_cif_moeda)
        : "",
    composicao_despachante: composicaoDoProcesso(p),
    despesas_aduancias: p.despesas_aduancias ? String(p.despesas_aduancias) : "",
    honorarios_despachante: p.honorarios_despachante ? String(p.honorarios_despachante) : "",
    armazenagem_transporte: p.armazenagem_transporte ? String(p.armazenagem_transporte) : "",
    rececao_confirmada: !!p.rececao_confirmada,
    data_rececao_fisica: p.data_rececao_fisica ? String(p.data_rececao_fisica).slice(0, 10) : "",
    recebido_por: p.recebido_por || "",
    armazem_entrada: p.armazem_entrada || "",
    estado_conferencia: p.estado_conferencia || "conforme",
    motivo_divergencia: p.motivo_divergencia || "",
    observacoes: p.observacoes || "",
    data_processo: p.data_processo ? String(p.data_processo).slice(0, 10) : hojeISO(),
  };
}

function kz(v) {
  return Math.round(toNum(v)).toLocaleString("pt-AO");
}

// Quantidades por item, com a conferência guardada (se existir).
function itensConferenciaDe(p) {
  const base = Array.isArray(p?.itens) ? p.itens : [];
  const salvas = Array.isArray(p?.conferencia_itens) ? p.conferencia_itens : [];
  return base.map((it) => {
    const salva = salvas.find((c) => Number(c.pedido_item_id) === Number(it.id));
    return {
      pedido_item_id: it.id,
      material_nome: it.material_nome || "",
      unidade: it.unidade || "un",
      quantidade_encomendada: Number(it.quantidade) || 0,
      quantidade_recebida: salva ? Number(salva.quantidade_recebida) : Number(it.quantidade) || 0,
    };
  });
}

function dataHora(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleString("pt-AO");
}

export default function ImportacaoFormModal({ open, onClose, processo, pedidos = [], fornecedores = [], onConfirm }) {
  const [form, setForm] = useState(() => formDoProcesso(processo));
  const [conferencia, setConferencia] = useState(() => itensConferenciaDe(processo));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const { addToast } = useToast();
  const [ficheirosDocs, setFicheirosDocs] = useState(() => processo?.documentos_ficheiros || []);
  const [docsPendentes, setDocsPendentes] = useState({});
  const [enviandoDoc, setEnviandoDoc] = useState("");
  const enviados = DOCUMENTOS_IMPORTACAO.filter((d) => ficheirosDocs.some((f) => f.tipo === d.chave)).length;
  const pendentes = DOCUMENTOS_IMPORTACAO.filter((d) => docsPendentes[d.chave]).length;

  const carregarDocumentos = async () => {
    if (!processo?.id) {
      setFicheirosDocs([]);
      return;
    }
    try {
      const lista = await listarDocumentosImportacao(processo.id);
      setFicheirosDocs(Array.isArray(lista) ? lista : []);
    } catch {
      setFicheirosDocs([]);
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    let activo = true;
    (async () => {
      if (!processo?.id) {
        if (activo) setFicheirosDocs([]);
        return;
      }
      try {
        const lista = await listarDocumentosImportacao(processo.id);
        if (activo) setFicheirosDocs(Array.isArray(lista) ? lista : []);
      } catch {
        if (activo) setFicheirosDocs([]);
      }
    })();
    return () => { activo = false; };
  }, [open, processo?.id]);

  // Envia (ou substitui) o PDF de um dos documentos do dossier.
  const enviarDocumento = async (tipo, ficheiro) => {
    if (!ficheiro || !processo?.id) return;
    setEnviandoDoc(tipo);
    try {
      await anexarDocumento(processo.id, tipo, ficheiro);
      await carregarDocumentos();
      addToast("Documento enviado", "success");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao enviar o documento", "error");
    } finally {
      setEnviandoDoc("");
    }
  };

  const apagarDocumento = async (docId) => {
    try {
      await removerDocumento(docId);
      setFicheirosDocs((lista) => lista.filter((f) => f.id !== docId));
      addToast("Documento removido", "success");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao remover o documento", "error");
    }
  };

  const verDocumento = async (docId) => {
    try {
      await abrirDocumento(docId);
    } catch {
      addToast("Erro ao abrir o documento", "error");
    }
  };

  // Num processo novo os PDF ficam em memória e são enviados depois de guardar.
  const escolherPendente = (chave, ficheiro) => {
    setDocsPendentes((atual) => ({ ...atual, [chave]: ficheiro }));
  };

  const removerPendente = (chave) => {
    setDocsPendentes((atual) => {
      const novo = { ...atual };
      delete novo[chave];
      return novo;
    });
  };

  const enviarPendentes = async (importacaoId) => {
    let falhas = 0;
    for (const d of DOCUMENTOS_IMPORTACAO) {
      const ficheiro = docsPendentes[d.chave];
      if (!ficheiro) continue;
      try {
        await anexarDocumento(importacaoId, d.chave, ficheiro);
      } catch {
        falhas += 1;
      }
    }
    if (falhas > 0) {
      addToast(
        `Processo guardado, mas ${falhas} ${falhas === 1 ? "documento não foi enviado" : "documentos não foram enviados"}`,
        "warning"
      );
    }
  };

  // Mantém a OC já ligada visível mesmo que o estado mude, para não perder o dado.
  const pedidosElegiveis = (pedidos || []).filter(
    (p) => ESTADOS_OC_ELEGIVEL.includes(p.estado) || String(p.id) === String(form.pedido_id || "")
  );

  // Todos os fornecedores do cadastro: nacionais e internacionais.
  const fornecedoresLista = [...(fornecedores || [])].sort((a, b) =>
    String(a.nome || "").localeCompare(String(b.nome || ""), "pt")
  );
  const fornecedorEscolhido = fornecedoresLista.find((f) => String(f.id) === String(form.fornecedor_id || "")) || null;
  const despachantes = fornecedoresLista.filter((f) => Boolean(f.despachante_aduaneiro));

  const fase = FASE_ESTADO[form.estado] ?? 0;
  // Depois de lançar a entrada no stock, só as observações ficam editáveis.
  const bloqueadoStock = !!processo?.estoque_lancado;

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // FOB: frete e seguro ainda não estão na fatura. CIF: já estão.
  const fob = /^FOB/i.test(String(form.incoterm || "").trim());
  const mercadoria = toNum(form.valor_mercadoria_moeda);
  const frete = toNum(form.frete);
  const seguro = toNum(form.seguro);
  const cambio = toNum(form.cambio) || 1;
  const cifMoeda = fob ? mercadoria + frete + seguro : mercadoria;
  const valorKz = cifMoeda * cambio;
  // Valor que vai ao despachante: so as partes escolhidas no seletor.
  const despesasDespachante = form.composicao_despachante === "honorarios" ? 0 : toNum(form.despesas_aduancias);
  const honorariosServico = form.composicao_despachante === "despesas" ? 0 : toNum(form.honorarios_despachante);
  // Na encomenda o pagamento ao despachante ainda nao existe.
  const totalDespachante = form.estado === "encomendada" ? 0 : despesasDespachante + honorariosServico;
  // Encargos da AGT que entram no custo nacionalizado.
  const totalEncargos =
    toNum(form.direitos_aduaneiros) +
    toNum(form.emolumentos) +
    toNum(form.iva_importacao) +
    toNum(form.impostos_especiais);
  const armazenagem = toNum(form.armazenagem_transporte);
  const taxasTerminal = toNum(form.taxas_terminal);
  const custoTotal = valorKz + totalEncargos + totalDespachante + armazenagem + taxasTerminal;
  // Conferência: total recebido e custo desembarcado por unidade.
  const totalRecebido = conferencia.reduce((s, c) => s + toNum(c.quantidade_recebida), 0);
  const custoUnitDesembarcado = totalRecebido > 0 ? custoTotal / totalRecebido : 0;
  const setQtdRecebida = (id, v) =>
    setConferencia((cs) => cs.map((c) => (c.pedido_item_id === id ? { ...c, quantidade_recebida: v } : c)));

  const gerarDocumentoEntrada = async () => {
    try {
      const org = (await buscarOrganizacao().catch(() => null)) || {};
      await gerarEntradaStockImportacaoPdf(processo, org);
    } catch {
      addToast("Erro ao gerar o documento de entrada", "error");
    }
  };

  const confirmar = async () => {
    setErro("");
    if (!form.pedido_id) {
      setErro("Escolha a ordem de compra (encomenda) da importação");
      return;
    }
    if (!form.fornecedor_id) {
      setErro("Escolha o fornecedor da importação");
      return;
    }
    if (fornecedorEscolhido?.ambito === "internacional" && !String(fornecedorEscolhido.pais || "").trim()) {
      setErro("O fornecedor internacional não tem país de origem. Complete o cadastro em Compras › Fornecedores.");
      return;
    }
    if (!toNum(form.cambio)) {
      setErro("A taxa de câmbio do BNA deve ser maior que zero");
      return;
    }
    if (fase >= 1 && !String(form.bl_awb || "").trim()) {
      setErro("Indique o BL ou AWB do embarque para avançar o processo");
      return;
    }
    if (fase >= 2 && mercadoria <= 0) {
      setErro("Indique o valor da mercadoria da fatura proforma");
      return;
    }
    // Depois da entrada no stock, só as observações podem ser alteradas.
    if (processo?.estoque_lancado) {
      setSubmetendo(true);
      const ok = await onConfirm({ observacoes: form.observacoes });
      setSubmetendo(false);
      if (ok) onClose();
      return;
    }
    if (form.estado === "concluida") {
      if (!form.rececao_confirmada) {
        setErro("Confirme a receção física no armazém antes de concluir");
        return;
      }
      if (!form.data_rececao_fisica) {
        setErro("Indique a data da receção física no armazém");
        return;
      }
      if (conferencia.length > 0 && totalRecebido <= 0) {
        setErro("Indique as quantidades recebidas na conferência");
        return;
      }
      if (!["conforme", "com_divergencia"].includes(form.estado_conferencia)) {
        setErro("Indique o estado da conferência de quantidades");
        return;
      }
      if (form.estado_conferencia === "com_divergencia" && !String(form.motivo_divergencia || "").trim()) {
        setErro("Indique o motivo ou o tratamento da divergência");
        return;
      }
    }
    setSubmetendo(true);
    const ok = await onConfirm({
      pedido_id: form.pedido_id ? Number(form.pedido_id) : null,
      fornecedor_id: Number(form.fornecedor_id),
      fornecedor_internacional: (fornecedorEscolhido?.nome || form.fornecedor_internacional).trim(),
      transitario: form.transitario,
      estado: form.estado,
      fatura_proforma: form.fatura_proforma,
      fatura_comercial: form.fatura_comercial,
      incoterm: form.incoterm,
      bl_awb: form.bl_awb,
      cnca: form.cnca,
      data_envio: form.data_envio || null,
      frete,
      seguro,
      du_numero: form.du_numero,
      manifesto_numero: form.manifesto_numero,
      data_chegada: form.data_chegada || null,
      terminal: form.terminal,
      du_registado_em: form.du_registado_em || null,
      referencia_rupe: form.referencia_rupe,
      direitos_aduaneiros: toNum(form.direitos_aduaneiros),
      emolumentos: toNum(form.emolumentos),
      iva_importacao: toNum(form.iva_importacao),
      impostos_especiais: toNum(form.impostos_especiais),
      encargos_pagos: !!form.encargos_pagos,
      data_pagamento_encargos: form.data_pagamento_encargos || null,
      canal_conferencia: form.canal_conferencia,
      nota_desalfandegamento: form.nota_desalfandegamento,
      data_desalfandegamento: form.data_desalfandegamento || null,
      taxas_terminal: taxasTerminal,
      nota_saida: form.nota_saida,
      data_saida: form.data_saida || null,
      moeda: form.moeda,
      cambio,
      data_cambio_bna: form.data_cambio_bna || null,
      valor_mercadoria_moeda: mercadoria,
      despesas_aduancias: despesasDespachante,
      honorarios_despachante: honorariosServico,
      armazenagem_transporte: armazenagem,
      rececao_confirmada: !!form.rececao_confirmada,
      data_rececao_fisica: form.data_rececao_fisica || null,
      recebido_por: form.recebido_por,
      armazem_entrada: form.armazem_entrada,
      estado_conferencia: form.estado_conferencia,
      motivo_divergencia: form.motivo_divergencia,
      conferencia_itens: conferencia.map((c) => ({
        pedido_item_id: c.pedido_item_id,
        material_nome: c.material_nome,
        quantidade_encomendada: toNum(c.quantidade_encomendada),
        quantidade_recebida: toNum(c.quantidade_recebida),
      })),
      observacoes: form.observacoes,
      data_prevista_chegada: form.data_prevista_chegada || null,
      data_processo: form.data_processo || null,
    });
    setSubmetendo(false);
    if (ok) {
      const criado = typeof ok === "object" ? ok : null;
      const importacaoId = criado?.id || processo?.id;
      if (importacaoId && Object.keys(docsPendentes).length > 0) await enviarPendentes(importacaoId);
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={processo ? `Editar importação ${processo.numero}` : "Nova importação / despacho aduaneiro"}
      description="Dossier de comércio externo, transitário e custo nacionalizado (F06)."
      icon="upload"
      size="full"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="button" onClick={confirmar} loading={submetendo}>
            {processo ? "Guardar alterações" : "Registar processo"}
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        {form.estado !== "encomendada" && (
          <FormField label="Estado do processo">
            <select className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value)}>
              {ESTADOS_IMPORTACAO.map((e) => (
                <option key={e.valor} value={e.valor}>{e.label}</option>
              ))}
            </select>
          </FormField>
        )}

        {form.estado === "encomendada" && (
        <>
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">1. Identificação do processo</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Ordem de compra (OC)" obrigatorio>
                <select className={inputCls} value={form.pedido_id} onChange={(e) => {
                  const id = e.target.value;
                  const pedido = (pedidos || []).find((p) => String(p.id) === id);
                  const doCadastro = pedido?.fornecedor_id
                    ? fornecedoresLista.find((f) => String(f.id) === String(pedido.fornecedor_id))
                    : fornecedoresLista.find(
                      (f) => String(f.nome || "").trim().toLowerCase() === String(pedido?.fornecedor_nome || "").trim().toLowerCase()
                    );
                  const moedaPedido = pedido?.moeda || "AOA";
                  setForm((f) => ({
                    ...f,
                    pedido_id: id,
                    fatura_proforma: pedido?.numero || "",
                    fornecedor_id: !id ? f.fornecedor_id : doCadastro ? String(doCadastro.id) : "",
                    fornecedor_internacional: !id ? f.fornecedor_internacional : (doCadastro?.nome || pedido?.fornecedor_nome || ""),
                    moeda: !id ? f.moeda : moedaPedido,
                    valor_mercadoria_moeda: !id
                      ? f.valor_mercadoria_moeda
                      : (toNum(pedido?.total) > 0 ? String(pedido.total) : ""),
                    cambio: !id ? f.cambio : (pedido?.cambio != null && Number(pedido.cambio) > 0 ? String(pedido.cambio) : (moedaPedido === "AOA" ? "1" : (f.cambio || "1"))),
                  }));
                }}>
                  <option value="">Selecione a ordem de compra</option>
                  {pedidosElegiveis.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.numero} — {p.fornecedor_nome}
                    </option>
                  ))}
                </select>
                {pedidosElegiveis.length === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Não há ordens de compra aprovadas. Aprove a encomenda na aba Encomendas primeiro.
                  </p>
                )}
              </FormField>
              <FormField label="Estado do processo">
                <select className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value)}>
                  {ESTADOS_IMPORTACAO.map((e) => (
                    <option key={e.valor} value={e.valor}>{e.label}</option>
                  ))}
                </select>
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Fornecedor (nacional ou internacional)" obrigatorio>
                <select className={inputCls} value={form.fornecedor_id}
                  onChange={(e) => {
                    const id = e.target.value;
                    const f = fornecedoresLista.find((x) => String(x.id) === id);
                    setForm((atual) => ({ ...atual, fornecedor_id: id, fornecedor_internacional: f?.nome || "" }));
                  }}>
                  <option value="">Selecione o fornecedor</option>
                  {fornecedoresLista.map((f) => (
                    <option key={f.id} value={String(f.id)}>
                      {f.nome}
                      {f.ambito === "internacional" ? ` — Internacional${f.pais ? ` (${f.pais})` : ""}` : " — Nacional"}
                    </option>
                  ))}
                </select>
                {fornecedoresLista.length === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ainda não há fornecedores. Cadastre em Compras › Fornecedores.
                  </p>
                )}
                {fornecedorEscolhido?.ambito === "internacional" && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {fornecedorEscolhido.pais
                      ? `Fornecedor internacional · País de origem: ${fornecedorEscolhido.pais}`
                      : "Fornecedor internacional sem país de origem no cadastro."}
                  </p>
                )}
              </FormField>
              <FormField label="Despachante aduaneiro / transitário">
                <input className={inputCls} list="lista-despachantes" value={form.transitario}
                  onChange={(e) => set("transitario", e.target.value)}
                  placeholder="Ex.: Portocargo & Cargo Center" />
                <datalist id="lista-despachantes">
                  {despachantes.map((d) => (
                    <option key={d.id} value={d.nome} />
                  ))}
                </datalist>
                <p className="mt-1 text-xs text-muted-foreground">
                  Escolha um despachante do cadastro ou escreva outro nome.
                </p>
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Fatura proforma (n.º da encomenda)">
                <input className={`${inputCls} bg-muted/50`} value={form.fatura_proforma} readOnly
                  placeholder="Escolha a encomenda" />
                <p className="mt-1 text-xs text-muted-foreground">
                  O n.º da fatura proforma é o mesmo da encomenda.
                </p>
              </FormField>
              <FormField label="Incoterm">
                <input className={inputCls} value={form.incoterm}
                  onChange={(e) => set("incoterm", e.target.value)}
                  placeholder="Ex.: CIF Luanda" />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="N.º DU / licenciamento">
                <input className={inputCls} value={form.du_numero}
                  onChange={(e) => set("du_numero", e.target.value)}
                  placeholder="Ex.: DU-2026-0041982-AO" />
              </FormField>
              <FormField label="Data do processo">
                <input type="date" className={inputCls} value={form.data_processo}
                  onChange={(e) => set("data_processo", e.target.value)} />
              </FormField>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">2. Estrutura de custos (landed cost)</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Moeda">
                <select className={inputCls} value={form.moeda} onChange={(e) => set("moeda", e.target.value)}>
                  <option value="EUR">EUR — Euro</option>
                  <option value="USD">USD — Dólar</option>
                  <option value="AOA">AOA — Kwanza</option>
                </select>
              </FormField>
              <FormField label="Taxa de câmbio">
                <NumeroInput className={inputCls} value={form.cambio} onChange={(e) => set("cambio", e.target.value)} placeholder="0" />
              </FormField>
              <FormField label="Valor mercadoria CIF">
                <NumeroInput className={inputCls} value={form.valor_mercadoria_moeda} onChange={(e) => set("valor_mercadoria_moeda", e.target.value)} placeholder="0" />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Armazenagem e transporte">
                <NumeroInput className={inputCls} value={form.armazenagem_transporte} onChange={(e) => set("armazenagem_transporte", e.target.value)} placeholder="0" />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Valor CIF em Kwanzas</p>
                <p className="text-base font-semibold tabular-nums text-foreground">{kz(valorKz)} Kz</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Custo total nacionalizado</p>
                <p className="text-base font-semibold tabular-nums text-brand-ink">{kz(custoTotal)} Kz</p>
              </div>
            </div>
          </section>

          <FormField label="Observações">
            <textarea rows={2} className={inputCls} value={form.observacoes}
              onChange={(e) => set("observacoes", e.target.value)} placeholder="Notas do processo..." />
          </FormField>
        </>
        )}

        {form.estado === "em_transito" && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">2. Em trânsito — embarque</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Bill of Lading / AWB" obrigatorio>
                <input className={inputCls} value={form.bl_awb}
                  onChange={(e) => set("bl_awb", e.target.value)}
                  placeholder="Ex.: MSKU94810224" />
              </FormField>
              <FormField label="CNCA (transporte marítimo)">
                <input className={inputCls} value={form.cnca}
                  onChange={(e) => set("cnca", e.target.value)}
                  placeholder="Ex.: CNCA-2026-00871" />
                <p className="mt-1 text-xs text-muted-foreground">
                  Só para carga marítima. Deixe vazio nos outros transportes.
                </p>
              </FormField>
              <FormField label="Data de envio">
                <input type="date" className={inputCls} value={form.data_envio}
                  onChange={(e) => set("data_envio", e.target.value)} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label={`Frete (${form.moeda})`}>
                <NumeroInput className={inputCls} value={form.frete}
                  onChange={(e) => set("frete", e.target.value)} placeholder="0" />
              </FormField>
              <FormField label={`Seguro (${form.moeda})`}>
                <NumeroInput className={inputCls} value={form.seguro}
                  onChange={(e) => set("seguro", e.target.value)} placeholder="0" />
              </FormField>
              <FormField label="Data prevista de chegada">
                <input type="date" className={inputCls} value={form.data_prevista_chegada}
                  onChange={(e) => set("data_prevista_chegada", e.target.value)} />
                <p className="mt-1 text-xs text-muted-foreground">
                  O sistema avisa um dia antes, no dia e se a encomenda atrasar.
                </p>
              </FormField>
            </div>
            <p className="text-xs text-muted-foreground">
              {fob
                ? "Com Incoterm FOB, o frete e o seguro entram no cálculo do CIF."
                : "Com Incoterm CIF, o frete e o seguro já estão na fatura e só ficam registados."}
            </p>
          </section>
        )}

        {form.estado === "em_desalfandegamento" && (
          <>
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">3. Desalfandegamento — DU, RUPE e impostos</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField label="Moeda">
                  <select className={inputCls} value={form.moeda} onChange={(e) => set("moeda", e.target.value)}>
                    <option value="EUR">EUR — Euro</option>
                    <option value="USD">USD — Dólar</option>
                    <option value="AOA">AOA — Kwanza</option>
                  </select>
                </FormField>
                <FormField label="Taxa de câmbio do BNA">
                  <NumeroInput className={inputCls} value={form.cambio}
                    onChange={(e) => set("cambio", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="Data da taxa do BNA">
                  <input type="date" className={inputCls} value={form.data_cambio_bna}
                    onChange={(e) => set("data_cambio_bna", e.target.value)} />
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <FormField label={`Valor da mercadoria (${form.moeda})`} obrigatorio>
                  <NumeroInput className={inputCls} value={form.valor_mercadoria_moeda}
                    onChange={(e) => set("valor_mercadoria_moeda", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="Manifesto de carga">
                  <input className={inputCls} value={form.manifesto_numero}
                    onChange={(e) => set("manifesto_numero", e.target.value)}
                    placeholder="Ex.: MAN-2026-0042" />
                </FormField>
                <FormField label="Data de chegada da carga">
                  <input type="date" className={inputCls} value={form.data_chegada}
                    onChange={(e) => set("data_chegada", e.target.value)} />
                </FormField>
                <FormField label="Terminal / armazém aduaneiro">
                  <input className={inputCls} value={form.terminal}
                    onChange={(e) => set("terminal", e.target.value)}
                    placeholder="Ex.: Terminal Multimodal de Luanda" />
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <FormField label="N.º DU (ASYCUDA World)">
                  <input className={inputCls} value={form.du_numero}
                    onChange={(e) => set("du_numero", e.target.value)}
                    placeholder="Ex.: DU-2026-0041982-AO" />
                </FormField>
                <FormField label="DU registado em">
                  <input type="date" className={inputCls} value={form.du_registado_em}
                    onChange={(e) => set("du_registado_em", e.target.value)} />
                </FormField>
                <FormField label="Referência RUPE">
                  <input className={inputCls} value={form.referencia_rupe}
                    onChange={(e) => set("referencia_rupe", e.target.value)}
                    placeholder="Ex.: RUPE-2026-118342" />
                </FormField>
                <FormField label="Canal de conferência">
                  <select className={inputCls} value={form.canal_conferencia}
                    onChange={(e) => set("canal_conferencia", e.target.value)}>
                    {CANAIS_CONFERENCIA.map((c) => (
                      <option key={c.valor} value={c.valor}>{c.label}</option>
                    ))}
                  </select>
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <FormField label="Direitos aduaneiros (Kz)">
                  <NumeroInput className={inputCls} value={form.direitos_aduaneiros}
                    onChange={(e) => set("direitos_aduaneiros", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="Emolumentos (Kz)">
                  <NumeroInput className={inputCls} value={form.emolumentos}
                    onChange={(e) => set("emolumentos", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="IVA de importação (Kz)">
                  <NumeroInput className={inputCls} value={form.iva_importacao}
                    onChange={(e) => set("iva_importacao", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="Impostos especiais (Kz)">
                  <NumeroInput className={inputCls} value={form.impostos_especiais}
                    onChange={(e) => set("impostos_especiais", e.target.value)} placeholder="0" />
                </FormField>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-border p-3">
                <p className="text-sm font-medium text-foreground">
                  Total dos encargos da AGT: {kz(totalEncargos)} Kz
                </p>
                <label className="flex items-center gap-2 text-sm text-foreground">
                  <input type="checkbox" checked={!!form.encargos_pagos}
                    onChange={(e) => set("encargos_pagos", e.target.checked)} />
                  Encargos pagos
                </label>
                <FormField label="Data do pagamento">
                  <input type="date" className={inputCls} value={form.data_pagamento_encargos}
                    onChange={(e) => set("data_pagamento_encargos", e.target.value)} />
                </FormField>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">4. Taxas portuárias e honorários do despachante</h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <FormField label="Taxas portuárias / terminal (Kz)">
                  <NumeroInput className={inputCls} value={form.taxas_terminal}
                    onChange={(e) => set("taxas_terminal", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="Armazenagem e transporte (Kz)">
                  <NumeroInput className={inputCls} value={form.armazenagem_transporte}
                    onChange={(e) => set("armazenagem_transporte", e.target.value)} placeholder="0" />
                </FormField>
                <FormField label="Repartição do honorário">
                  <select className={inputCls} value={form.composicao_despachante}
                    onChange={(e) => set("composicao_despachante", e.target.value)}>
                    <option value="repartido">Repartido (despesas + honorários)</option>
                    <option value="despesas">Só despesas aduaneiras (reembolsos)</option>
                    <option value="honorarios">Só honorários do despachante (serviço)</option>
                  </select>
                </FormField>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {form.composicao_despachante !== "honorarios" && (
                  <FormField label="Despesas aduaneiras — reembolsos (Kz)">
                    <NumeroInput className={inputCls} value={form.despesas_aduancias}
                      onChange={(e) => set("despesas_aduancias", e.target.value)} placeholder="0" />
                  </FormField>
                )}
                {form.composicao_despachante !== "despesas" && (
                  <FormField label="Honorários do despachante (Kz)">
                    <NumeroInput className={inputCls} value={form.honorarios_despachante}
                      onChange={(e) => set("honorarios_despachante", e.target.value)} placeholder="0" />
                  </FormField>
                )}
              </div>
            </section>

            <section className="space-y-3 rounded-lg border border-border bg-muted/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">Prévia do Landed Cost</h3>
                <p className="text-base font-semibold tabular-nums text-brand-ink">{kz(custoTotal)} Kz</p>
              </div>
              <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Valor da mercadoria ({form.moeda})</dt>
                  <dd className="tabular-nums text-foreground">{kz(mercadoria)}</dd>
                </div>
                {fob && (
                  <>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Frete ({form.moeda})</dt>
                      <dd className="tabular-nums text-foreground">{kz(frete)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Seguro ({form.moeda})</dt>
                      <dd className="tabular-nums text-foreground">{kz(seguro)}</dd>
                    </div>
                  </>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">CIF ({form.moeda})</dt>
                  <dd className="tabular-nums text-foreground">{kz(cifMoeda)}</dd>
                </div>
                <div className="flex justify-between gap-3 font-medium">
                  <dt className="text-foreground">CIF em Kwanzas</dt>
                  <dd className="tabular-nums text-foreground">{kz(valorKz)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Encargos da AGT</dt>
                  <dd className="tabular-nums text-foreground">{kz(totalEncargos)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Despachante</dt>
                  <dd className="tabular-nums text-foreground">{kz(totalDespachante)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Taxas portuárias</dt>
                  <dd className="tabular-nums text-foreground">{kz(taxasTerminal)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Armazenagem e transporte</dt>
                  <dd className="tabular-nums text-foreground">{kz(armazenagem)}</dd>
                </div>
              </dl>
              <p className="text-xs text-muted-foreground">
                Custo nacionalizado = CIF em Kz + encargos da AGT + despachante + taxas portuárias + armazenagem.
              </p>
            </section>
          </>
        )}

        {form.estado === "desalfandegado" && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Libertação e saída da carga</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Nota de desalfandegamento">
                <input className={inputCls} value={form.nota_desalfandegamento}
                  onChange={(e) => set("nota_desalfandegamento", e.target.value)}
                  placeholder="N.º da nota de libertação" />
              </FormField>
              <FormField label="Data da libertação">
                <input type="date" className={inputCls} value={form.data_desalfandegamento}
                  onChange={(e) => set("data_desalfandegamento", e.target.value)} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Nota de saída">
                <input className={inputCls} value={form.nota_saida}
                  onChange={(e) => set("nota_saida", e.target.value)}
                  placeholder="N.º da nota de saída do terminal" />
              </FormField>
              <FormField label="Data de saída para o armazém">
                <input type="date" className={inputCls} value={form.data_saida}
                  onChange={(e) => set("data_saida", e.target.value)} />
              </FormField>
            </div>
            <p className="text-xs text-muted-foreground">
              Indique a data da libertação. O estado Concluída lança a mercadoria no stock com o custo nacionalizado.
            </p>
          </section>
        )}

        {form.estado === "concluida" && (
          <>
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Libertação e saída da carga</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Nota de desalfandegamento">
                <input className={inputCls} value={form.nota_desalfandegamento} disabled={bloqueadoStock}
                  onChange={(e) => set("nota_desalfandegamento", e.target.value)}
                  placeholder="N.º da nota de libertação" />
              </FormField>
              <FormField label="Data da libertação (desalfandegamento)" obrigatorio>
                <input type="date" className={inputCls} value={form.data_desalfandegamento} disabled={bloqueadoStock}
                  onChange={(e) => set("data_desalfandegamento", e.target.value)} />
              </FormField>
              <FormField label="Nota de saída">
                <input className={inputCls} value={form.nota_saida} disabled={bloqueadoStock}
                  onChange={(e) => set("nota_saida", e.target.value)}
                  placeholder="N.º da nota de saída do terminal" />
              </FormField>
              <FormField label="Data de saída para o armazém" obrigatorio>
                <input type="date" className={inputCls} value={form.data_saida} disabled={bloqueadoStock}
                  onChange={(e) => set("data_saida", e.target.value)} />
              </FormField>
            </div>
            <p className="text-xs text-muted-foreground">
              Preencha estes dados se ainda não guardou a libertação. Ao concluir, o sistema gera o documento de entrada no stock.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Entrada no stock e custo nacionalizado</h3>
            <div className="space-y-2 rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">Conferência de quantidades</p>
                <p className="text-xs text-muted-foreground">
                  Total recebido: {totalRecebido.toLocaleString("pt-AO")} · Custo desembarcado: {kz(custoUnitDesembarcado)} Kz/un
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="py-1.5 pr-2 font-medium">Item</th>
                      <th className="py-1.5 pr-2 text-right font-medium">Encomendado</th>
                      <th className="py-1.5 pr-2 text-right font-medium">Recebido</th>
                      <th className="py-1.5 pr-2 text-right font-medium">Diferença</th>
                      <th className="py-1.5 text-right font-medium">Landed Cost unit.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conferencia.map((c) => {
                      const dif = toNum(c.quantidade_recebida) - toNum(c.quantidade_encomendada);
                      return (
                        <tr key={c.pedido_item_id} className="border-b border-border/60 last:border-0">
                          <td className="py-1.5 pr-2 text-foreground">{c.material_nome || "—"}</td>
                          <td className="py-1.5 pr-2 text-right tabular-nums">
                            {toNum(c.quantidade_encomendada).toLocaleString("pt-AO")} {c.unidade}
                          </td>
                          <td className="py-1.5 pr-2 text-right">
                            <input type="number" min="0" step="0.01" disabled={bloqueadoStock}
                              className={`${inputCls} w-24 text-right`} value={c.quantidade_recebida}
                              onChange={(e) => setQtdRecebida(c.pedido_item_id, e.target.value)} />
                          </td>
                          <td className={`py-1.5 pr-2 text-right tabular-nums ${
                            dif === 0 ? "text-muted-foreground" : dif < 0 ? "text-error-ink" : "text-warning-ink"
                          }`}>
                            {dif > 0 ? "+" : ""}{dif.toLocaleString("pt-AO")}
                          </td>
                          <td className="py-1.5 text-right tabular-nums text-muted-foreground">
                            {kz(custoUnitDesembarcado)} Kz
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {conferencia.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  A encomenda ligada não tem itens para conferir.
                </p>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Estado da conferência" obrigatorio>
                  <select className={inputCls} value={form.estado_conferencia} disabled={bloqueadoStock}
                    onChange={(e) => set("estado_conferencia", e.target.value)}>
                    <option value="conforme">Conforme — chegou tudo</option>
                    <option value="com_divergencia">Com divergência — falta ou sobra</option>
                  </select>
                </FormField>
                {form.estado_conferencia === "com_divergencia" && (
                  <FormField label="Motivo / tratamento da divergência" obrigatorio>
                    <textarea rows={2} className={inputCls} value={form.motivo_divergencia} disabled={bloqueadoStock}
                      onChange={(e) => set("motivo_divergencia", e.target.value)}
                      placeholder="Ex.: falta de 3 caixas; reclamação ao fornecedor; bobina avariada; registo de quebra..." />
                  </FormField>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Receção física no armazém" obrigatorio>
                <label className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground">
                  <input type="checkbox" checked={!!form.rececao_confirmada} disabled={bloqueadoStock}
                    onChange={(e) => set("rececao_confirmada", e.target.checked)} />
                  Confirmo a receção física da mercadoria
                </label>
              </FormField>
              <FormField label="Data da receção física" obrigatorio>
                <input type="date" className={inputCls} value={form.data_rececao_fisica} disabled={bloqueadoStock}
                  onChange={(e) => set("data_rececao_fisica", e.target.value)} />
              </FormField>
              <FormField label="Recebido por">
                <input className={inputCls} value={form.recebido_por} disabled={bloqueadoStock}
                  onChange={(e) => set("recebido_por", e.target.value)} placeholder="Nome de quem recebeu" />
              </FormField>
              <FormField label="Armazém / local de entrada">
                <input className={inputCls} value={form.armazem_entrada} disabled={bloqueadoStock}
                  onChange={(e) => set("armazem_entrada", e.target.value)} placeholder="Ex.: Armazém Central — Luanda" />
              </FormField>
            </div>
            {processo?.resumo_fecho?.length > 0 && (
              <div className="space-y-2 rounded-lg border border-border p-3">
                <p className="text-sm font-medium text-foreground">Fecho do stock — antes e depois</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="py-1.5 pr-2 font-medium">Item</th>
                        <th className="py-1.5 pr-2 text-right font-medium">Saldo anterior</th>
                        <th className="py-1.5 pr-2 text-right font-medium">Entrada</th>
                        <th className="py-1.5 pr-2 text-right font-medium">Novo saldo</th>
                        <th className="py-1.5 pr-2 text-right font-medium">CMP anterior</th>
                        <th className="py-1.5 text-right font-medium">Novo CMP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {processo.resumo_fecho.map((r, idx) => (
                        <tr key={`${r.material_id}-${idx}`} className="border-b border-border/60 last:border-0">
                          <td className="py-1.5 pr-2 text-foreground">{r.material_nome || "—"}</td>
                          <td className="py-1.5 pr-2 text-right tabular-nums">{kz(r.quantidade_anterior)}</td>
                          <td className="py-1.5 pr-2 text-right tabular-nums">{kz(r.quantidade_entrada)}</td>
                          <td className="py-1.5 pr-2 text-right tabular-nums font-medium">{kz(r.quantidade_nova)}</td>
                          <td className="py-1.5 pr-2 text-right tabular-nums text-muted-foreground">{kz(r.custo_medio_anterior)}</td>
                          <td className="py-1.5 text-right tabular-nums text-brand-ink">{kz(r.custo_medio_novo)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground">
                  Valores em Kz. O novo CMP é o custo médio ponderado depois da entrada.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-3">
              <div>
                <p className="text-xs font-medium text-muted-foreground">Documento de entrada no stock</p>
                <p className="text-sm font-semibold text-foreground">{processo?.documento_entrada || "Gerado ao concluir"}</p>
                {processo?.documento_entrada && (
                  <Button type="button" variant="secondary" onClick={gerarDocumentoEntrada}>
                    Gerar PDF
                  </Button>
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Concluído em</p>
                <p className="text-sm font-semibold text-foreground">{processo?.fechado_em ? dataHora(processo.fechado_em) : "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Concluído por</p>
                <p className="text-sm font-semibold text-foreground">{processo?.fechado_por || "—"}</p>
              </div>
            </div>

            <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning-ink">
              {bloqueadoStock
                ? "Registo bloqueado: a importação e os valores de custo/stock já foram lançados. Só as observações podem ser alteradas. Correções exigem um processo de estorno/ajuste controlado."
                : "Atenção: ao guardar como Concluída, o sistema lança a entrada no stock, soma as quantidades recebidas e atualiza o Custo Médio Ponderado. Depois, a importação e os custos ficam bloqueados para edição direta."}
            </p>
            <FormField label="Observações da entrada no stock">
              <textarea rows={2} className={inputCls} value={form.observacoes}
                onChange={(e) => set("observacoes", e.target.value)} placeholder="Notas do processo..." />
            </FormField>
          </section>
          </>
        )}

        {form.estado === "cancelado" && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Cancelamento do processo</h3>
            <p className="text-xs text-muted-foreground">
              O processo cancelado não avança nem lança mercadoria no stock.
            </p>
            <FormField label="Motivo do cancelamento / observações">
              <textarea rows={3} className={inputCls} value={form.observacoes}
                onChange={(e) => set("observacoes", e.target.value)} placeholder="Explique o motivo do cancelamento..." />
            </FormField>
          </section>
        )}

        {form.estado === "encomendada" && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">Documentos do processo</h3>
              <span className="text-xs text-muted-foreground">
                {processo?.id ? enviados : pendentes} de {DOCUMENTOS_IMPORTACAO.length} enviados
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Envie o PDF de cada documento. Um novo envio substitui o ficheiro anterior.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DOCUMENTOS_IMPORTACAO.map((d) => {
                const ficheiro = ficheirosDocs.find((f) => f.tipo === d.chave);
                const pendente = docsPendentes[d.chave];
                return (
                  <div key={d.chave} className="space-y-1.5 rounded-lg border border-border px-3 py-2 text-sm text-foreground">
                    <p className="font-medium">{d.label}</p>
                    {ficheiro ? (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="max-w-40 truncate text-muted-foreground" title={ficheiro.nome_original}>
                          {ficheiro.nome_original}
                        </span>
                        <button type="button" onClick={() => verDocumento(ficheiro.id)}
                          className="font-medium text-brand-ink hover:underline">
                          Ver
                        </button>
                        {!bloqueadoStock && (
                          <button type="button" onClick={() => apagarDocumento(ficheiro.id)}
                            className="font-medium text-error-ink hover:underline">
                            Remover
                          </button>
                        )}
                      </div>
                    ) : pendente ? (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="max-w-40 truncate text-muted-foreground" title={pendente.name}>
                          {pendente.name}
                        </span>
                        <button type="button" onClick={() => removerPendente(d.chave)}
                          className="font-medium text-error-ink hover:underline">
                          Remover
                        </button>
                        <span className="text-muted-foreground">Enviado ao guardar</span>
                      </div>
                    ) : (
                      <div>
                        <input type="file" accept="application/pdf"
                          disabled={bloqueadoStock || enviandoDoc === d.chave}
                          onChange={(e) => {
                            const arq = e.target.files?.[0];
                            if (arq) {
                              if (processo?.id) enviarDocumento(d.chave, arq);
                              else escolherPendente(d.chave, arq);
                            }
                            e.target.value = "";
                          }}
                          className="block w-full text-xs text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium file:text-foreground" />
                        {enviandoDoc === d.chave && (
                          <p className="mt-1 text-xs text-muted-foreground">A enviar...</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {erro && <p className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error-ink">{erro}</p>}
      </div>
    </Modal>
  );
}
