import { classificarTipoProposta } from "@/services/propostas";
import {
  criarDocModelo,
  prepararEmpresa,
  cabecalhoModelo,
  bandaSecao,
  campoRotulo,
  celulaPreta,
  grelhaCampos,
  tabelaPreta,
  caixaEtiqueta,
  blocoAssinaturas,
  finalizarModelo,
  dataPT,
  kz,
} from "@/lib/fichaModeloComercialPdf";

// Modelo oficial UN03-COM-F02/2026 — Ficha de Proposta Técnica e Comercial
// (Módulo Comercial). Reproduz a página 2 do modelo
// "Fichas_6_Submenus_Modulo_Comercial".

const ROTULO_UNIDADE = {
  "UN-01": "UN-01 · Artes Gráficas",
  "UN-02": "UN-02 · Formação Profissional",
  "UN-03": "UN-03 · Solução Digital",
  "UN-04": "UN-04",
};

function estadoProposta(estado) {
  return String(estado || "Rascunho").replace(/_/g, " ").toUpperCase();
}

export default async function gerarPropostaPdf(proposta, empresa = {}) {
  const doc = criarDocModelo();
  const org = await prepararEmpresa(empresa);
  const cli = proposta.cliente || {};
  const modelo = "UN03-COM-F02/2026";
  const registo = proposta.numero || (proposta.id ? `PROP-${proposta.id}` : "—");
  const estado = estadoProposta(proposta.estado);
  const unidade = ROTULO_UNIDADE[proposta.unidade] || proposta.unidade || "—";
  const grupoTipo = classificarTipoProposta(proposta.tipo);
  const mostrarTecnico = grupoTipo !== "financeira";
  const mostrarFinanceiro = grupoTipo !== "tecnica";
  const produtos = Array.isArray(proposta.produtos) && proposta.produtos.length
    ? proposta.produtos.filter((pr) => pr && String(pr.nome || "").trim())
    : proposta.produto
      ? [{ nome: proposta.produto, quantidade: proposta.quantidade || "" }]
      : [];

  let y = cabecalhoModelo(doc, org, {
    submenu: "02/06: Proposta",
    modelo,
    registo,
    estado,
    titulo: "Ficha de Proposta Técnica e Comercial",
    descricao:
      "Escopo técnico comprometido, especificações de produção, entregáveis, prazos (SLA) e condições de adjudicação.",
  });

  // 1. Dados gerais da proposta
  y = bandaSecao(doc, 1, "Dados Gerais da Proposta", y);
  const dataEmissao = dataPT(
    proposta.data_emissao || proposta.criada_em || proposta.data_envio || proposta.createdAt
  );
  const dataValidade = [dataEmissao, proposta.validade ? `Validade: ${proposta.validade} dias` : null]
    .filter((v) => v && v !== "—")
    .join(" (");
  const textoEmissao = dataValidade ? (proposta.validade ? `${dataValidade})` : dataValidade) : "—";
  const nifCodigo = [cli.nif || "—", cli.codigo || "—"].join(" / ");
  y = grelhaCampos(
    doc,
    y,
    [
      [
        campoRotulo("N.º Proposta:"),
        registo,
        campoRotulo("Data de Emissão:"),
        textoEmissao,
      ],
      [
        campoRotulo("Entidade Cliente:"),
        cli.nome || cli.empresa || "—",
        campoRotulo("NIF / Código Cliente:"),
        nifCodigo,
      ],
      [
        campoRotulo("Unidade Executora:"),
        unidade,
        campoRotulo("Estado no Sistema:"),
        celulaPreta(estado),
      ],
    ],
    { 0: { cellWidth: 36 }, 1: { cellWidth: 46 }, 2: { cellWidth: 37 }, 3: { cellWidth: "auto" } }
  );

  // 2. Objeto e especificações técnicas comprometidas
  y = bandaSecao(doc, 2, "Objeto e Especificações Técnicas Comprometidas", y);
  y = caixaEtiqueta(doc, y, "Objeto:", proposta.objecto || "—");
  if (mostrarTecnico) {
    const garantia = proposta.garantia || proposta.controlo_qualidade || "—";
    const linhas = [];
    if (produtos.length) {
      linhas.push([
        "Produto / Serviço",
        produtos.map((pr) => (pr.quantidade ? `${pr.nome} — ${pr.quantidade}` : pr.nome)).join("; "),
        garantia,
      ]);
    }
    if (proposta.familia) linhas.push(["Família", proposta.familia, garantia]);
    if (proposta.formato) linhas.push(["Formato", proposta.formato, garantia]);
    if (proposta.suporte) linhas.push(["Suporte", proposta.suporte, garantia]);
    if (proposta.cores) linhas.push(["Cores", proposta.cores, garantia]);
    if (proposta.acabamento) linhas.push(["Acabamento", proposta.acabamento, garantia]);
    if (proposta.descricao) linhas.push(["Descrição", proposta.descricao, garantia]);
    if (proposta.prazo_execucao) linhas.push(["Prazo de Execução", proposta.prazo_execucao, garantia]);
    if (proposta.prazo_entrega) linhas.push(["Prazo de Entrega", proposta.prazo_entrega, garantia]);
    if (proposta.local_entrega) linhas.push(["Local de Entrega", proposta.local_entrega, garantia]);
    y = tabelaPreta(
      doc,
      y,
      ["Componente", `Especificação Técnica Oficial (${proposta.unidade || "UN-01"})`, "Garantia / Controlo"],
      linhas,
      { 0: { cellWidth: 36, fontStyle: "bold" }, 1: { cellWidth: "auto" }, 2: { cellWidth: 50 } }
    );
  } else {
    y = caixaEtiqueta(doc, y, "Descrição:", proposta.descricao || proposta.objecto || "Sem descrição detalhada.");
  }
  y += 1;

  // 3. Plano de entregas (SLA) e condições de adjudicação
  y = bandaSecao(doc, 3, "Plano de Entregas (SLA) e Condições de Adjudicação", y);
  const responsavel = proposta.responsavel_comercial || proposta.responsavel || "—";
  const fases = [];
  if (proposta.prazo_execucao) {
    fases.push(["Fase 01", "Execução do objecto da proposta", proposta.prazo_execucao, responsavel]);
  }
  if (proposta.prazo_entrega) {
    fases.push([
      proposta.prazo_execucao ? "Fase 02" : "Fase 01",
      `Entrega${proposta.local_entrega ? ` — ${proposta.local_entrega}` : ""}`,
      proposta.prazo_entrega,
      responsavel,
    ]);
  }
  if (mostrarFinanceiro) {
    fases.push([
      `Fase ${String(fases.length + 1).padStart(2, "0")}`,
      "Valor global da proposta",
      proposta.validade ? `Validade: ${proposta.validade} dias` : "—",
      mostrarFinanceiro ? kz(proposta.valor) : "—",
    ]);
  }
  if (!fases.length) {
    fases.push(["Fase 01", "Proposta sem prazos definidos", "—", responsavel]);
  }
  y = tabelaPreta(
    doc,
    y,
    ["Fase", "Entregável", "Prazo (SLA)", "Responsável"],
    fases,
    { 0: { cellWidth: 20 }, 1: { cellWidth: "auto" }, 2: { cellWidth: 38 }, 3: { cellWidth: 42 } }
  );
  const condicoes = [
    proposta.condicoes_pagamento ? `Pagamento: ${proposta.condicoes_pagamento}` : null,
    proposta.condicoes_entrega ? `Entrega: ${proposta.condicoes_entrega}` : null,
    proposta.observacoes ? `Observações: ${proposta.observacoes}` : null,
  ].filter(Boolean);
  y = caixaEtiqueta(doc, y, "Condições Comerciais:", condicoes.join(". ") || "—");

  const nomeTecnico = proposta.responsavel_tecnico || proposta.tecnico || "Equipa Técnica";
  y = blocoAssinaturas(doc, y, [
    { nome: responsavel, papel: "Elaborado por (Comercial)" },
    { nome: nomeTecnico, papel: `Validação Técnica (${proposta.unidade || "UN-01"})` },
    { nome: "Gabriel Mbangui", papel: "Aprovação Gerência Geral" },
  ]);
  void y;

  finalizarModelo(doc, org, { submenu: "02/06: Proposta", modelo, registo, estado });
  doc.save(`Proposta_${proposta.numero || proposta.id || "documento"}.pdf`);
}
