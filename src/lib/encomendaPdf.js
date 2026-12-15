import {
  criarDocFicha,
  cabecalhoFicha,
  secaoFicha,
  campos2Ficha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarFicha,
  dataFicha,
  kzFicha,
} from "@/lib/fichaComercialPdf";

const ESTADO_ENCOMENDA = {
  nova: "Por produzir",
  producao: "Em produção",
  pronta: "Pronta para entrega",
  entregue: "Entregue",
  facturada: "Facturada",
};

function estadoOp(op) {
  if (!op) return "Sem OP";
  const mapa = {
    aguardando: "Em preparação",
    em_producao: "Em produção",
    finalizado: "Concluída",
    entregue: "Entregue",
  };
  return mapa[op.estado] || op.estado || "—";
}

// A encomenda é a linha do separador Encomendas: { orcamento, _op, _fatura, _estado, _entrega, _cliente }.
export default async function gerarEncomendaPdf(encomenda, empresa = {}) {
  const row = encomenda || {};
  const o = row.orcamento || row.orcamentoDados || {};
  const op = row._op || o.ordem_producao || null;
  const fatura = row._fatura || null;
  const cli = o.cliente || row._cliente || {};
  const itens = Array.isArray(o.itens) ? o.itens : [];
  const doc = criarDocFicha();

  const numero = o.numero || (o.id ? `ENC-${o.id}` : "—");
  const estado = ESTADO_ENCOMENDA[row._estado] || estadoOp(op);

  let y = cabecalhoFicha(doc, empresa, {
    submenu: "04: Encomenda",
    modelo: "UN03-COM-F04",
    titulo: "Ficha de Encomenda e Cabimentação",
    meta: [
      `N.º Encomenda: ${numero}`,
      `Origem: ${o.numero || "—"}`,
      op?.numero ? `Ordem Produção: ${op.numero}` : null,
      `Data: ${dataFicha(o.data || o.createdAt)}`,
    ],
    estado,
  });

  // 1. Dados da adjudicação e documento oficial do cliente
  y = secaoFicha(doc, 1, "Dados da Adjudicação e Documento Oficial do Cliente", y);
  y = campos2Ficha(
    doc,
    [
      [
        ["Cliente Adjudicante", cli.nome || cli.empresa || "—"],
        ["NIF", cli.nif || "—"],
      ],
      [
        ["N.º Encomenda / Origem", numero],
        ["Orçamento Vinculado", o.numero || "—"],
      ],
      [
        ["Data de Adjudicação / Registo", dataFicha(o.data || o.createdAt)],
        ["Data Limite de Entrega", dataFicha(row._entrega || o.data_entrega)],
      ],
      [
        ["Ordem de Produção", op?.numero || "Sem OP"],
        ["Estado da Produção", estadoOp(op)],
      ],
      [
        ["Factura Emitida", fatura?.numero || "Sem fatura"],
        ["Condições de Pagamento", o.condicoesPagamento || "—"],
      ],
    ],
    y
  );
  y += 1;

  // 2. Artigos adjudicados e gatilho de produção interna
  y = secaoFicha(doc, 2, "Artigos Adjudicados e Gatilho de Produção Interna", y);
  const bodyItens = itens.length
    ? itens.map((it) => [
        it.codigo || it.artigo || "—",
        it.descricao || it.nome || "—",
        String(it.quantidade ?? "—"),
        kzFicha(it.total),
        it.ordem_producao || op?.numero || "—",
      ])
    : [["—", o.especificacao?.produto || o.produto || "Sem itens registados.", "—", kzFicha(o.total), op?.numero || "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Código", "Descrição do Item Adjudicado", "Qtd.", "Valor Total (Kz)", "Ordem Produção"],
    body: bodyItens,
    columnStyles: {
      0: { cellWidth: 22, halign: "center" },
      1: { fontStyle: "bold" },
      2: { cellWidth: 14, halign: "center" },
      3: { cellWidth: 32, halign: "right", fontStyle: "bold" },
      4: { cellWidth: 30, halign: "center" },
    },
  });
  y = campos2Ficha(
    doc,
    [
      [
        ["Orçamento Vinculado", o.numero || "—"],
        ["Valor Global Adjudicado", kzFicha(row._valor ?? o.total)],
      ],
    ],
    y
  );

  // 3. Plano de entregas e documentos digitalizados
  y = secaoFicha(doc, 3, "Plano de Entregas e Documentos Digitalizados no KAMGEST 1.0", y);
  const marcos = [];
  if (op) {
    marcos.push([
      "Marco 01",
      `Ordem de Produção ${op.numero || ""} — ${estadoOp(op)}`,
      dataFicha(op.data_entrega || op.dataEntrada || op.data_entrada),
      op.entrega_ok || op.estado === "entregue" ? "Concluída" : "Em curso",
    ]);
  }
  marcos.push([
    `Marco 0${marcos.length + 1}`,
    "Entrega do lote integral ao cliente",
    dataFicha(row._entrega || o.data_entrega),
    o.entrega_ok || row._estado === "entregue" || row._estado === "facturada" ? "Concluída" : "Prevista",
  ]);
  if (fatura) {
    marcos.push([
      `Marco 0${marcos.length + 1}`,
      `Emissão da fatura ${fatura.numero || ""}`,
      dataFicha(fatura.data_emissao),
      fatura.estado ? String(fatura.estado).replace(/_/g, " ") : "—",
    ]);
  }
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Etapa", "Descrição da Entrega / Marco", "Data Prevista", "Estado"],
    body: marcos,
    columnStyles: {
      0: { cellWidth: 22, halign: "center", fontStyle: "bold" },
      1: {},
      2: { cellWidth: 26, halign: "center" },
      3: { cellWidth: 28, halign: "center" },
    },
  });

  if (o.observacoes) {
    y = caixaTextoFicha(doc, o.observacoes, y);
  }

  y = assinaturasFicha(doc, y + 4, [
    { nome: o.responsavel || "Área Comercial", papel: "Registo da Encomenda • Comercial" },
    { nome: op?.responsavel || "Produção", papel: "Receção da OP • UN-01" },
    { nome: "Gerência Geral", papel: "Aprovação" },
  ]);

  finalizarFicha(doc, empresa, { submenu: "Encomenda" });
  doc.save(`Ficha_Encomenda_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}
