import { classificarTipoProposta } from "@/services/propostas";
import {
  criarDocFicha,
  cabecalhoFicha,
  secaoFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  listaPontosFicha,
  assinaturasFicha,
  finalizarFicha,
  dataFicha,
  kzFicha,
} from "@/lib/fichaComercialPdf";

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
  const doc = criarDocFicha();
  const cli = proposta.cliente || {};
  const grupoTipo = classificarTipoProposta(proposta.tipo);
  const mostrarTecnico = grupoTipo !== "financeira";
  const mostrarFinanceiro = grupoTipo !== "tecnica";
  const produtos = Array.isArray(proposta.produtos) && proposta.produtos.length
    ? proposta.produtos.filter((pr) => pr && String(pr.nome || "").trim())
    : proposta.produto
      ? [{ nome: proposta.produto, quantidade: proposta.quantidade || "" }]
      : [];

  let y = cabecalhoFicha(doc, empresa, {
    submenu: "02: Proposta",
    modelo: "UN03-COM-F02",
    titulo: "Ficha de Proposta Técnica e Comercial",
    meta: [
      `N.º Proposta: ${proposta.numero || "—"}`,
      `Data: ${dataFicha(proposta.criada_em || proposta.data_envio || proposta.createdAt)}`,
      `Validade: ${proposta.validade ? `${proposta.validade} Dias` : "—"}`,
      `Unidade Executora: ${proposta.unidade || "—"}`,
    ],
    estado: estadoProposta(proposta.estado),
  });

  // 1. Dados da entidade destinatária e objecto
  y = secaoFicha(doc, 1, "Dados da Entidade Destinatária e Objecto", y);
  y = campos2Ficha(
    doc,
    [
      [
        ["Cliente / Entidade Destinatária", [cli.nome || cli.empresa, cli.codigo ? `(Cód. ${cli.codigo})` : null].filter(Boolean).join(" ") || "—"],
        ["NIF / Interlocutor", [cli.nif, cli.pessoa_contacto || cli.nome_comercial].filter(Boolean).join(" • ") || "—"],
      ],
    ],
    y
  );
  y = campoLinhaFicha(doc, "Objecto da Proposta Técnica", proposta.objecto || "—", y);
  y += 1;

  // 2. Especificações técnicas, entregáveis e níveis de serviço
  if (mostrarTecnico) {
    y = secaoFicha(doc, 2, "Especificações Técnicas, Entregáveis e Níveis de Serviço", y);
    const linhas = [];
    if (produtos.length) {
      linhas.push({
        componente: "Produto / Serviço",
        especificacao: produtos
          .map((pr) => (pr.quantidade ? `${pr.nome} — ${pr.quantidade}` : pr.nome))
          .join("; "),
        qtd: produtos.length > 1 ? `${produtos.length} itens` : (produtos[0].quantidade || "—"),
      });
    }
    if (proposta.familia) linhas.push({ componente: "Família", especificacao: proposta.familia, qtd: "—" });
    if (proposta.formato) linhas.push({ componente: "Formato", especificacao: proposta.formato, qtd: "—" });
    if (proposta.suporte) linhas.push({ componente: "Suporte", especificacao: proposta.suporte, qtd: "—" });
    if (proposta.cores) linhas.push({ componente: "Cores", especificacao: proposta.cores, qtd: "—" });
    if (proposta.acabamento) linhas.push({ componente: "Acabamento", especificacao: proposta.acabamento, qtd: "—" });
    if (proposta.descricao) linhas.push({ componente: "Descrição", especificacao: proposta.descricao, qtd: "—" });
    if (proposta.prazo_execucao) linhas.push({ componente: "Prazo de execução", especificacao: proposta.prazo_execucao, qtd: "—" });
    if (proposta.prazo_entrega) linhas.push({ componente: "Prazo de entrega", especificacao: proposta.prazo_entrega, qtd: "—" });
    if (proposta.local_entrega) linhas.push({ componente: "Local de entrega", especificacao: proposta.local_entrega, qtd: "—" });
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Componente", "Especificação Técnica", "Quantidade"],
      body: linhas.map((l) => [l.componente, l.especificacao, l.qtd]),
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 38 },
        1: { halign: "left" },
        2: { cellWidth: 24, halign: "center" },
      },
    });
  } else {
    y = secaoFicha(doc, 2, "Descrição da Proposta", y);
    if (proposta.descricao || proposta.objecto) {
      y = caixaTextoFicha(doc, proposta.descricao || proposta.objecto, y);
    } else {
      y = caixaTextoFicha(doc, "Sem descrição detalhada.", y);
    }
  }

  // 3. Resumo financeiro e condições
  y = secaoFicha(doc, 3, "Resumo Financeiro e Condições Comerciais", y);
  const resumo = [
    [["Valor Global da Proposta", mostrarFinanceiro ? kzFicha(proposta.valor) : "—"], ["Validade da Proposta", proposta.validade ? `${proposta.validade} Dias${proposta.validade_data ? ` (até ${dataFicha(proposta.validade_data)})` : ""}` : "—"]],
    [["Tipo de Proposta", proposta.tipo || "—"], ["Versão", proposta.versao || "—"]],
    [["Responsável Comercial", proposta.responsavel_comercial || proposta.responsavel], ["Origem", proposta.origem]],
  ];
  y = campos2Ficha(doc, resumo, y);
  const condicoes = [
    proposta.condicoes_pagamento ? `Pagamento: ${proposta.condicoes_pagamento}` : null,
    proposta.condicoes_entrega ? `Entrega: ${proposta.condicoes_entrega}` : null,
    proposta.local_entrega ? `Local de entrega: ${proposta.local_entrega}` : null,
    proposta.observacoes ? `Observações: ${proposta.observacoes}` : null,
  ].filter(Boolean);
  if (condicoes.length) {
    y = listaPontosFicha(doc, condicoes, y + 1);
  }

  y = assinaturasFicha(doc, y + 4, [
    { nome: proposta.responsavel_comercial || proposta.responsavel || "Área Comercial", papel: "Elaboração • Área Comercial" },
    { nome: "Aceitação do Cliente", papel: "Assinatura e carimbo" },
  ]);

  finalizarFicha(doc, empresa, { submenu: "Proposta" });
  doc.save(`Proposta_${proposta.numero || proposta.id || "documento"}.pdf`);
}
