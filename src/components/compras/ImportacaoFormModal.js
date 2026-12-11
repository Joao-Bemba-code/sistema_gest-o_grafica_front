"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls } from "@/lib/formClasses";
import { toNum } from "@/lib/estoque";

export const ESTADOS_IMPORTACAO = [
  { valor: "encomendada", label: "Encomendada" },
  { valor: "em_transito", label: "Em trânsito" },
  { valor: "em_desalfandegamento", label: "Em desalfandegamento" },
  { valor: "desalfandegado", label: "Desalfandegado" },
  { valor: "concluida", label: "Concluída (no stock)" },
  { valor: "cancelado", label: "Cancelado" },
];

// Canal de conferência da alfândega (ASYCUDA World).
export const CANAIS_CONFERENCIA = [
  { valor: "pendente", label: "Ainda sem canal" },
  { valor: "verde", label: "Verde — libertação rápida" },
  { valor: "azul", label: "Azul — controlo documental posterior" },
  { valor: "amarelo", label: "Amarelo — conferência documental" },
  { valor: "vermelho", label: "Vermelho — verificação física" },
];

export const DOCUMENTOS_IMPORTACAO = [
  { chave: "fatura_comercial_packing", label: "Fatura comercial e packing list" },
  { chave: "certificado_origem", label: "Certificado de origem" },
  { chave: "bl_original", label: "Bill of Lading original (legalizado)" },
  { chave: "nota_liquidacao_agt", label: "Nota de liquidação AGT" },
  { chave: "guia_entrega_armazem", label: "Guia de entrega em armazém" },
];

const DOCS_VAZIOS = DOCUMENTOS_IMPORTACAO.reduce((acc, d) => ({ ...acc, [d.chave]: false }), {});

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
    incoterm: "CIF Luanda",
    bl_awb: "",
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
    valor_cif_moeda: "",
    composicao_despachante: "repartido",
    despesas_aduancias: "",
    honorarios_despachante: "",
    armazenagem_transporte: "",
    documentos: { ...DOCS_VAZIOS },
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
    incoterm: p.incoterm || "",
    bl_awb: p.bl_awb || "",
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
    valor_cif_moeda: p.valor_cif_moeda ? String(p.valor_cif_moeda) : "",
    composicao_despachante: composicaoDoProcesso(p),
    despesas_aduancias: p.despesas_aduancias ? String(p.despesas_aduancias) : "",
    honorarios_despachante: p.honorarios_despachante ? String(p.honorarios_despachante) : "",
    armazenagem_transporte: p.armazenagem_transporte ? String(p.armazenagem_transporte) : "",
    documentos: { ...DOCS_VAZIOS, ...(p.documentos || {}) },
    observacoes: p.observacoes || "",
    data_processo: p.data_processo ? String(p.data_processo).slice(0, 10) : hojeISO(),
  };
}

export default function ImportacaoFormModal({ open, onClose, processo, pedidos = [], fornecedores = [], onConfirm }) {
  const [form, setForm] = useState(() => formDoProcesso(processo));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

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

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setDoc = (k, v) => setForm((f) => ({ ...f, documentos: { ...f.documentos, [k]: v } }));

  const valorKz = toNum(form.valor_cif_moeda) * (toNum(form.cambio) || 1);
  // Valor que vai ao despachante: so as partes escolhidas no seletor.
  const despesasDespachante = form.composicao_despachante === "honorarios" ? 0 : toNum(form.despesas_aduancias);
  const honorariosServico = form.composicao_despachante === "despesas" ? 0 : toNum(form.honorarios_despachante);
  const totalDespachante = despesasDespachante + honorariosServico;
  // Encargos da AGT que entram no custo nacionalizado.
  const totalEncargos =
    toNum(form.direitos_aduaneiros) +
    toNum(form.emolumentos) +
    toNum(form.iva_importacao) +
    toNum(form.impostos_especiais);
  const custoTotal =
    valorKz + totalEncargos + totalDespachante + toNum(form.armazenagem_transporte) + toNum(form.taxas_terminal);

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
      setErro("A taxa de câmbio deve ser maior que zero");
      return;
    }
    setSubmetendo(true);
    const ok = await onConfirm({
      pedido_id: form.pedido_id ? Number(form.pedido_id) : null,
      fornecedor_id: Number(form.fornecedor_id),
      fornecedor_internacional: (fornecedorEscolhido?.nome || form.fornecedor_internacional).trim(),
      transitario: form.transitario,
      estado: form.estado,
      fatura_proforma: form.fatura_proforma,
      incoterm: form.incoterm,
      bl_awb: form.bl_awb,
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
      taxas_terminal: toNum(form.taxas_terminal),
      nota_saida: form.nota_saida,
      data_saida: form.data_saida || null,
      moeda: form.moeda,
      cambio: toNum(form.cambio),
      valor_cif_moeda: toNum(form.valor_cif_moeda),
      despesas_aduancias: despesasDespachante,
      honorarios_despachante: honorariosServico,
      armazenagem_transporte: toNum(form.armazenagem_transporte),
      documentos: form.documentos,
      observacoes: form.observacoes,
      data_processo: form.data_processo || null,
    });
    setSubmetendo(false);
    if (ok) onClose();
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
        {form.estado === "desalfandegado" && (
          <FormField label="Estado do processo">
            <select className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value)}>
              {ESTADOS_IMPORTACAO.map((e) => (
                <option key={e.valor} value={e.valor}>{e.label}</option>
              ))}
            </select>
          </FormField>
        )}

        {form.estado !== "desalfandegado" && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">1. Identificação do processo</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Ordem de compra (OC)" obrigatorio>
              <select className={inputCls} value={form.pedido_id} onChange={(e) => {
                const id = e.target.value;
                const pedido = (pedidos || []).find((p) => String(p.id) === id);
                // A OC ja traz o fornecedor: escolhe-o no cadastro pelo id e, se
                // faltar, pelo nome. Assim o fornecedor fica preenchido sozinho.
                const doCadastro = pedido?.fornecedor_id
                  ? fornecedoresLista.find((f) => String(f.id) === String(pedido.fornecedor_id))
                  : fornecedoresLista.find(
                    (f) => String(f.nome || "").trim().toLowerCase() === String(pedido?.fornecedor_nome || "").trim().toLowerCase()
                  );
                // O valor da mercadoria vem da encomenda: moeda e valor total.
                const moedaPedido = pedido?.moeda || f.moeda || "AOA";
                setForm((f) => ({
                  ...f,
                  pedido_id: id,
                  fatura_proforma: pedido?.numero || "",
                  fornecedor_id: !id ? f.fornecedor_id : doCadastro ? String(doCadastro.id) : "",
                  fornecedor_internacional: !id ? f.fornecedor_internacional : (doCadastro?.nome || pedido?.fornecedor_nome || ""),
                  moeda: !id ? f.moeda : moedaPedido,
                  // Encomendas de importação não têm preço: o valor CIF é escrito aqui.
                  valor_cif_moeda: !id
                    ? f.valor_cif_moeda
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
              {(() => {
                const p = (pedidos || []).find((x) => String(x.id) === String(form.pedido_id || ""));
                return p?.importacao && !form.valor_cif_moeda ? (
                  <p className="mt-1 text-xs text-info-ink">
                    Esta encomenda não tem preço. Indique aqui o valor da mercadoria (CIF).
                  </p>
                ) : null;
              })()}
            </FormField>
            <FormField label="Estado do processo">
              <select className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value)}>
                {ESTADOS_IMPORTACAO.map((e) => (
                  <option key={e.valor} value={e.valor}>{e.label}</option>
                ))}
              </select>
              {(form.estado === "desalfandegado" || form.estado === "concluida") && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Preencha a secção 3 (desalfandegamento) antes de guardar.
                </p>
              )}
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Bill of Lading / AWB">
              <input className={inputCls} value={form.bl_awb}
                onChange={(e) => set("bl_awb", e.target.value)}
                placeholder="Ex.: MSKU94810224" />
            </FormField>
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
        )}

        {form.estado !== "desalfandegado" && (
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
              <NumeroInput className={inputCls} value={form.valor_cif_moeda} onChange={(e) => set("valor_cif_moeda", e.target.value)} placeholder="0" />
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Armazenagem e transporte">
              <NumeroInput className={inputCls} value={form.armazenagem_transporte} onChange={(e) => set("armazenagem_transporte", e.target.value)} placeholder="0" />
            </FormField>
          </div>
          <div className="space-y-3 rounded-lg border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-foreground">Pagamento ao despachante (Kz)</p>
                <p className="text-xs text-muted-foreground">
                  O valor reparte-se em despesas aduaneiras (reembolsos) e honorários pelo serviço.
                </p>
              </div>
              <p className="text-base font-semibold tabular-nums text-foreground">
                {Math.round(totalDespachante).toLocaleString("pt-AO")} Kz
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField label="Repartição do honorário">
                <select className={inputCls} value={form.composicao_despachante}
                  onChange={(e) => set("composicao_despachante", e.target.value)}>
                  <option value="repartido">Repartido (despesas + honorários)</option>
                  <option value="despesas">Só despesas aduaneiras (reembolsos)</option>
                  <option value="honorarios">Só honorários do despachante (serviço)</option>
                </select>
              </FormField>
              {form.composicao_despachante !== "honorarios" && (
                <FormField label="Despesas aduaneiras — reembolsos (Kz)">
                  <NumeroInput className={inputCls} value={form.despesas_aduancias} onChange={(e) => set("despesas_aduancias", e.target.value)} placeholder="0" />
                </FormField>
              )}
              {form.composicao_despachante !== "despesas" && (
                <FormField label="Honorários do serviço (Kz)">
                  <NumeroInput className={inputCls} value={form.honorarios_despachante} onChange={(e) => set("honorarios_despachante", e.target.value)} placeholder="0" />
                </FormField>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Despesas aduaneiras: valores que o despachante pagou e lhe são reembolsados. Honorários: pagamento pelo serviço dele.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Valor CIF em Kwanzas</p>
              <p className="text-base font-semibold tabular-nums text-foreground">{Math.round(valorKz).toLocaleString("pt-AO")} Kz</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Custo total nacionalizado</p>
              <p className="text-base font-semibold tabular-nums text-brand-ink">{Math.round(custoTotal).toLocaleString("pt-AO")} Kz</p>
            </div>
          </div>
        </section>
        )}

        {(form.estado === "desalfandegado" || form.estado === "concluida") && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground">3. Desalfandegamento e libertação</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="DU registado no ASYCUDA em">
              <input type="date" className={inputCls} value={form.du_registado_em}
                onChange={(e) => set("du_registado_em", e.target.value)} />
            </FormField>
            <FormField label="Referência RUPE / liquidação">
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
            <FormField label="Direitos aduaneiros">
              <NumeroInput className={inputCls} value={form.direitos_aduaneiros}
                onChange={(e) => set("direitos_aduaneiros", e.target.value)} placeholder="0" />
            </FormField>
            <FormField label="Emolumentos">
              <NumeroInput className={inputCls} value={form.emolumentos}
                onChange={(e) => set("emolumentos", e.target.value)} placeholder="0" />
            </FormField>
            <FormField label="IVA de importação">
              <NumeroInput className={inputCls} value={form.iva_importacao}
                onChange={(e) => set("iva_importacao", e.target.value)} placeholder="0" />
            </FormField>
            <FormField label="Impostos especiais">
              <NumeroInput className={inputCls} value={form.impostos_especiais}
                onChange={(e) => set("impostos_especiais", e.target.value)} placeholder="0" />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
            <p className="text-sm font-medium text-foreground">
              Total dos encargos da AGT: {Math.round(totalEncargos).toLocaleString("pt-AO")} Kz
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField label="Nota de desalfandegamento">
              <input className={inputCls} value={form.nota_desalfandegamento}
                onChange={(e) => set("nota_desalfandegamento", e.target.value)}
                placeholder="N.º da nota de libertação" />
            </FormField>
            <FormField label="Data da libertação">
              <input type="date" className={inputCls} value={form.data_desalfandegamento}
                onChange={(e) => set("data_desalfandegamento", e.target.value)} />
            </FormField>
            <FormField label="Taxas de terminal / portuárias">
              <NumeroInput className={inputCls} value={form.taxas_terminal}
                onChange={(e) => set("taxas_terminal", e.target.value)} placeholder="0" />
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
            O estado Desalfandegado só grava com o n.º do DU, os encargos pagos e a data da libertação.
            O estado Concluída lança a mercadoria no stock com o custo nacionalizado.
          </p>
        </section>
        )}

        {form.estado !== "desalfandegado" && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">4. Checklist de documentos</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DOCUMENTOS_IMPORTACAO.map((d) => (
              <label key={d.chave} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground">
                <input type="checkbox" checked={!!form.documentos[d.chave]}
                  onChange={(e) => setDoc(d.chave, e.target.checked)} />
                {d.label}
              </label>
            ))}
          </div>
        </section>
        )}

        {form.estado !== "desalfandegado" && (
        <FormField label="Observações">
          <textarea rows={2} className={inputCls} value={form.observacoes}
            onChange={(e) => set("observacoes", e.target.value)} placeholder="Notas do processo..." />
        </FormField>
        )}

        {erro && <p className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error-ink">{erro}</p>}
      </div>
    </Modal>
  );
}
