import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import QRCode from "qrcode";
applyPlugin(jsPDF);
import {
  COR_MARCA_CINZA,
  COR_MARCA_TEXTO,
  COR_MARCA_PRINCIPAL,
  COR_MARCA_SECUNDARIO,
  formatarData,
  TEMA_TABELA_MARCA,
  desenharCabecalhoMarca,
  desenharMarcaDeAgua,
  tituloSecaoMarca,
  caixaClienteMarca,
  assinaturaMarca,
} from "@/lib/pdfEstilo";
import {
  criarDocFicha,
  cabecalhoFicha,
  secaoFicha,
  campos2Ficha,
  tabelaFicha,
  rodapeBlocoProtocolo,
  assinaturasFicha,
  finalizarFicha,
  dataFicha,
  kzFicha,
  FC,
  MARGEM_FC,
} from "@/lib/fichaComercialPdf";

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
    ordem_saida: "Ordem de Saída",
    deposito: "Depósito",
    multicaixa: "Multicaixa",
    referencia: "Referência",
    cheque: "Cheque",
  };
  return mapa[m] || m || "—";
}

function estadoFatura(estado) {
  const mapa = {
    em_analise: "Em análise",
    emitida: "Emitida",
    paga: "Paga",
    parcial: "Parcial",
    vencida: "Vencida",
    cancelada: "Anulada",
  };
  return mapa[estado] || estado || "—";
}

function linhasTotaisFatura(doc, y, linhas) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const largura = 110;
  const alturaLinha = 5.6;
  const temTotal = linhas.some((l) => l.total);
  const extraTotal = temTotal ? 3.6 : 0;
  const altura = linhas.length * alturaLinha + 4 + extraTotal;
  if (y + altura > ph - 18) {
    doc.addPage();
    y = 30;
  }
  const x = pw - MARGEM_FC - largura;
  doc.setFillColor(...FC.fundo);
  doc.rect(x, y, largura, altura, "F");
  let ty = y + 4.8;
  for (const l of linhas) {
    if (l.total) {
      ty += 3;
      doc.setDrawColor(...FC.preto);
      doc.setLineWidth(0.3);
      doc.line(x + 2, ty - 3, x + largura - 2, ty - 3);
    }
    doc.setFont("helvetica", l.total ? "bold" : "normal");
    doc.setFontSize(l.total ? 8.6 : 7.6);
    doc.setTextColor(...(l.total ? FC.preto : FC.texto));
    doc.text(l.label, x + 3, ty);
    doc.setFont("helvetica", "bold");
    doc.text(l.value, x + largura - 3, ty, { align: "right" });
    ty += alturaLinha;
  }
  return y + altura + 5;
}

export default async function gerarPDF(fatura, empresa = {}, agtSoftware = {}) {
  const doc = criarDocFicha();
  const cli = fatura.cliente && typeof fatura.cliente === "object" ? fatura.cliente : { nome: fatura.cliente || "" };
  const tipo = fatura.tipo || "fatura";
  const orcamento = fatura.orcamento || null;
  const totalFat = Number(fatura.total || fatura.valor) || 0;
  const pagoFat = Number(fatura.valor_pago) || 0;
  const saldo = Math.max(0, totalFat - pagoFat);

  let y = cabecalhoFicha(doc, empresa, {
    submenu: "05: Faturação",
    modelo: "UN03-COM-F05",
    titulo: "Ficha de Faturação e Protocolo de Entrega (AGT)",
    meta: [
      `N.º Fatura Certificada: ${fatura.numero || "—"}`,
      `Encomenda: ${orcamento?.numero || fatura.orcamento_numero || "—"}`,
      `Guia: ${fatura.guia || fatura.guia_numero || "—"}`,
    ],
    estado: estadoFatura(fatura.estado),
  });

  // 1. Dados fiscais da fatura e referências públicas
  y = secaoFicha(doc, 1, "Dados Fiscais da Fatura e Referências Públicas", y);
  const clienteNome = cli.nome || cli.empresa || "—";
  y = campos2Ficha(
    doc,
    [
      [
        ["Entidade Facturada", clienteNome],
        ["NIF", cli.nif || "—"],
      ],
      [
        ["Data de Emissão", dataFicha(fatura.data_emissao)],
        ["Data de Vencimento / Protocolo", dataFicha(fatura.data_protocolo || fatura.data_vencimento)],
      ],
      [
        ["Orçamento / Origem", orcamento?.numero || fatura.orcamento_numero || "—"],
        ["Previsão de Pagamento (Vencimento)", dataFicha(fatura.data_vencimento)],
      ],
      [
        ["Método de Pagamento", rotuloMetodo(fatura.metodo_pagamento)],
        ["Certificação Software AGT", agtSoftware?.softwareValidationNumber || fatura.agt_document_no || "—"],
      ],
    ],
    y
  );
  y += 1;

  // 2. Resumo dos bens faturados e conta corrente
  y = secaoFicha(doc, 2, "Resumo dos Bens Faturados e Conta Corrente", y);
  const itens = Array.isArray(fatura.itens) ? fatura.itens : [];
  const bodyItens = itens.length
    ? itens.map((it) => [
        it.codigo || it.artigo || "—",
        it.descricao || "—",
        String(it.quantidade ?? "—"),
        kzFicha(it.preco_unit),
        kzFicha(it.total),
      ])
    : [["—", "Sem itens registados.", "—", "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Código", "Descrição do Fornecimento", "Qtd.", "Preço Unit. (Kz)", "Total (Kz)"],
    body: bodyItens,
    columnStyles: {
      0: { cellWidth: 22, halign: "center" },
      1: { fontStyle: "bold" },
      2: { cellWidth: 14, halign: "center" },
      3: { cellWidth: 28, halign: "right" },
      4: { cellWidth: 30, halign: "right", fontStyle: "bold" },
    },
  });

  const linhas = [];
  if (Number(fatura.iva) > 0) {
    linhas.push({ label: "Subtotal", value: kzFicha(fatura.subtotal) });
    linhas.push({ label: `IVA (${Number(fatura.iva)}%)`, value: kzFicha(fatura.valor_iva) });
  }
  linhas.push({ label: "VALOR TOTAL DA FATURA", value: kzFicha(totalFat), total: true });
  linhas.push({ label: "VALOR LIQUIDADO / PAGO", value: kzFicha(pagoFat) });
  linhas.push({ label: "SALDO REMANESCENTE A RECEBER", value: kzFicha(saldo), total: saldo > 0 });
  y = linhasTotaisFatura(doc, y, linhas);

  if (fatura.observacoes) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.6);
    doc.setTextColor(...FC.texto);
    const obs = doc.splitTextToSize(`Observações: ${fatura.observacoes}`, doc.internal.pageSize.getWidth() - MARGEM_FC * 2);
    if (y > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = 30;
    }
    doc.text(obs, MARGEM_FC, y);
    y += obs.length * 3.8 + 4;
  }

  // Bloco AGT: certificação do software + validação na AGT (QR)
  const versao = agtSoftware?.productVersion || "";
  const cert = agtSoftware?.softwareValidationNumber || "";
  if (versao || cert || fatura.agt_document_no) {
    const ph = doc.internal.pageSize.getHeight();
    if (y > ph - 42) {
      doc.addPage();
      y = 30;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    doc.setTextColor(...FC.cinza);
    doc.text("FATURAÇÃO ELETRÓNICA — SOFTWARE CERTIFICADO PELA AGT", MARGEM_FC, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...FC.texto);
    doc.text(
      `Kamgest${versao ? ` · Versão ${versao}` : ""}${cert ? ` · Certificação nº ${cert}` : ""}`,
      MARGEM_FC,
      y + 4
    );
    let qrLivre = true;
    if (fatura.agt_document_no) {
      doc.text(`Nº do documento na AGT: ${fatura.agt_document_no}`, MARGEM_FC, y + 8);
    }
    const pw = doc.internal.pageSize.getWidth();
    if (fatura.agt_document_no && empresa.nif) {
      try {
        const urlQR = `https://quiosqueagt.minfin.gov.ao/facturacao-eletronica/consultar-fe?emissor=${String(empresa.nif).trim()}&document=${String(fatura.agt_document_no).replace(/ /g, "%20")}`;
        const dataUrlQR = await QRCode.toDataURL(urlQR, {
          errorCorrectionLevel: "M",
          margin: 1,
          width: 350,
          color: { dark: "#1a1a1a", light: "#ffffff" },
        });
        const qrSize = 20;
        const qx = pw - MARGEM_FC - qrSize;
        doc.addImage(dataUrlQR, "PNG", qx, y - 1, qrSize, qrSize, undefined, "FAST");
        doc.setFontSize(6.2);
        doc.setTextColor(...FC.cinza);
        doc.text("Valide esta fatura na AGT", qx + qrSize / 2, y - 1 + qrSize + 3.5, { align: "center" });
        qrLivre = false;
      } catch {
        // sem QR se a imagem falhar
      }
    }
    y += qrLivre ? 13 : 27;
  }

  // 3. Comprovativo físico de receção e protocolo na instituição pública
  y = secaoFicha(doc, 3, "Comprovativo Físico de Receção e Protocolo", y);
  y = rodapeBlocoProtocolo(doc, y);

  y = assinaturasFicha(doc, y + 2, [
    { nome: "Administração", papel: "Emissão e Protocolo" },
    { nome: fatura.responsavel || cli.nome || "Área Comercial", papel: "Conferência • Área Comercial" },
    { nome: "Gerência Geral", papel: "Visto" },
  ]);

  finalizarFicha(doc, empresa, { submenu: "Faturação" });
  doc.save(`${tituloTipo(tipo).replace(/\s+/g, "_")}_${fatura.numero || fatura.id}.pdf`);
}

// Nota de entrega gerada a partir de uma fatura já registada: o cliente assina
// a receção do material/serviços. Não substitui a fatura nem tem valor fiscal.
export async function gerarNotaEntregaPdf(fatura, empresa = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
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
  y += caixaClienteMarca(doc, MARGEM_FC, y, pw - MARGEM_FC * 2, cli) + 8;

  y = tituloSecaoMarca(doc, "Material e serviços a entregar", MARGEM_FC, y) + 2;
  const itens = Array.isArray(fatura.itens) ? fatura.itens : [];
  doc.autoTable({
    startY: y,
    head: [["Descrição", "Qtd"]],
    body: itens.length
      ? itens.map((it) => [it.descricao || "—", String(it.quantidade ?? "")])
      : [["Sem itens registados na fatura.", ""]],
    ...TEMA_TABELA_MARCA,
    tableWidth: pw - MARGEM_FC * 2,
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

// Exportações auxiliares (mantidas para compatibilidade de imports existentes).
void COR_MARCA_TEXTO;
void COR_MARCA_PRINCIPAL;
void COR_MARCA_SECUNDARIO;
