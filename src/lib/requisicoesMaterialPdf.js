import {
  criarDocFicha,
  cabecalhoProducao,
  secaoProducao,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarProducao,
  dataFicha,
} from "@/lib/fichaProducaoPdf";

const ESTADO_LABEL = {
  pendente: "Pendente",
  aprovada: "Aprovada",
  rejeitada: "Rejeitada",
  cancelada: "Cancelada",
  consumida: "Concluída",
};

const SEM_CLIENTE = "Consumo interno / produção";

function tipoLabel(r) {
  return r?.ordem_producao_id || r?.ordem_producao_numero
    ? "Com ordem de produção"
    : "Sem ordem de produção";
}

function texto(v) {
  const t = String(v ?? "").trim();
  return t || "—";
}

function nomeCliente(r) {
  const guardado = String(r?.cliente_nome || "").trim();
  return guardado && guardado !== SEM_CLIENTE ? guardado : SEM_CLIENTE;
}

function dataHora(v) {
  if (!v) return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.toLocaleDateString("pt-AO")} às ${d.toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit" })}`;
}

function quantidade(valor, unidade) {
  return `${Number(valor || 0).toLocaleString("pt-PT")} ${unidade || "un"}`;
}

// 03. Requisição Interna de Material e Baixa de Stock.
export async function gerarRequisicaoMaterialPdf(requisicao, org = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const r = requisicao || {};
  const numero = r.numero || (r.id ? `REQ-${r.id}` : "REQ");
  const estado = ESTADO_LABEL[r.estado] || texto(r.estado).toUpperCase();
  const itens = Array.isArray(r.itens) ? r.itens : [];

  let y = cabecalhoProducao(doc, org, {
    submenu: "03/06",
    codigo: `UN01-PRD-F03/${ano}`,
    titulo: "03. Requisição Interna de Material e Baixa de Stock",
    subtitulo: `Movimentação vinculada entre Produção (UN-01) e Armazém / Património  |  ${r.ordem_producao_numero || numero}`,
  });

  y = secaoProducao(doc, 1, "Dados da Requisição de Armazém", y);
  y = campos2Ficha(
    doc,
    [
      [["N.º Requisição Stock", numero], ["Ordem de Produção", r.ordem_producao_numero || "—"]],
      [["Requisitante", texto(r.solicitado_por)], ["Data da Requisição", dataFicha(r.data_requisicao)]],
      [["Cliente / Destino", nomeCliente(r)], ["Estado", estado]],
    ],
    y
  );
  y = campoLinhaFicha(doc, "Centro de Custo", "UN-01 — Produção Gráfica", y);
  y += 1;

  y = secaoProducao(doc, 2, "Relação de Insumos e Consumíveis Requisitados", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Código", "Descrição do Material / Especificação", "Unid.", "Qtd. Req.", "Qtd. Atendida"],
    body: itens.length
      ? itens.map((i) => [
          i.codigo || `MAT-${i.material_id || "—"}`,
          i.nome || i.descricao || "—",
          i.unidade || "un",
          Number(i.quantidade || 0).toLocaleString("pt-PT"),
          Number(i.quantidade_atendida) > 0 ? Number(i.quantidade_atendida).toLocaleString("pt-PT") : "—",
        ])
      : [["—", "Sem materiais registados.", "—", "—", "—"]],
    columnStyles: {
      0: { cellWidth: 26, fontStyle: "bold" },
      1: { fontStyle: "bold" },
      2: { cellWidth: 16, halign: "center" },
      3: { cellWidth: 22, halign: "right" },
      4: { cellWidth: 24, halign: "right" },
    },
  });
  const totalPedido = itens.reduce((s, i) => s + Number(i.quantidade || 0), 0);
  y = campos2Ficha(
    doc,
    [
      [["Total de Itens", String(itens.length)], ["Total de Quantidades Pedidas", quantidade(totalPedido, "un")]],
    ],
    y
  );

  y = secaoProducao(doc, 3, "Controlo de Devolução, Observações e Assinaturas", y);
  y = caixaTextoFicha(
    doc,
    "Qualquer sobra íntegra de materiais não utilizada na tiragem deve ser devolvida ao armazém no encerramento da OP mediante guia de devolução no KAMGEST 1.0.",
    y
  );
  const extras = [
    r.preparado_por ? `Preparado por: ${r.preparado_por}` : null,
    r.entregue_por ? `Entregue por: ${r.entregue_por}` : null,
    r.recebido_por ? `Recebido por: ${r.recebido_por}` : null,
    r.entregue_em ? `Saída do stock: ${dataHora(r.entregue_em)}` : null,
    r.motivo_rejeicao ? `Motivo da rejeição: ${r.motivo_rejeicao}` : null,
    r.observacoes ? `Observações: ${r.observacoes}` : null,
  ].filter(Boolean);
  if (extras.length) {
    y = caixaTextoFicha(doc, extras.join("\n"), y);
  }

  y = assinaturasFicha(doc, y + 2, [
    { nome: texto(r.solicitado_por), papel: "Requisitante (UN-01)" },
    { nome: texto(r.preparado_por || r.entregue_por), papel: "Conferência Armazém / Stock" },
    { nome: "Gabriel Mbangui (Gerente Geral)", papel: "Autorização de Saída" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`Requisicao_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}

// Listagem de requisições (respeita a pesquisa aplicada no ecrã).
export async function gerarRelatorioRequisicoesPdf(requisicoes = [], org = {}, filtros = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const lista = Array.isArray(requisicoes) ? requisicoes : [];
  const contar = (estado) => lista.filter((r) => r.estado === estado).length;

  let y = cabecalhoProducao(doc, org, {
    submenu: "03/06",
    codigo: `UN01-PRD-F03/${ano}`,
    titulo: "03. Requisição Interna de Material — Listagem",
    subtitulo: `Movimentação vinculada entre Produção (UN-01) e Armazém / Património${filtros?.termo ? `  |  Pesquisa: ${filtros.termo}` : ""}`,
  });

  y = secaoProducao(doc, 1, "Resumo das Requisições", y);
  y = campos2Ficha(
    doc,
    [
      [["Total de Requisições", String(lista.length)], ["Pendentes", String(contar("pendente"))]],
      [["Aprovadas", String(contar("aprovada"))], ["Rejeitadas", String(contar("rejeitada"))]],
    ],
    y
  );

  y = secaoProducao(doc, 2, "Relação de Requisições", y);
  const body = lista.length
    ? [
        ...lista.map((r) => [
          r.numero || (r.id ? `#${r.id}` : "—"),
          tipoLabel(r),
          r.ordem_producao_numero || "—",
          nomeCliente(r),
          texto(r.solicitado_por),
          String((r.itens || []).length || r.total_itens || 0),
          dataFicha(r.data_requisicao),
          ESTADO_LABEL[r.estado] || texto(r.estado),
        ]),
        [
          "TOTAL",
          "",
          "",
          "",
          "",
          String(lista.reduce((s, r) => s + ((r.itens || []).length || Number(r.total_itens) || 0), 0)),
          "",
          String(lista.length),
        ],
      ]
    : [["—", "Sem requisições para os filtros aplicados.", "—", "—", "—", "—", "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Requisição", "Tipo", "OP", "Cliente", "Solicitada por", "Itens", "Data", "Estado"],
    body,
    fontSize: 6.6,
    columnStyles: {
      0: { cellWidth: 24, fontStyle: "bold" },
      1: { cellWidth: 24 },
      2: { cellWidth: 20, halign: "center" },
      5: { cellWidth: 12, halign: "center" },
      6: { cellWidth: 20, halign: "center" },
      7: { cellWidth: 20, halign: "center" },
    },
    didParseCell: (data) => {
      if (data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = assinaturasFicha(doc, y + 2, [
    { nome: "Armazém / Stock", papel: "Conferência" },
    { nome: "Lucas Chiwale Rodrigues", papel: "Coordenação UN-01" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`Relatorio_Requisicoes_${new Date().toISOString().slice(0, 10)}.pdf`);
}
