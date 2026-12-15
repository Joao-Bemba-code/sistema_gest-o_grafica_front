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
// Modelo das fichas do MÓDULO STOCK — KAMGEST 1.0
// KSCP — Gestão de Armazém & Inventário
// ─────────────────────────────────────────────────────────────
function bandaTopoStock(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...FC.preto);
  doc.text((empresa.nome || "GRUPO KAMATAMBU").toUpperCase(), MARGEM_FC, 8.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...FC.texto);
  doc.text(
    `Serviços Centrais Partilhados (KSCP) — Gestão de Armazém & Inventário  |  NIF: ${empresa.nif || "5001191497"}`,
    MARGEM_FC,
    12
  );
  doc.text(
    `Luanda, Angola | Tel: +244 ${String(empresa.telefone || "937 240 155").replace(/[^\d\s]/g, "").replace("+244", "").trim()} | E-mail: ${empresa.email_logistica || "logistica@kamatambu.com"}`,
    MARGEM_FC,
    15.3
  );

  doc.setFillColor(...FC.preto);
  doc.rect(0, 18.2, pw, 7.5, "F");
  doc.setTextColor(...FC.branco);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  doc.text("KAMGEST 1.0  •  MÓDULO STOCK", MARGEM_FC, 23.2);
  if (doc.stkFicha) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(doc.stkFicha, pw - MARGEM_FC, 23.2, { align: "right" });
  }
}

export function cabecalhoStock(doc, empresa, { numero, submenu, titulo, subtitulo, meta }) {
  const pw = doc.internal.pageSize.getWidth();
  const ano = new Date().getFullYear();
  const n = String(numero).padStart(2, "0");
  doc.stkFicha = `Ficha: KSCP-STK-F${n}/${ano}  |  Submenu: ${n}/06`;
  doc.stkSubmenu = `${n}/06: ${String(submenu || "").toUpperCase()}`;
  bandaTopoStock(doc, empresa);

  let y = 31;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...FC.cinza);
  doc.text(`Emissão: ${dataFicha(new Date())}  |  Arquivo: Gaveta 01 / Armazém`, MARGEM_FC, y);
  if (meta) {
    const linhasMeta = doc.splitTextToSize(meta, pw - MARGEM_FC * 2);
    doc.text(linhasMeta, pw - MARGEM_FC, y, { align: "right" });
    y += Math.max(0, linhasMeta.length - 1) * 3.6;
  }
  y += 5.5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...FC.preto);
  const tituloTxt = `SUBMENU ${n}: ${String(titulo || "").toUpperCase()}`;
  const linhasTitulo = doc.splitTextToSize(tituloTxt, pw - MARGEM_FC * 2);
  doc.text(linhasTitulo, MARGEM_FC, y);
  y += linhasTitulo.length * 4.6;

  if (subtitulo) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7.4);
    doc.setTextColor(...FC.cinza);
    const sub = doc.splitTextToSize(subtitulo, pw - MARGEM_FC * 2);
    doc.text(sub, MARGEM_FC, y + 1.5);
    y += sub.length * 3.7;
  }
  y += 3.5;
  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.4);
  doc.line(MARGEM_FC, y, pw - MARGEM_FC, y);
  return y + 7;
}

export function assinaturasStock(doc, y, { elaboracao = "Fiel de Armazém / Logística", conferencia = "Conferência de Cadastro (KSCP)" } = {}) {
  return assinaturasFicha(doc, y, [
    { nome: elaboracao, papel: "Elaboração / Técnico" },
    { nome: conferencia, papel: "Conferência / Chefia" },
    { nome: "Gabriel Mbangui", papel: "Gerência Geral (Homologação)" },
  ]);
}

export function finalizarStock(doc, empresa = {}) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) bandaTopoStock(doc, empresa);
    doc.setDrawColor(...FC.linha);
    doc.setLineWidth(0.15);
    doc.line(MARGEM_FC, ph - 12, pw - MARGEM_FC, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...FC.cinza);
    doc.text("KAMGEST 1.0 — Sistema Integrado de Gestão  |  Grupo Kamatambu", MARGEM_FC, ph - 7.5);
    doc.text(`Página ${p} de ${total}  •  Submenu ${doc.stkSubmenu || ""}`, pw - MARGEM_FC, ph - 7.5, { align: "right" });
  }
}
