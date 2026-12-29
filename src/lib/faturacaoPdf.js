import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import QRCode from "qrcode";
import {
  COR_MARCA_TEXTO,
  COR_MARCA_CINZA,
  COR_MARCA_PRINCIPAL,
  COR_MARCA_SECUNDARIO,
  formatKz,
  formatarData,
  TEMA_TABELA_MARCA,
  desenharCabecalhoMarca,
  desenharMarcaDeAgua,
  tituloSecaoMarca,
  caixaClienteMarca,
  caixaTotaisMarca,
  caixaBancariaMarca,
  assinaturaMarca,
} from "@/lib/pdfEstilo";
applyPlugin(jsPDF);

const MARGEM = 14;

function tituloTipo(tipo) {
  switch (tipo) {
    case "proforma": return "FATURA PROFORMA";
    case "factura_recibo": return "FACTURA RECIBO";
    case "recibo": return "RECIBO";
    case "nota_credito": return "NOTA DE CRÉDITO";
    default: return "FATURA";
  }
}

function rotuloMetodo(m) {
  const mapa = {
    dinheiro: "Dinheiro",
    transferencia: "Transferência",
    ordem_saida: "Ordem de Saque",
    deposito: "Depósito",
    multicaixa: "Multicaixa",
    referencia: "Referência",
    cheque: "Cheque",
  };
  return mapa[m] || m || "—";
}

const corEstado = {
  emitida: [115, 115, 115],
  paga: COR_MARCA_SECUNDARIO,
  parcial: [140, 140, 140],
  vencida: [60, 60, 60],
  cancelada: COR_MARCA_CINZA,
};

export default async function gerarPDF(fatura, empresa = {}, agtSoftware = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  // Faturas antigas podem guardar o cliente apenas como texto (sem registo
  // associado): mostra-se esse nome em vez de "—".
  const cli = fatura.cliente && typeof fatura.cliente === "object" ? fatura.cliente : { nome: fatura.cliente || "" };
  const tipo = fatura.tipo || "fatura";
  const ehRecibo = tipo === "factura_recibo" || tipo === "recibo";
  const orcamento = fatura.orcamento || null;
  const orcRef = orcamento ? (orcamento.numero || orcamento.id) : null;
  const orcTotal = Number(orcamento?.total_com_iva ?? orcamento?.total ?? 0) || 0;
  const totalFat = Number(fatura.total || fatura.valor) || 0;
  const pagoFat = Number(fatura.valor_pago) || 0;

  // ===== Cabeçalho de marca (logo real + dados reais da empresa) =====
  const { logo } = await desenharCabecalhoMarca(doc, {
    titulo: tituloTipo(tipo),
    empresa,
    direitos: [
      `Nº: ${fatura.numero || "—"}`,
      `Emissão: ${formatarData(fatura.data_emissao)}`,
      fatura.data_vencimento ? `Vencimento: ${formatarData(fatura.data_vencimento)}` : null,
    ].filter(Boolean),
  });
  desenharMarcaDeAgua(doc, logo);

  let y = 50;

  // ===== Cliente =====
  y += caixaClienteMarca(doc, 14, y, pw - 28, cli) + 8;

  // ===== Itens =====
  y = tituloSecaoMarca(doc, "Descrição dos serviços", 14, y) + 2;
  doc.autoTable({
    startY: y,
    head: [["Descrição", "Qtd", "Valor Unit.", "Total"]],
    body: (fatura.itens || []).map((it) => [it.descricao || "", String(it.quantidade), formatKz(it.preco_unit), formatKz(it.total)]),
    ...TEMA_TABELA_MARCA,
    columnStyles: { 0: { halign: "left", fontStyle: "bold" }, 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right", fontStyle: "bold" } },
  });
  y = doc.lastAutoTable.finalY + 8;

  // ===== Totais =====
  const linhasTotais = [{ label: "Subtotal", value: formatKz(fatura.subtotal) }];
  if (Number(fatura.iva) > 0) linhasTotais.push({ label: `IVA (${Number(fatura.iva)}%)`, value: formatKz(fatura.valor_iva) });
  const hTotais = caixaTotaisMarca(doc, pw - 92, y, 78, {
    linhas: linhasTotais,
    totalLabel: ehRecibo ? "TOTAL PAGO:" : "TOTAL:",
    total: formatKz(totalFat),
  });
  y += hTotais + 6;

  // ===== Estado do pagamento =====
  if (ehRecibo) {
    const hPag = orcRef ? 33 : 25;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, y, pw - 28, hPag, 2.5, 2.5, "F");
    doc.setTextColor(...COR_MARCA_PRINCIPAL);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Pagamento recebido integralmente.", 20, y + 8);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COR_MARCA_TEXTO);
    doc.text(`Método: ${rotuloMetodo(fatura.metodo_pagamento)}${fatura.data_pagamento ? `   ·   Data: ${formatarData(fatura.data_pagamento)}` : ""}`, 20, y + 15);
    if (orcRef) doc.text(`Documento de origem — Orçamento ${orcRef}: ${formatKz(orcTotal)}`, 20, y + 22);
    y += hPag + 8;
  } else {
    const estado = fatura.estado || "—";
    // A fatura em análise ainda não é um documento emitido: o estado não pode
    // aparecer no PDF entregue ao cliente.
    const mostrarEstado = estado !== "em_analise";
    const corEst = corEstado[estado] || COR_MARCA_CINZA;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, y, pw - 28, mostrarEstado ? 24 : 20, 2.5, 2.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...COR_MARCA_PRINCIPAL);
    doc.text("ESTADO DO PAGAMENTO", 20, y + 7);
    if (mostrarEstado) {
      doc.setFontSize(9);
      doc.setTextColor(...corEst);
      doc.text(`Estado: ${estado}`, 20, y + 14);
    }
    doc.setTextColor(...COR_MARCA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.text(`Valor pago: ${pagoFat > 0 ? formatKz(pagoFat) : "Kz 0"}`, pw - 20, y + 13, { align: "right" });
    if (totalFat > pagoFat) {
      doc.setTextColor(60, 60, 60);
      doc.setFont("helvetica", "bold");
      doc.text(`Em dívida a liquidar: ${formatKz(totalFat - pagoFat)}`, pw - 20, y + 19, { align: "right" });
    }
    y += 28;
  }

  // ===== Observações =====
  let obsY = y;
  if (fatura.observacoes) {
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...COR_MARCA_TEXTO);
    const obs = doc.splitTextToSize(fatura.observacoes, pw - 28);
    doc.text(`Observações: ${obs[0]}`, 14, obsY);
    obsY += 5;
    for (let i = 1; i < obs.length; i++) {
      doc.text(obs[i], 24, obsY);
      obsY += 4.5;
    }
    obsY += 5;
  }
  y = obsY;

  // ===== Dados Bancários =====
  const hBanco = caixaBancariaMarca(doc, 14, y, pw - 28, empresa);
  y += hBanco + 8;

  // ===== Bloco AGT: certificação do software + validação na AGT =====
  const versao = agtSoftware?.productVersion || "";
  const cert = agtSoftware?.softwareValidationNumber || "";
  if (versao || cert || fatura.agt_document_no) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    doc.setTextColor(...COR_MARCA_SECUNDARIO);
    doc.text("FATURAÇÃO ELETRÓNICA — SOFTWARE CERTIFICADO PELA AGT", 14, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...COR_MARCA_TEXTO);
    doc.text(`Kamgest${versao ? ` · Versão ${versao}` : ""}${cert ? ` · Certificação nº ${cert}` : ""}`, 14, y + 4.5);
    let qrLivre = true;
    if (fatura.agt_document_no) {
      doc.text(`Nº do documento na AGT: ${fatura.agt_document_no}`, 14, y + 9);
    }
    if (fatura.agt_document_no && empresa.nif) {
      try {
        const urlQR = `https://quiosqueagt.minfin.gov.ao/facturacao-eletronica/consultar-fe?emissor=${String(empresa.nif).trim()}&document=${String(fatura.agt_document_no).replace(/ /g, "%20")}`;
        const dataUrlQR = await QRCode.toDataURL(urlQR, { errorCorrectionLevel: "M", margin: 1, width: 350, color: { dark: "#1a1a1a", light: "#ffffff" } });
        const qrSize = 22;
        const qx = pw - 14 - qrSize;
        doc.addImage(dataUrlQR, "PNG", qx, y - 2, qrSize, qrSize, undefined, "FAST");
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...COR_MARCA_CINZA);
        doc.text("Valide esta fatura na AGT", qx + qrSize / 2, y - 2 + qrSize + 4, { align: "center" });
        qrLivre = false;
      } catch (e) {
      }
    }
    y += qrLivre ? 14 : 28;
  }

  // ===== Assinaturas =====
  const yAssin = Math.max(y + 2, ph - 62);
  assinaturaMarca(doc, yAssin);
  y = Math.max(yAssin + 11, ph - 46);

  // ===== Agradecimento =====
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...COR_MARCA_PRINCIPAL);
  doc.text("Obrigado pela sua preferência!", pw / 2, y + 8, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...COR_MARCA_CINZA);
  doc.text(`${(empresa.nome || "KAMGEST").toUpperCase()}   ·   ${empresa.email || "—"}   ·   ${empresa.telefone || "—"}`, pw / 2, y + 14, { align: "center" });

  // ===== Rodapé =====
  doc.setFontSize(7);
  doc.setTextColor(...COR_MARCA_CINZA);
  doc.text(`Documento gerado por KAMGEST em ${formatarData(new Date())}`, pw / 2, ph - 9, { align: "center" });

  doc.save(`${tituloTipo(tipo).replace(/\s+/g, "_")}_${fatura.numero || fatura.id}.pdf`);
}

// Nota de entrega gerada a partir de uma fatura já registada: o cliente assina
// a receção do material/serviços. Não substitui a fatura nem tem valor fiscal.
export async function gerarNotaEntregaPdf(fatura, empresa = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  // Faturas antigas podem guardar o cliente apenas como texto (sem registo
  // associado): mostra-se esse nome em vez de "—".
  const cli = fatura.cliente && typeof fatura.cliente === "object" ? fatura.cliente : { nome: fatura.cliente || "" };
  const numero = `NE-${fatura.numero || fatura.id}`;

  const { logo } = await desenharCabecalhoMarca(doc, {
    titulo: "NOTA DE ENTREGA",
    empresa,
    direitos: [
      `Nº: ${numero}`,
      `Data: ${formatarData(new Date())}`,
      fatura.numero ? `Fatura: ${fatura.numero}` : null,
    ].filter(Boolean),
  });
  desenharMarcaDeAgua(doc, logo);

  let y = 50;
  y += caixaClienteMarca(doc, MARGEM, y, pw - MARGEM * 2, cli) + 8;

  y = tituloSecaoMarca(doc, "Material e serviços a entregar", MARGEM, y) + 2;
  const itens = Array.isArray(fatura.itens) ? fatura.itens : [];
  doc.autoTable({
    startY: y,
    head: [["Descrição", "Qtd"]],
    body: itens.length
      ? itens.map((it) => [it.descricao || "—", String(it.quantidade ?? "")])
      : [["Sem itens registados na fatura.", ""]],
    ...TEMA_TABELA_MARCA,
    tableWidth: pw - MARGEM * 2,
    columnStyles: { 0: { halign: "left", fontStyle: "bold" }, 1: { halign: "center", cellWidth: 24 } },
  });
  y = doc.lastAutoTable.finalY + 10;

  assinaturaMarca(doc, Math.max(y + 6, ph - 62), ["Assinatura do Responsável", "Assinatura de quem recebe"]);

  doc.setFontSize(7);
  doc.setTextColor(...COR_MARCA_CINZA);
  doc.text(
    `${(empresa.nome || "KAMGEST").toUpperCase()}   ·   ${empresa.email || "—"}   ·   ${empresa.telefone || "—"}`,
    pw / 2,
    ph - 9,
    { align: "center" }
  );

  doc.save(`Nota_Entrega_${String(fatura.numero || fatura.id).replace(/[^\w-]+/g, "_")}.pdf`);
}