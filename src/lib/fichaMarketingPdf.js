import {
  FC,
  MARGEM_FC,
  criarDocFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  dataFicha,
} from "@/lib/fichaComercialPdf";

export {
  FC,
  MARGEM_FC,
  criarDocFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  dataFicha,
};

// ─────────────────────────────────────────────────────────────
// Modelo dos formulários do MÓDULO DE MARKETING E CAPTAÇÃO — KAMGEST 1.0
// ─────────────────────────────────────────────────────────────
function bandaTopoMarketing(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...FC.preto);
  doc.text((empresa.nome || "GRUPO KAMATAMBU").toUpperCase(), MARGEM_FC, 8.5);

  doc.setFillColor(...FC.preto);
  doc.rect(0, 11, pw, 8, "F");
  doc.setTextColor(...FC.branco);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  doc.text("KAMGEST 1.0  •  MÓDULO DE MARKETING E CAPTAÇÃO", MARGEM_FC, 16.2);
  if (doc.mktCodigo) {
    doc.text(doc.mktCodigo, pw - MARGEM_FC, 16.2, { align: "right" });
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...FC.cinza);
  doc.text(
    `Submenu: Marketing • ${doc.mktSubmenu || ""}  |  Versão: 01/2026`,
    MARGEM_FC,
    23
  );
}

export function cabecalhoMarketing(doc, empresa, { codigo, submenu, titulo }) {
  const pw = doc.internal.pageSize.getWidth();
  doc.mktCodigo = codigo || "";
  doc.mktSubmenu = submenu || "";
  bandaTopoMarketing(doc, empresa);

  let y = 32;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...FC.preto);
  const linhas = doc.splitTextToSize(String(titulo || "").toUpperCase(), pw - MARGEM_FC * 2);
  doc.text(linhas, pw / 2, y, { align: "center" });
  y += linhas.length * 5 + 1.5;
  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.4);
  doc.line(MARGEM_FC, y, pw - MARGEM_FC, y);
  return y + 7;
}

// Secção numerada no modelo: "01. TÍTULO".
export function secaoMarketing(doc, numero, titulo, y) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 38) {
    doc.addPage();
    y = 30;
  }
  const n = String(numero).padStart(2, "0");
  doc.setFillColor(...FC.fundo);
  doc.rect(MARGEM_FC, y - 4, pw - MARGEM_FC * 2, 6.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...FC.preto);
  doc.text(`${n}. ${String(titulo || "").toUpperCase()}`, MARGEM_FC + 2, y);
  return y + 6.5;
}

// Blocos de assinatura do modelo (3 colunas: função, linha e "Assinatura, Carimbo e Data").
export function assinaturasMarketing(doc, y, papeis = []) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const lista = papeis.length ? papeis : ["Assistente de Marketing", "Coordenação Comercial / Ateliê", "Aprovação da Gerência"];
  if (y > ph - 30) {
    doc.addPage();
    y = 30;
  }
  const gap = 6;
  const largura = (pw - MARGEM_FC * 2 - gap * (lista.length - 1)) / lista.length;
  lista.forEach((papel, i) => {
    const x = MARGEM_FC + i * (largura + gap);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.4);
    doc.setTextColor(...FC.preto);
    doc.text(doc.splitTextToSize(String(papel).toUpperCase(), largura - 2), x + 1, y);
    doc.setDrawColor(...FC.preto);
    doc.setLineWidth(0.2);
    doc.line(x + 1, y + 5, x + largura - 1, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(...FC.cinza);
    doc.text("Assinatura, Carimbo e Data", x + 1, y + 9);
  });
  return y + 13;
}

export function finalizarMarketing(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) bandaTopoMarketing(doc, empresa);
    doc.setDrawColor(...FC.linha);
    doc.setLineWidth(0.15);
    doc.line(MARGEM_FC, ph - 12, pw - MARGEM_FC, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(...FC.cinza);
    doc.text(
      "Grupo Kamatambu  •  Plataforma KAMGEST 1.0 (Módulo Marketing)  •  Documento Oficial Padronizado para Impressão (A4)",
      MARGEM_FC,
      ph - 7.5
    );
    doc.text(`Página ${p} de ${total}`, pw - MARGEM_FC, ph - 7.5, { align: "right" });
  }
}
