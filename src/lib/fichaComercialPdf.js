import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// ─────────────────────────────────────────────────────────────
// Modelo das fichas do MÓDULO COMERCIAL — KAMGEST 1.0
// Cabeçalho institucional, faixa do módulo, submenu/modelo,
// secções numeradas, tabelas, assinaturas e rodapé por página.
// ─────────────────────────────────────────────────────────────
export const FC = {
  preto: [26, 26, 26],
  cinza: [110, 110, 110],
  texto: [40, 40, 40],
  fundo: [240, 240, 240],
  linha: [190, 190, 190],
  branco: [255, 255, 255],
};

export const MARGEM_FC = 14;

export function criarDocFicha() {
  return new jsPDF({ unit: "mm", format: "a4" });
}

export function kzFicha(valor) {
  const n = Number(valor || 0);
  return `${n.toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kz`;
}

export function dataFicha(valor) {
  if (!valor) return "—";
  const texto = String(valor).slice(0, 10);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const d = new Date(valor);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-PT");
}

export function somarDias(valor, dias) {
  if (!valor) return null;
  const d = new Date(valor);
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + dias);
  return d;
}

function textoEmpresa(empresa = {}) {
  const partes = [
    (empresa.nome || "GRUPO KAMATAMBU").toUpperCase(),
    empresa.nif ? `NIF: ${empresa.nif}` : null,
    empresa.endereco || "Luanda – Angola",
    empresa.email || null,
    empresa.telefone ? `Tel: ${empresa.telefone}` : null,
  ].filter(Boolean);
  return partes.join("  |  ");
}

function desenharBandaTopo(doc, empresa) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.3);
  doc.setTextColor(...FC.texto);
  doc.text(textoEmpresa(empresa), MARGEM_FC, 8.5);

  doc.setFillColor(...FC.preto);
  doc.rect(0, 11, pw, 7.5, "F");
  doc.setTextColor(...FC.branco);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("KAMGEST 1.0  •  MÓDULO COMERCIAL", MARGEM_FC, 16);
}

// Cabeçalho da 1.ª página: bandas + título + metadados + estado.
export function cabecalhoFicha(doc, empresa, { submenu, modelo, titulo, meta = [], estado }) {
  const pw = doc.internal.pageSize.getWidth();
  desenharBandaTopo(doc, empresa);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...FC.cinza);
  doc.text(
    `Submenu ${submenu}${modelo ? `  |  Modelo: ${modelo}` : ""}`,
    MARGEM_FC,
    23.5
  );

  let y = 31.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(...FC.preto);
  const linhasTitulo = doc.splitTextToSize(String(titulo || "").toUpperCase(), pw - MARGEM_FC * 2);
  doc.text(linhasTitulo, pw / 2, y, { align: "center" });
  y += linhasTitulo.length * 5 + 1;

  const metaTexto = meta.filter(Boolean).join("  |  ");
  if (metaTexto) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(...FC.texto);
    const linhasMeta = doc.splitTextToSize(metaTexto, pw - MARGEM_FC * 2);
    doc.text(linhasMeta, pw / 2, y, { align: "center" });
    y += linhasMeta.length * 4 + 1;
  }

  if (estado) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...FC.preto);
    doc.text(`ESTADO: ${String(estado).toUpperCase()}`, MARGEM_FC, y);
    y += 3.5;
  }

  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.4);
  doc.line(MARGEM_FC, y, pw - MARGEM_FC, y);
  return y + 7;
}

export function novaPaginaFicha(doc) {
  doc.addPage();
  return 30;
}

// Título de secção numerado, com faixa clara.
export function secaoFicha(doc, numero, titulo, y) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 38) y = novaPaginaFicha(doc);
  doc.setFillColor(...FC.fundo);
  doc.rect(MARGEM_FC, y - 4, pw - MARGEM_FC * 2, 6.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...FC.preto);
  doc.text(`${numero}. ${String(titulo || "").toUpperCase()}`, MARGEM_FC + 2, y);
  return y + 6.5;
}

function campoBloco(doc, rotulo, valor, x, y, largura) {
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 24) y = novaPaginaFicha(doc);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6);
  doc.setTextColor(...FC.cinza);
  doc.text(String(rotulo || "").toUpperCase(), x, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...FC.preto);
  const linhas = doc.splitTextToSize(String(valor === null || valor === undefined || valor === "" ? "—" : valor), largura);
  doc.text(linhas, x, y + 3.6);
  const altura = 3.6 + linhas.length * 3.4 + 2;
  doc.setDrawColor(...FC.linha);
  doc.setLineWidth(0.1);
  doc.line(x, y + altura - 1, x + largura, y + altura - 1);
  return y + altura + 1.2;
}

// Par de campos em duas colunas.
export function campos2Ficha(doc, pares, y) {
  const pw = doc.internal.pageSize.getWidth();
  const gap = 6;
  const largura = (pw - MARGEM_FC * 2 - gap) / 2;
  for (const par of pares || []) {
    const esquerdo = Array.isArray(par[0]) ? par[0] : par;
    const direito = Array.isArray(par[0]) ? par[1] : null;
    const y1 = campoBloco(doc, esquerdo[0], esquerdo[1], MARGEM_FC, y, largura);
    const y2 = direito ? campoBloco(doc, direito[0], direito[1], MARGEM_FC + largura + gap, y, largura) : y;
    y = Math.max(y1, y2);
  }
  return y + 1.5;
}

// Campo de largura total.
export function campoLinhaFicha(doc, rotulo, valor, y) {
  const pw = doc.internal.pageSize.getWidth();
  return campoBloco(doc, rotulo, valor, MARGEM_FC, y, pw - MARGEM_FC * 2) + 1.5;
}

export function tabelaFicha(doc, { startY, head, body, columnStyles = {}, fontSize = 7, headFontSize, didParseCell }) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  let inicio = startY;
  if (inicio > ph - 40) inicio = novaPaginaFicha(doc);
  autoTable(doc, {
    startY: inicio,
    head: [head],
    body: body && body.length ? body : [head.map(() => "—")],
    theme: "grid",
    margin: { left: MARGEM_FC, right: MARGEM_FC, top: 28, bottom: 16 },
    styles: {
      font: "helvetica",
      fontSize,
      textColor: FC.texto,
      lineColor: FC.linha,
      lineWidth: 0.1,
      cellPadding: 1.5,
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: FC.fundo,
      textColor: FC.preto,
      fontStyle: "bold",
      fontSize: headFontSize || fontSize,
      lineColor: FC.linha,
      lineWidth: 0.1,
    },
    alternateRowStyles: { fillColor: [250, 250, 250] },
    columnStyles,
    ...(didParseCell ? { didParseCell } : {}),
  });
  void pw;
  return doc.lastAutoTable.finalY + 5;
}

export function caixaTextoFicha(doc, texto, y) {
  const pw = doc.internal.pageSize.getWidth();
  if (y > doc.internal.pageSize.getHeight() - 32) y = novaPaginaFicha(doc);
  const linhas = doc.splitTextToSize(String(texto || "—"), pw - MARGEM_FC * 2 - 6);
  const altura = linhas.length * 3.8 + 5;
  doc.setFillColor(...FC.fundo);
  doc.roundedRect(MARGEM_FC, y, pw - MARGEM_FC * 2, altura, 1.5, 1.5, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...FC.texto);
  doc.text(linhas, MARGEM_FC + 3, y + 5);
  return y + altura + 4;
}

export function listaPontosFicha(doc, itens, y) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(...FC.texto);
  for (const item of itens) {
    if (!item) continue;
    if (y > doc.internal.pageSize.getHeight() - 24) y = novaPaginaFicha(doc);
    const linhas = doc.splitTextToSize(`•  ${item}`, pw - MARGEM_FC * 2 - 2);
    doc.text(linhas, MARGEM_FC + 2, y);
    y += linhas.length * 3.8 + 0.8;
  }
  return y + 3;
}

// Bloco de assinaturas em colunas (nome + função).
export function assinaturasFicha(doc, y, itens = []) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const lista = itens.filter(Boolean);
  if (!lista.length) return y;
  if (y > ph - 32) y = novaPaginaFicha(doc);
  const gap = 6;
  const largura = (pw - MARGEM_FC * 2 - gap * (lista.length - 1)) / lista.length;
  lista.forEach((item, i) => {
    const x = MARGEM_FC + i * (largura + gap);
    doc.setDrawColor(...FC.preto);
    doc.setLineWidth(0.2);
    doc.line(x + 2, y, x + largura - 2, y);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...FC.preto);
    doc.text(doc.splitTextToSize(String(item.nome || "—"), largura - 4)[0], x + 2, y + 4);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...FC.cinza);
    doc.text(doc.splitTextToSize(String(item.papel || ""), largura - 4)[0] || "", x + 2, y + 7.5);
  });
  return y + 12;
}

export function rodapeBlocoProtocolo(doc, y) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 45) y = novaPaginaFicha(doc);
  const largura = pw - MARGEM_FC * 2;
  const altura = 30;
  doc.setDrawColor(...FC.preto);
  doc.setLineWidth(0.15);
  doc.rect(MARGEM_FC, y, largura, altura);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.4);
  doc.setTextColor(...FC.cinza);
  doc.text("CARIMBO E ASSINATURA DE RECEÇÃO (SECRETARIA / PATRIMÓNIO DO CLIENTE)", MARGEM_FC + 3, y + 5);
  const metade = MARGEM_FC + largura / 2 + 2;
  doc.text("DADOS DO FUNCIONÁRIO RECETOR", metade, y + 5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...FC.texto);
  const linhas = [
    "Nome: ______________________________________",
    "N.º Agente / BI: ______________________________",
    "Data Entrada Protocolo: ____ / ____ / ________",
  ];
  linhas.forEach((l, i) => doc.text(l, metade, y + 11 + i * 5.6));
  doc.setDrawColor(...FC.linha);
  doc.line(MARGEM_FC + 3, y + 13, metade - 4, y + 13);
  doc.setFontSize(6.4);
  doc.setTextColor(...FC.cinza);
  doc.text("Carimbo da instituição", MARGEM_FC + 3, y + 17);
  return y + altura + 6;
}

export function finalizarFicha(doc, empresa, { submenu, arquivo = "Gaveta 02 (Comercial)" }) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) desenharBandaTopo(doc, empresa);
    doc.setDrawColor(...FC.linha);
    doc.setLineWidth(0.15);
    doc.line(MARGEM_FC, ph - 12, pw - MARGEM_FC, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.4);
    doc.setTextColor(...FC.cinza);
    doc.text(`Documento gerado automaticamente pelo sistema KAMGEST 1.0  •  Submenu: ${submenu}`, MARGEM_FC, ph - 7.5);
    doc.text(`Página ${p} de ${total}  •  Arquivo: ${arquivo}`, pw - MARGEM_FC, ph - 7.5, { align: "right" });
  }
}
