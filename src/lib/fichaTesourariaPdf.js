import {
  FC,
  MARGEM_FC,
  criarDocFicha,
  secaoFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  dataFicha,
  kzFicha,
} from "@/lib/fichaComercialPdf";

export {
  FC,
  MARGEM_FC,
  criarDocFicha,
  secaoFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  dataFicha,
  kzFicha,
};

// ─────────────────────────────────────────────────────────────
// Modelo das fichas do MÓDULO TESOURARIA — KAMGEST 1.0
// ─────────────────────────────────────────────────────────────
function bandaTopoTesouraria(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...FC.preto);
  doc.text((empresa.nome || "GRUPO KAMATAMBU").toUpperCase(), MARGEM_FC, 8.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.6);
  doc.setTextColor(...FC.texto);
  doc.text(
    `Serviços Centrais Partilhados (KSCP)  •  NIF: ${empresa.nif || "5001191497"}  •  Luanda, Angola`,
    MARGEM_FC,
    12
  );
  doc.text(
    `Sistema Integrado KAMGEST 1.0  •  ${empresa.email_tesouraria || "tesouraria@kamatambu.com"} | Tel: ${empresa.telefone || "937 240 155"}`,
    MARGEM_FC,
    15.3
  );

  doc.setFillColor(...FC.preto);
  doc.rect(0, 18.2, pw, 7.5, "F");
  doc.setTextColor(...FC.branco);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  doc.text(`MÓDULO TESOURARIA  •  ${String(doc.tesSubmenu || "").toUpperCase()}`, MARGEM_FC, 23.2);
  if (doc.tesCodigo) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(`Código Ficha: ${doc.tesCodigo}`, pw - MARGEM_FC, 23.2, { align: "right" });
  }
}

export function cabecalhoTesouraria(doc, empresa, { submenu, codigo, dataEmissao, titulo, subtitulo }) {
  const pw = doc.internal.pageSize.getWidth();
  doc.tesSubmenu = submenu || "";
  doc.tesCodigo = codigo || "";
  bandaTopoTesouraria(doc, empresa);

  let y = 31;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...FC.preto);
  const linhasTitulo = doc.splitTextToSize(String(titulo || "").toUpperCase(), pw - MARGEM_FC * 2);
  doc.text(linhasTitulo, MARGEM_FC, y);
  y += linhasTitulo.length * 4.6;

  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.6);
  doc.setTextColor(...FC.cinza);
  doc.text(`Data Emissão: ${dataFicha(dataEmissao || new Date())}`, MARGEM_FC, y + 1);
  if (subtitulo) {
    const linhasSub = doc.splitTextToSize(subtitulo, pw - MARGEM_FC * 2);
    doc.text(linhasSub, MARGEM_FC, y + 5.2);
    y += linhasSub.length * 3.8;
  }
  y += 3.5;
  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.4);
  doc.line(MARGEM_FC, y, pw - MARGEM_FC, y);
  return y + 7;
}

export function secaoTesouraria(doc, numero, titulo, y) {
  return secaoFicha(doc, numero, titulo, y);
}

export function assinaturasTesouraria(doc, y, { elaboracao = "Tesouraria (KSCP)", conferencia = "Chefia Financeira" } = {}) {
  return assinaturasFicha(doc, y, [
    { nome: elaboracao, papel: "Elaboração / Técnico" },
    { nome: conferencia, papel: "Conferência / Chefia" },
    { nome: "Gabriel Mbangui (Gerente Geral)", papel: "Homologação / Gerência Geral" },
  ]);
}

export function finalizarTesouraria(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) bandaTopoTesouraria(doc, empresa);
    doc.setDrawColor(...FC.linha);
    doc.setLineWidth(0.15);
    doc.line(MARGEM_FC, ph - 12, pw - MARGEM_FC, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...FC.cinza);
    doc.text("KAMGEST 1.0  •  Grupo Kamatambu  •  Documento Oficial Gerado pelo Sistema", MARGEM_FC, ph - 7.5);
    doc.text(`Página ${p} de ${total}`, pw - MARGEM_FC, ph - 7.5, { align: "right" });
  }
}
