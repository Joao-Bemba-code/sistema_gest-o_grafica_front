import {
  criarDocFicha,
  cabecalhoProducao,
  secaoProducao,
  campos2Ficha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarProducao,
  dataFicha,
  FC,
  MARGEM_FC,
} from "@/lib/fichaProducaoPdf";

const ROTULO_ESTADO = {
  preparar: "POR PREPARAR",
  transito: "EM TRÂNSITO",
  entregue: "ENTREGUE",
};

function estadoEntrega(op) {
  if (op.estado === "entregue" || op.entrega_ok) return "entregue";
  if (op.estado === "finalizado") return "transito";
  return "preparar";
}

function formatNumero(v) {
  return Number(v || 0).toLocaleString("pt-PT");
}

// 06. Guia de Entrega, Protocolo de Expedição e Receção.
export default async function gerarGuiaEntregaPdf(op, org = {}, fatura = null) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const numero = op?.numero || (op?.id ? `KOP-${op.id}` : "KOP");
  const estado = ROTULO_ESTADO[estadoEntrega(op || {})] || "—";
  const dataEntrega = dataFicha(op?.data_entrega || op?.dataEntrega);
  const cli = op?.cliente || {};
  const orc = op?.orcamento && typeof op.orcamento === "object" ? op.orcamento : op?.orcamentoDados || {};

  let y = cabecalhoProducao(doc, org, {
    submenu: "06/06",
    codigo: `UN01-PRD-F06/${ano}`,
    titulo: "06. Guia de Entrega, Protocolo de Expedição e Receção",
    subtitulo: `Encerramento operacional da OP e gatilho para emissão de Faturação (Módulo Comercial)  |  ${numero}`,
  });

  // 1. Dados de expedição e destinatário
  y = secaoProducao(doc, 1, "Dados de Expedição e Destinatário", y);
  y = campos2Ficha(
    doc,
    [
      [["N.º Guia de Entrega", fatura?.guia || `GE-${numero}`], ["Ordem de Produção", numero]],
      [["Entidade Destinatária", cli.nome || cli.empresa || "—"], ["NIF do Cliente", cli.nif || "—"]],
      [["Local de Descarga", cli.endereco || "—"], ["Data de Entrega", dataEntrega]],
      [["Estado da Entrega", estado], ["Orçamento / Encomenda", orc?.numero || "—"]],
      [["Gestor Comercial", op?.responsavel || "—"], ["Factura Emitida", fatura?.numero || "—"]],
    ],
    y
  );
  y += 1;

  // 2. Discriminação dos bens entregues
  y = secaoProducao(doc, 2, "Discriminação dos Bens Entregues", y);
  const itens = Array.isArray(orc?.orcamento_items) ? orc.orcamento_items : [];
  const produtos = itens.length
    ? itens
    : op?.produto
      ? [{ descricao: op.produto, quantidade: op.quantidade }]
      : [];
  const body = produtos.length
    ? produtos.map((it, i) => [
        String(i + 1).padStart(2, "0"),
        it.descricao || "—",
        it.unidade || "Unid.",
        it.volumes || "—",
        formatNumero(it.quantidade),
      ])
    : [["—", "Sem itens registados na encomenda.", "—", "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Item", "Descrição do Artigo Entregue", "Unid.", "Volumes", "Qtd."],
    body,
    columnStyles: {
      0: { cellWidth: 13, halign: "center", fontStyle: "bold" },
      1: { fontStyle: "bold" },
      2: { cellWidth: 18, halign: "center" },
      3: { cellWidth: 22, halign: "center" },
      4: { cellWidth: 18, halign: "right", fontStyle: "bold" },
    },
  });

  // 3. Comprovativo de receção e conformidade do cliente
  y = secaoProducao(doc, 3, "Comprovativo de Receção e Conformidade do Cliente", y);
  y = caixaTextoFicha(
    doc,
    "Declaramos que recebemos os volumes e quantidades acima discriminados em perfeito estado de conservação e conformidade técnica.",
    y
  );

  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 48) {
    doc.addPage();
    y = 34;
  }
  const largura = pw - MARGEM_FC * 2;
  const altura = 30;
  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.15);
  doc.rect(MARGEM_FC, y, largura, altura);
  const metade = MARGEM_FC + largura / 2 + 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.4);
  doc.setTextColor(...FC.cinza);
  doc.text("DADOS DO RECETOR", MARGEM_FC + 3, y + 5);
  doc.text("CARIMBO OFICIAL E ASSINATURA DA ENTIDADE RECEBEDORA", metade, y + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...FC.texto);
  [
    "Nome Legível: ___________________________________",
    "Cargo / BI n.º: __________________________________",
    "Data: ____ / ____ / ________    Hora: ____ : ____",
  ].forEach((l, i) => doc.text(l, MARGEM_FC + 3, y + 12 + i * 5.6));
  y += altura + 6;

  y = assinaturasFicha(doc, y + 2, [
    { nome: "Lucas Chiwale Rodrigues", papel: "Expedição / Oficina (UN-01)" },
    { nome: op?.responsavel || "Área Comercial", papel: "Entrega / Comercial" },
    { nome: "Esperança Tito Gonga", papel: "Arquivo Administrativo (KSCP)" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`Guia_Entrega_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}
