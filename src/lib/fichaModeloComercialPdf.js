import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { carregarLogo } from "@/lib/pdfEstilo";

// Modelo visual oficial das fichas do MÓDULO COMERCIAL — KAMGEST 1.0
// ("Fichas_6_Submenus_Modulo_Comercial"): cabeçalho com logotipo e organização,
// faixa preta do submenu, referência/registo, faixa de título, secções
// numeradas, grelhas de campos, tabelas com cabeçalho preto, bloco de
// assinaturas e rodapé.

export const MARGEM = 14;
export const PRETO = [26, 26, 26];
export const CINZA_FUNDO = [240, 240, 240];
export const CINZA_TEXTO = [110, 110, 110];
export const TEXTO = [40, 40, 40];
export const LINHA = [130, 130, 130];
export const BRANCO = [255, 255, 255];

export function kz(valor) {
  const n = Number(valor || 0);
  return `${n.toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kz`;
}

export function dataPT(valor) {
  if (!valor) return "—";
  const texto = String(valor).slice(0, 10);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const d = new Date(valor);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-PT");
}

export function criarDocModelo() {
  return new jsPDF({ unit: "mm", format: "a4" });
}

export async function prepararEmpresa(empresa = {}) {
  const org = { ...empresa };
  try {
    org.logo = await carregarLogo(empresa);
  } catch {
    org.logo = null;
  }
  return org;
}

// Banda do topo: logotipo + organização à esquerda; submenu e registo à direita.
function desenharTopo(doc, empresa, { submenu, modelo, registo, mostrarEstado, estado }) {
  const pw = doc.internal.pageSize.getWidth();

  let tx = MARGEM;
  const box = 11;
  const boxY = 6.5;
  if (empresa.logo && empresa.logo.data) {
    const logo = empresa.logo;
    const escala = Math.min(20 / logo.w, box / logo.h);
    const lw = logo.w * escala;
    const lh = logo.h * escala;
    doc.addImage(logo.data, logo.formato, MARGEM, boxY + (box - lh) / 2, lw, lh);
    tx = MARGEM + Math.max(lw, 6) + 3.5;
  } else {
    doc.setDrawColor(...PRETO);
    doc.setLineWidth(0.25);
    doc.rect(MARGEM, boxY, box, box);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...PRETO);
    const inicial = String(empresa.nome || "K").trim().charAt(0).toUpperCase() || "K";
    doc.text(inicial, MARGEM + box / 2, boxY + box / 2 + 2.2, { align: "center" });
    tx = MARGEM + box + 3.5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PRETO);
  doc.text(String(empresa.nome || "GRUPO KAMATAMBU").toUpperCase(), tx, 10.4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.2);
  doc.setTextColor(...TEXTO);
  doc.text("SISTEMA INTEGRADO KAMGEST 1.0 | MÓDULO COMERCIAL (UN-03 / KSCP)", tx, 14.6);

  const contacto = [
    `NIF: ${empresa.nif || "—"}`,
    empresa.email || null,
    empresa.telefone ? `Tel/WhatsApp: ${empresa.telefone}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
  doc.text(contacto, tx, 18.4);

  const submenuTexto = `SUBMENU ${String(submenu || "").toUpperCase()}`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.8);
  const larguraSub = doc.getTextWidth(submenuTexto) + 5;
  const subX = pw - MARGEM - larguraSub;
  doc.setFillColor(...PRETO);
  doc.rect(subX, 7.2, larguraSub, 5.2, "F");
  doc.setTextColor(...BRANCO);
  doc.text(submenuTexto, subX + 2.5, 10.8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...TEXTO);
  let ref = `Ref.ª Sistema: ${modelo}  |  Registo: ${registo}`;
  if (mostrarEstado && estado && estado !== "ACTIVO") {
    ref += `  |  Estado: ${estado}`;
  }
  doc.text(ref, pw - MARGEM, 17.6, { align: "right" });

  doc.setDrawColor(...PRETO);
  doc.setLineWidth(0.5);
  doc.line(MARGEM, 21.5, pw - MARGEM, 21.5);
}

function faixaTitulo(doc, titulo, descricao, y) {
  const pw = doc.internal.pageSize.getWidth();
  const x = MARGEM;
  const w = pw - MARGEM * 2;
  const alt = 13;
  doc.setFillColor(...CINZA_FUNDO);
  doc.rect(x, y, w, alt, "F");
  doc.setFillColor(...PRETO);
  doc.rect(x, y, 2.2, alt, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...PRETO);
  doc.text(String(titulo || "").toUpperCase(), x + 5, y + 5.8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.6);
  doc.setTextColor(...CINZA_TEXTO);
  doc.text(String(descricao || ""), x + 5, y + 10.2);
  return y + alt + 4;
}

// Cabeçalho da 1.ª página (banda + faixa de título). Devolve o Y da 1.ª secção.
export function cabecalhoModelo(doc, org, { submenu, modelo, registo, estado, titulo, descricao }) {
  desenharTopo(doc, org, { submenu, modelo, registo, mostrarEstado: true, estado });
  return faixaTitulo(doc, titulo, descricao, 24.5);
}

export function bandaSecao(doc, numero, titulo, y) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 42) {
    doc.addPage();
    y = 30;
  }
  const x = MARGEM;
  const w = pw - MARGEM * 2;
  doc.setFillColor(...CINZA_FUNDO);
  doc.rect(x, y, w, 6.2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...PRETO);
  doc.text(`${numero}. ${String(titulo || "").toUpperCase()}`, x + 2.5, y + 4.2);
  return y + 8;
}

export function campoRotulo(rotulo) {
  return { content: rotulo, styles: { fontStyle: "bold" } };
}

export function celulaPreta(valor) {
  return {
    content: valor,
    styles: { fillColor: PRETO, textColor: BRANCO, fontStyle: "bold" },
  };
}

// Grelha de campos do modelo (etiqueta | valor | etiqueta | valor).
export function grelhaCampos(doc, startY, body, columnStyles, didDrawCell) {
  const ph = doc.internal.pageSize.getHeight();
  let inicio = startY;
  if (inicio > ph - 40) {
    doc.addPage();
    inicio = 30;
  }
  autoTable(doc, {
    startY: inicio,
    body,
    theme: "grid",
    margin: { left: MARGEM, right: MARGEM, top: 28, bottom: 16 },
    styles: {
      font: "helvetica",
      fontSize: 7.4,
      textColor: TEXTO,
      lineColor: LINHA,
      lineWidth: 0.15,
      cellPadding: { top: 2.2, bottom: 2.2, left: 2.5, right: 2.5 },
      valign: "middle",
      overflow: "linebreak",
    },
    columnStyles,
    ...(didDrawCell ? { didDrawCell } : {}),
  });
  return doc.lastAutoTable.finalY + 4;
}

// Tabela com cabeçalho preto e texto branco.
export function tabelaPreta(doc, startY, head, body, columnStyles) {
  const ph = doc.internal.pageSize.getHeight();
  let inicio = startY;
  if (inicio > ph - 40) {
    doc.addPage();
    inicio = 30;
  }
  autoTable(doc, {
    startY: inicio,
    head: [head],
    body: body && body.length ? body : [head.map(() => "—")],
    theme: "grid",
    margin: { left: MARGEM, right: MARGEM, top: 28, bottom: 16 },
    styles: {
      font: "helvetica",
      fontSize: 7.2,
      textColor: TEXTO,
      lineColor: LINHA,
      lineWidth: 0.15,
      cellPadding: { top: 2, bottom: 2, left: 2.5, right: 2.5 },
      valign: "middle",
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: PRETO,
      textColor: BRANCO,
      fontStyle: "bold",
      fontSize: 7.2,
      lineColor: PRETO,
      lineWidth: 0.15,
    },
    columnStyles,
  });
  return doc.lastAutoTable.finalY + 4;
}

// Caixa contornada de largura total com uma etiqueta em negrito.
export function caixaEtiqueta(doc, startY, rotulo, texto) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const x = MARGEM;
  const w = pw - MARGEM * 2;
  let y = startY;
  if (y > ph - 36) {
    doc.addPage();
    y = 30;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  const larguraEtiqueta = doc.getTextWidth(`${rotulo} `);
  doc.setFont("helvetica", "normal");
  const linhas = doc.splitTextToSize(String(texto || "—"), w - 6 - larguraEtiqueta);
  const alt = linhas.length * 3.6 + 5.2;
  doc.setDrawColor(...LINHA);
  doc.setLineWidth(0.15);
  doc.rect(x, y, w, alt);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PRETO);
  doc.text(`${rotulo} `, x + 3, y + 4.6);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PRETO);
  linhas.forEach((linha, i) => {
    doc.text(linha, x + 3 + larguraEtiqueta, y + 4.6 + i * 3.6);
  });
  return y + alt + 4;
}

export function blocoAssinaturas(doc, y, itens) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  if (y > ph - 42) {
    doc.addPage();
    y = 30;
  }
  const x = MARGEM;
  const w = pw - MARGEM * 2;
  const alt = 19;
  doc.setDrawColor(...LINHA);
  doc.setLineWidth(0.15);
  doc.rect(x, y, w, alt);
  const colW = w / itens.length;
  itens.forEach((it, i) => {
    const cx = x + colW * i;
    if (i > 0) {
      doc.setDrawColor(...LINHA);
      doc.line(cx, y, cx, y + alt);
    }
    const lineW = colW * 0.6;
    const lx = cx + (colW - lineW) / 2;
    doc.setDrawColor(...PRETO);
    doc.setLineWidth(0.25);
    doc.line(lx, y + 6.5, lx + lineW, y + 6.5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    doc.setTextColor(...PRETO);
    doc.text(String(it.papel || ""), cx + colW / 2, y + 11, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...TEXTO);
    doc.text(String(it.nome || "—"), cx + colW / 2, y + 15, { align: "center" });
  });
  return y + alt + 5;
}

// Repete o cabeçalho nas páginas seguintes e escreve o rodapé em todas.
export function finalizarModelo(doc, org, { submenu, modelo, registo, estado }) {
  const total = doc.internal.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    if (p > 1) {
      desenharTopo(doc, org, { submenu, modelo, registo, mostrarEstado: true, estado });
    }
    doc.setFillColor(...BRANCO);
    doc.rect(0, ph - 11.5, pw, 11.5, "F");
    doc.setDrawColor(...LINHA);
    doc.setLineWidth(0.15);
    doc.line(MARGEM, ph - 12, pw - MARGEM, ph - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.2);
    doc.setTextColor(...CINZA_TEXTO);
    doc.text(
      `Documento gerado automaticamente pelo Sistema KAMGEST 1.0 — ${org.nome || "Grupo Kamatambu"} | Padrão Oficial Sóbrío (Gaveta 02 — Comercial) | Página ${p} de ${total}`,
      pw / 2,
      ph - 7.5,
      { align: "center" }
    );
  }
}
