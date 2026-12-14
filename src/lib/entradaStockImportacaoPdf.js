import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import {
  COR_MARCA_PRINCIPAL,
  COR_MARCA_TEXTO,
  MARGEM_MARCA,
  LARGURA_UTIL_MARCA,
  TEMA_TABELA_MARCA,
  desenharCabecalhoMarca,
  desenharMarcaDeAgua,
  desenharKpisMarca,
  tituloSecaoMarca,
  colunasProporcionaisMarca,
  assinaturaMarca,
  finalizarComRodapeMarca,
  formatNumero,
  formatKz,
  formatarData,
} from "@/lib/pdfEstilo";

applyPlugin(jsPDF);

function texto(v) {
  const t = String(v ?? "").trim();
  return t || "—";
}

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

// Linhas do documento: usa o fecho do stock; processos antigos sem fecho
// mostram a conferência de quantidades.
function linhasDoProcesso(p) {
  const resumo = Array.isArray(p?.resumo_fecho) ? p.resumo_fecho : [];
  if (resumo.length) {
    return resumo.map((r) => ({
      nome: r.material_nome || `Material #${r.material_id || "—"}`,
      entrada: Number(r.quantidade_entrada) || 0,
      custoUnit: Number(r.custo_unit_desembarcado) || 0,
      novoSaldo: Number(r.quantidade_nova) || 0,
      novoCmp: Number(r.custo_medio_novo) || 0,
    }));
  }
  const conf = Array.isArray(p?.conferencia_itens) ? p.conferencia_itens : [];
  const total = conf.reduce((s, c) => s + (Number(c.quantidade_recebida) || 0), 0);
  const custoUnit = total > 0 ? (Number(p?.custo_total) || 0) / total : 0;
  return conf.map((c) => ({
    nome: c.material_nome || `Item #${c.pedido_item_id || "—"}`,
    entrada: Number(c.quantidade_recebida) || 0,
    custoUnit,
    novoSaldo: null,
    novoCmp: null,
  }));
}

/**
 * Documento de entrada no stock de uma importação concluída. Mostra o número
 * do documento (ENT-...), a origem, os materiais com o custo desembarcado e o
 * custo nacionalizado. É o comprovativo que acompanha a mercadoria.
 */
export async function gerarEntradaStockImportacaoPdf(processo, org = {}) {
  const p = processo || {};
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const ph = doc.internal.pageSize.getHeight();
  const x = MARGEM_MARCA;

  const documento = p.documento_entrada || `ENT-${p.numero || ""}`;
  const linhas = linhasDoProcesso(p);

  const { logo } = await desenharCabecalhoMarca(doc, {
    titulo: "Entrada de Stock por Importação",
    empresa: org,
    direitos: [documento, p.numero || "", `Emissão: ${formatarData(new Date())}`],
  });
  desenharMarcaDeAgua(doc, logo);

  let y = desenharKpisMarca(doc, 50, [
    { label: "Documento", value: documento },
    { label: "Processo", value: texto(p.numero) },
    { label: "Encomenda (OC)", value: texto(p.pedido_numero) },
    { label: "Data da entrada", value: dataStr(p.data_rececao_fisica || p.fechado_em) },
  ]);
  y += 3;

  y = tituloSecaoMarca(doc, "Origem e receção", x, y) + 2;
  doc.autoTable({
    startY: y,
    body: [
      ["Fornecedor", texto(p.fornecedor_internacional)],
      ["Transitário / despachante", texto(p.transitario)],
      ["BL / AWB", texto(p.bl_awb)],
      ["DU", texto(p.du_numero)],
      ["Armazém de entrada", texto(p.armazem_entrada)],
      ["Recebido por", texto(p.recebido_por)],
      ["Conferência", p.estado_conferencia === "com_divergencia" ? "Com divergência" : "Conforme"],
      ...(p.estado_conferencia === "com_divergencia" && p.motivo_divergencia
        ? [["Motivo da divergência", texto(p.motivo_divergencia)]]
        : []),
    ],
    ...TEMA_TABELA_MARCA,
    tableWidth: LARGURA_UTIL_MARCA,
    columnStyles: colunasProporcionaisMarca([1, 3], { 0: { fontStyle: "bold" } }),
  });
  y = doc.lastAutoTable.finalY + 8;

  y = tituloSecaoMarca(doc, "Materiais entrados no stock", x, y) + 2;
  const totalEntrada = linhas.reduce((s, l) => s + l.entrada, 0);
  const totalValor = linhas.reduce((s, l) => s + l.entrada * l.custoUnit, 0);
  doc.autoTable({
    startY: y,
    head: [["Material", "Quantidade", "Custo unitário", "Saldo após entrada", "Novo CMP"]],
    body: linhas.length
      ? linhas.map((l) => [
          l.nome,
          formatNumero(l.entrada),
          formatKz(l.custoUnit),
          l.novoSaldo === null ? "—" : formatNumero(l.novoSaldo),
          l.novoCmp === null ? "—" : formatKz(l.novoCmp),
        ])
      : [["Sem materiais registados", "—", "—", "—", "—"]],
    foot: [[
      { content: "TOTAL", styles: { fontStyle: "bold" } },
      { content: formatNumero(totalEntrada), styles: { fontStyle: "bold", halign: "right" } },
      { content: formatKz(totalValor), styles: { fontStyle: "bold", halign: "right" } },
      { content: "", styles: { fontStyle: "bold" } },
      { content: "", styles: { fontStyle: "bold" } },
    ]],
    ...TEMA_TABELA_MARCA,
    footStyles: {
      fillColor: [244, 244, 244],
      textColor: COR_MARCA_PRINCIPAL,
      fontStyle: "bold",
      fontSize: 7.8,
    },
    columnStyles: colunasProporcionaisMarca(
      [4, 1.4, 1.6, 1.6, 1.6],
      { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" } }
    ),
  });
  y = doc.lastAutoTable.finalY + 8;

  y = tituloSecaoMarca(doc, "Custo nacionalizado", x, y) + 2;
  doc.autoTable({
    startY: y,
    body: [
      ["Valor CIF (Kz)", formatKz(p.valor_cif_kz)],
      ["Encargos da AGT", formatKz(p.total_encargos)],
      ["Despachante", formatKz(p.total_despachante)],
      ["Taxas portuárias", formatKz(p.taxas_terminal)],
      ["Armazenagem e transporte", formatKz(p.armazenagem_transporte)],
      ["Custo total", formatKz(p.custo_total)],
    ],
    ...TEMA_TABELA_MARCA,
    tableWidth: LARGURA_UTIL_MARCA,
    columnStyles: colunasProporcionaisMarca([1, 1.4], { 0: { fontStyle: "bold" }, 1: { halign: "right" } }),
  });
  y = doc.lastAutoTable.finalY + 8;

  if (p.observacoes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.6);
    doc.setTextColor(...COR_MARCA_TEXTO);
    const partes = doc.splitTextToSize(`Observações: ${texto(p.observacoes)}`, LARGURA_UTIL_MARCA);
    if (y + partes.length * 4.2 > ph - 40) {
      doc.addPage();
      y = 30;
    }
    doc.text(partes, x, y + 4);
    y += partes.length * 4.2 + 8;
  }

  if (y > ph - 40) {
    doc.addPage();
    y = 30;
  }
  assinaturaMarca(doc, y + 8, ["Conferido por (armazém)", "Responsável de stock"]);

  finalizarComRodapeMarca(doc);
  doc.save(`Entrada_Stock_${String(documento).replace(/[^\w-]+/g, "_")}.pdf`);
}
