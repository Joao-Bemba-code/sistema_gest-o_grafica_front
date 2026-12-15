import {
  FC,
  MARGEM_FC,
  criarDocFicha,
  secaoFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  listaPontosFicha,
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
  listaPontosFicha,
  assinaturasFicha,
  dataFicha,
  kzFicha,
};

// Cabeçalho institucional do MÓDULO FINANÇAS — KAMGEST 1.0
function bandaTopoFinancas(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...FC.preto);
  doc.text((empresa.nome || "GRUPO KAMATAMBU").toUpperCase(), MARGEM_FC, 8.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...FC.texto);
  doc.text(
    `Serviços Centrais Partilhados (KSCP)  •  NIF: ${empresa.nif || "5001191497"}  •  Luanda, Angola`,
    MARGEM_FC,
    12
  );
  doc.text(
    `Sistema Integrado KAMGEST 1.0  •  ${empresa.email || "financas@kamatambu.com"} | Tel: ${empresa.telefone || "937 240 155"}`,
    MARGEM_FC,
    15.3
  );

  doc.setFillColor(...FC.preto);
  doc.rect(0, 18.2, pw, 7.5, "F");
  doc.setTextColor(...FC.branco);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  doc.text(`MÓDULO FINANÇAS  •  ${String(doc.finSubmenu || "").toUpperCase()}`, MARGEM_FC, 23.2);
  if (doc.finCodigo) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(`Código Ficha: ${doc.finCodigo}`, pw - MARGEM_FC, 23.2, { align: "right" });
  }
}

// Cabeçalho da 1.ª página: bandas + código/data + título + subtítulo.
export function cabecalhoFinancas(doc, empresa, { submenu, codigo, dataEmissao, titulo, subtitulo }) {
  const pw = doc.internal.pageSize.getWidth();
  doc.finSubmenu = submenu || "";
  doc.finCodigo = codigo || "";
  bandaTopoFinancas(doc, empresa);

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

export function finalizarFinancas(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) bandaTopoFinancas(doc, empresa);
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

// Caixa de nota / orientação (fundo claro).
export function notaFinancas(doc, texto, y) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 34) {
    doc.addPage();
    y = 30;
  }
  const linhas = doc.splitTextToSize(String(texto || ""), pw - MARGEM_FC * 2 - 6);
  const altura = linhas.length * 3.8 + 5;
  doc.setFillColor(...FC.fundo);
  doc.roundedRect(MARGEM_FC, y, pw - MARGEM_FC * 2, altura, 1.5, 1.5, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...FC.texto);
  doc.text(linhas, MARGEM_FC + 3, y + 5);
  return y + altura + 4;
}
