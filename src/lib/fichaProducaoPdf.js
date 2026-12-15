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
// Modelo das fichas do MÓDULO PRODUÇÃO — KAMGEST 1.0
// Unidade 01 (UN-01) — Oficina de Artes Gráficas
// ─────────────────────────────────────────────────────────────
function bandaTopoProducao(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...FC.preto);
  doc.text((empresa.nome || "GRUPO KAMATAMBU").toUpperCase(), MARGEM_FC, 8.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.6);
  doc.setTextColor(...FC.texto);
  doc.text(
    `UNIDADE 01 (UN-01) — OFICINA DE ARTES GRÁFICAS  |  NIF: ${empresa.nif || "5001191497"}`,
    MARGEM_FC,
    12.5
  );

  doc.setFillColor(...FC.preto);
  doc.rect(0, 16, pw, 7.5, "F");
  doc.setTextColor(...FC.branco);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("KAMGEST 1.0  •  MÓDULO PRODUÇÃO", MARGEM_FC, 21);
  if (doc.prdCodigo) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.text(`FICHA: ${doc.prdCodigo}`, pw - MARGEM_FC, 21, { align: "right" });
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...FC.cinza);
  doc.text(`Submenu ${doc.prdSubmenu || ""}  |  Emissão: ${doc.prdEmissao || dataFicha(new Date())}`, MARGEM_FC, 28);
}

export function cabecalhoProducao(doc, empresa, { submenu, codigo, titulo, subtitulo, emissao }) {
  const pw = doc.internal.pageSize.getWidth();
  const ano = new Date().getFullYear();
  doc.prdSubmenu = submenu || "";
  doc.prdCodigo = codigo || "UN01-PRD-F01/" + ano;
  doc.prdEmissao = dataFicha(emissao || new Date());
  bandaTopoProducao(doc, empresa);

  let y = 36.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...FC.preto);
  const linhas = doc.splitTextToSize(String(titulo || "").toUpperCase(), pw - MARGEM_FC * 2);
  doc.text(linhas, MARGEM_FC, y);
  y += linhas.length * 4.8 + 1;

  if (subtitulo) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.4);
    doc.setTextColor(...FC.cinza);
    const sub = doc.splitTextToSize(subtitulo, pw - MARGEM_FC * 2);
    doc.text(sub, MARGEM_FC, y);
    y += sub.length * 3.7;
  }
  y += 2.5;
  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.4);
  doc.line(MARGEM_FC, y, pw - MARGEM_FC, y);
  return y + 6.5;
}

// Secção numerada no modelo: "1. TÍTULO".
export function secaoProducao(doc, numero, titulo, y) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 38) {
    doc.addPage();
    y = 34;
  }
  doc.setFillColor(...FC.fundo);
  doc.rect(MARGEM_FC, y - 4, pw - MARGEM_FC * 2, 6.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...FC.preto);
  doc.text(`${numero}. ${String(titulo || "").toUpperCase()}`, MARGEM_FC + 2, y);
  return y + 6.5;
}

export function finalizarProducao(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) bandaTopoProducao(doc, empresa);
    doc.setDrawColor(...FC.linha);
    doc.setLineWidth(0.15);
    doc.line(MARGEM_FC, ph - 12, pw - MARGEM_FC, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...FC.cinza);
    doc.text(
      `KAMGEST 1.0  •  Output Oficial de Sistema  |  ${empresa.email || "producao@kamatambu.com"}  |  Tel: ${empresa.telefone || "937 240 155"}`,
      MARGEM_FC,
      ph - 7.5
    );
    doc.text(`Página ${p} de ${total} — Submenu ${doc.prdSubmenu}`, pw - MARGEM_FC, ph - 7.5, { align: "right" });
  }
}
