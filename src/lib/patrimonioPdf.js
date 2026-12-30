// Ficha PDF de um bem patrimonial (módulo Património).
// Segue o mesmo estilo monocromático de marca dos restantes documentos.

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  formatKz,
  formatNumero,
  formatarData,
  desenharCabecalhoMarca,
  desenharBandaOrganizacao,
  desenharMarcaDeAgua,
  rodapeMarca,
  TEMA_TABELA_MARCA,
} from "./pdfEstilo";

const ESTADOS_LABEL = {
  ativo: "Em uso",
  manutencao: "Em manutenção",
  avariado: "Avariado",
  abate: "Abatido",
};

const PROPRIEDADE_LABEL = {
  proprio: "Bem próprio da empresa",
  terceiro: "Bem de terceiro",
  estado: "Bem do Estado",
};

const POSSE_LABEL = {
  empresa: "Na empresa",
  colaborador: "Com colaborador",
  terceiro: "Com terceiro",
};

function classificacaoBem(bem) {
  const prop = bem?.propriedade === "terceiro"
    ? "De terceiro"
    : bem?.propriedade === "estado"
      ? "Do Estado"
      : "Próprio (empresa)";
  const dono = bem?.propriedade !== "proprio" && bem?.proprietario ? ` (${bem.proprietario})` : "";
  return `${prop}${dono} · ${POSSE_LABEL[bem?.posse || "empresa"] || "Na empresa"}`;
}

// O PDF do bem (menu "Gerar PDF" no Património) usa a Ficha Individual de
// Inventário Patrimonial (PAT-FIC-001), igual ao modelo em papel.
export async function gerarFichaBemPDF(bem, org = {}) {
  return gerarFichaIndividualPatrimonioPDF(bem, org);
}

// Inventário completo do património: uma linha por bem, com total de aquisição.
const CONTAGEM_LABEL = { ok: "Confirmado", falta: "Em falta" };

export async function gerarInventarioPdf(bens = [], org = {}, contagens = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const pw = doc.internal.pageSize.getWidth();

  const { yInicio, logo } = await desenharCabecalhoMarca(doc, {
    titulo: "Inventário do Património",
    empresa: org,
    direitos: [
      `Bens: ${bens.length}`,
      `Data: ${formatarData(new Date().toISOString())}`,
    ],
  });
  desenharMarcaDeAgua(doc, logo);

  const linhas = bens.map((b) => [
    b?.codigo || `BEM-${b?.id ?? ""}`,
    b?.nome || "—",
    b?.categoria || "—",
    classificacaoBem(b),
    b?.localizacao || "—",
    b?.responsavel_guarda || "—",
    formatKz(b?.valor_aquisicao || 0),
    ESTADOS_LABEL[b?.estado] || b?.estado || "—",
    CONTAGEM_LABEL[contagens?.[b?.id]] || "Por contar",
  ]);

  const total = bens.reduce((s, b) => s + Number(b?.valor_aquisicao || 0), 0);

  autoTable(doc, {
    startY: yInicio,
    head: [["Código", "Descrição", "Categoria", "Propriedade / Posse", "Localização", "Responsável", "Valor (Kz)", "Estado", "Contagem"]],
    body: linhas.length ? linhas : [["—", "Nenhum bem registado", "", "", "", "", "", "", ""]],
    foot: [["", "", "", "", "", "Total", formatKz(total), "", ""]],
    ...TEMA_TABELA_MARCA,
    tableWidth: pw - 28,
    styles: { ...TEMA_TABELA_MARCA.styles, fontSize: 7.5, cellPadding: 1.8 },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: "bold" },
      1: { cellWidth: 50 },
      2: { cellWidth: 34 },
      3: { cellWidth: 44 },
      4: { cellWidth: 30 },
      5: { cellWidth: 27 },
      6: { halign: "right", cellWidth: 24 },
      7: { cellWidth: 18 },
      8: { cellWidth: 20 },
    },
  });

  rodapeMarca(doc);
  doc.save(`Inventario_Patrimonio_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================
// FICHA INDIVIDUAL DE INVENTÁRIO PATRIMONIAL (PAT-FIC-001)
// ============================================================
const CATEGORIAS_PAT = [
  { id: "maquinas", label: "Máquinas/Produção" },
  { id: "informatica", label: "Informática/TI" },
  { id: "mobiliario", label: "Mobiliário" },
  { id: "ferramentas", label: "Ferramentas" },
  { id: "outro", label: "Outro" },
];

const ESTADOS_PAT = [
  { id: "novo", label: "Novo" },
  { id: "bom", label: "Bom" },
  { id: "desgaste", label: "Operacional c/ Desgaste" },
  { id: "manutencao", label: "Em Manutenção" },
  { id: "baixa", label: "Inoperante/Baixa" },
];

function categoriaPat(categoria) {
  const c = String(categoria || "").toLowerCase();
  if (c.includes("maquin") || c.includes("industrial") || c.includes("produç") || c.includes("produ")) return "maquinas";
  if (c.includes("inform") || c.includes("comunica") || c.includes("intang")) return "informatica";
  if (c.includes("mobili")) return "mobiliario";
  if (c.includes("ferramenta")) return "ferramentas";
  return "outro";
}

function estadoPat(estado) {
  if (estado === "manutencao") return "manutencao";
  if (estado === "avariado" || estado === "abate") return "baixa";
  return "bom";
}

// Ficha em papel P&B, igual ao modelo: caixa de título + código, barras pretas
// de secção, grelhas de campos e duas caixas de assinatura.
export async function gerarFichaIndividualPatrimonioPDF(bem = {}, org = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const util = pw - margem * 2;
  const dataDe = (v) => {
    if (!v) return "____/____/20____";
    const d = new Date(v);
    return isNaN(d.getTime()) ? "____/____/20____" : formatarData(d);
  };
  const codigo = bem.codigo || `PAT-${bem.id || ""}`;

  let y = await desenharBandaOrganizacao(doc, org, margem);
  // Cabeçalho do modelo.
  const hCab = 15;
  const xCod = margem + util - 48;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hCab);
  doc.line(xCod, y, xCod, y + hCab);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.text("FICHA INDIVIDUAL DE INVENTÁRIO PATRIMONIAL", margem + 3, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(90, 90, 90);
  doc.text("Registo técnico, contabilístico e de localização por ativo", margem + 3, y + 11);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 5);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-FIC-001", xCod + 15, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text("Cód. Ativo:", xCod + 2, y + 10);
  doc.setFont("helvetica", "bold");
  doc.text(codigo, xCod + 17, y + 10);
  y += hCab + 1.5;

  const barra = (texto) => {
    doc.setFillColor(17, 17, 17);
    doc.rect(margem, y, util, 5.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(texto, margem + 2, y + 3.9);
    y += 5.5;
  };
  const caixas = (opcoes, sel) => opcoes.map((o) => `${sel === o.id ? "[X]" : "[ ]"} ${o.label}`).join("   ");
  const tabela = (corpo) => {
    autoTable(doc, {
      startY: y,
      body: corpo,
      theme: "grid",
      tableWidth: util,
      margin: { left: margem, right: margem, bottom: 16 },
      styles: { fontSize: 8, cellPadding: 1.8, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
    });
    y = doc.lastAutoTable.finalY;
  };
  const rotulo = { fillColor: [236, 236, 236], fontStyle: "bold" };

  // 1. Identificação e especificações técnicas.
  barra("1. IDENTIFICAÇÃO E ESPECIFICAÇÕES TÉCNICAS");
  tabela([
    [{ content: "Descrição do Bem:", styles: rotulo }, { content: bem.nome || "", colSpan: 3 }],
    [{ content: "Categoria:", styles: rotulo }, { content: caixas(CATEGORIAS_PAT, categoriaPat(bem.categoria)), colSpan: 3 }],
    [{ content: "Marca:", styles: rotulo }, bem.marca || "", { content: "Modelo:", styles: rotulo }, bem.modelo || ""],
    [{ content: "Nº de Série:", styles: rotulo }, bem.numero_serie || "", { content: "Ano Fabrico:", styles: rotulo }, bem.ano_fabrico ? String(bem.ano_fabrico) : ""],
  ]);

  // 2. Dados de aquisição e garantia.
  y += 2;
  barra("2. DADOS DE AQUISIÇÃO E GARANTIA");
  tabela([
    [{ content: "Fornecedor:", styles: rotulo }, { content: bem.fornecedor || "", colSpan: 3 }],
    [{ content: "Data Aquisição:", styles: rotulo }, dataDe(bem.data_aquisicao), { content: "Valor Aquisição:", styles: rotulo }, Number(bem.valor_aquisicao) > 0 ? formatKz(Number(bem.valor_aquisicao)) : ""],
    [{ content: "Garantia Até:", styles: rotulo }, dataDe(bem.garantia_ate), { content: "Ref. OC:", styles: rotulo }, bem.referencia_oc || ""],
  ]);

  // 3. Alocação e estado de conservação.
  y += 2;
  barra("3. ALOCAÇÃO E ESTADO DE CONSERVAÇÃO");
  tabela([
    [{ content: "Unidade / Setor:", styles: rotulo }, bem.unidade_setor || "", { content: "Responsável:", styles: rotulo }, bem.responsavel_guarda || ""],
    [{ content: "Propriedade:", styles: rotulo }, PROPRIEDADE_LABEL[bem.propriedade || "proprio"] || "", { content: "Proprietário / Entidade:", styles: rotulo }, bem.proprietario || ""],
    [{ content: "Posse / Onde está:", styles: rotulo }, POSSE_LABEL[bem.posse || "empresa"] || "", { content: "Localização:", styles: rotulo }, bem.localizacao || ""],
    [{ content: "Estado Atual:", styles: rotulo }, { content: caixas(ESTADOS_PAT, estadoPat(bem.estado)), colSpan: 3 }],
    [{ content: "Observações:", styles: rotulo }, { content: bem.observacoes || "", colSpan: 3 }],
  ]);

  // Assinaturas em duas caixas.
  y += 4;
  const boxH = 13;
  const colW = util / 2;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.setTextColor(17, 17, 17);
  ["Controlo Patrimonial (Conferência)", "Responsável pelo Setor / Utilizador"].forEach((t, i) => {
    const x = margem + i * colW;
    doc.rect(x, y, colW, boxH);
    doc.line(x + 8, y + 7, x + colW - 8, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(t, x + colW / 2, y + 10.5, { align: "center" });
  });

  doc.save(`Ficha_Patrimonial_${String(codigo).replace(/[^\w-]+/g, "_")}.pdf`);
}

// ============================================================
// FICHA GERAL DE LEVANTAMENTO PATRIMONIAL (PAT-INV-002)
// ============================================================
// Conferência física consolidada de bens por unidade ou departamento, igual ao
// modelo em papel (A4 horizontal).
export async function gerarLevantamentoPatrimonialPDF(bens = [], opcoes = {}) {
  const org = opcoes.org || {};
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const util = pw - margem * 2;
  const dataDe = (v) => {
    if (!v) return "____/____/20____";
    const d = new Date(v);
    return isNaN(d.getTime()) ? "____/____/20____" : formatarData(d);
  };
  const num = (v) => (Number(v) > 0 ? formatNumero(Number(v)) : "—");

  let y = await desenharBandaOrganizacao(doc, org, margem);
  // Cabeçalho do modelo.
  const hCab = 15;
  const xCod = margem + util - 82;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hCab);
  doc.line(xCod, y, xCod, y + hCab);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("FICHA GERAL DE LEVANTAMENTO PATRIMONIAL", margem + 3, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text("Conferência física consolidada de bens por unidade ou departamento", margem + 3, y + 11);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 5);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-INV-002", xCod + 15, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text("Unidade/Setor:", xCod + 2, y + 10);
  doc.setFont("helvetica", "bold");
  doc.text(opcoes.unidade || "____________________", xCod + 25, y + 10);
  y += hCab + 1.5;

  const linhas = bens.map((b) => [
    b.codigo || `PAT-${b.id || ""}`,
    b.nome || "—",
    classificacaoBem(b),
    b.numero_serie || "—",
    b.data_aquisicao ? formatarData(b.data_aquisicao) : "—",
    num(b.valor_aquisicao),
    b.estado === "ativo" ? "[X] Bom  [ ] Reparo" : "[ ] Bom  [X] Reparo",
  ]);
  while (linhas.length < 8) linhas.push(["", "", "", "", "", "", "[ ] Bom  [ ] Reparo"]);
  const total = bens.reduce((s, b) => s + (Number(b.valor_aquisicao) || 0), 0);
  linhas.push([
    { content: "TOTAL INVENTARIADO NA FOLHA:", colSpan: 5, styles: { halign: "right", fontStyle: "bold", fillColor: [245, 245, 245] } },
    { content: formatKz(total), styles: { halign: "right", fontStyle: "bold", fillColor: [245, 245, 245] } },
    { content: `Data: ${dataDe(opcoes.data)}`, styles: { fontStyle: "bold", fillColor: [245, 245, 245] } },
  ]);

  const pesos = [1.1, 2.6, 2.1, 1.5, 1.0, 1.1, 1.5];
  const somaPesos = pesos.reduce((a, b) => a + b, 0);
  const colStyles = {};
  let acc = 0;
  pesos.forEach((peso, i) => {
    const w = i === pesos.length - 1 ? +(util - acc).toFixed(2) : +((util * peso) / somaPesos).toFixed(2);
    if (i < pesos.length - 1) acc += w;
    colStyles[i] = { cellWidth: w };
  });
  colStyles[0] = { ...colStyles[0], fontStyle: "bold" };
  colStyles[5] = { ...colStyles[5], halign: "right" };
  colStyles[6] = { ...colStyles[6], halign: "center", fontSize: 7 };

  autoTable(doc, {
    startY: y,
    head: [["Cód. PAT", "Descrição do Bem", "Propriedade / Posse", "Nº de Série", "Data Aq.", "Valor", "Estado"]],
    body: linhas,
    theme: "grid",
    tableWidth: util,
    margin: { left: margem, right: margem, bottom: 16 },
    styles: { fontSize: 7.5, cellPadding: 1.5, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
    headStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 7.5 },
    columnStyles: colStyles,
  });

  rodapeMarca(doc);
  doc.save(`Levantamento_Patrimonial_${String(dataDe(opcoes.data)).replace(/[^\w]+/g, "_")}.pdf`);
}

// ============================================================
// FICHA DE BENS DEVOLVIDOS (PAT-DEV-001)
// ============================================================
const ESTADO_DEVOLUCAO_PDF = {
  conforme: "Conforme",
  com_avaria: "Com avaria",
  com_falta_acessorio: "Com falta de acessório",
};

export async function gerarBensDevolvidosPDF(itens = [], opcoes = {}) {
  const org = opcoes.org || {};
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const util = pw - margem * 2;
  const dataDe = (v) => {
    if (!v) return "—";
    const d = new Date(v);
    return isNaN(d.getTime()) ? "—" : formatarData(d);
  };

  let y = await desenharBandaOrganizacao(doc, org, margem);
  const hCab = 15;
  const xCod = margem + util - 60;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hCab);
  doc.line(xCod, y, xCod, y + hCab);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("FICHA DE BENS DEVOLVIDOS", margem + 3, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text("Registo dos bens patrimoniais devolvidos ao Património", margem + 3, y + 11);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 5);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-DEV-001", xCod + 15, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text("Data:", xCod + 2, y + 10);
  doc.setFont("helvetica", "bold");
  doc.text(dataDe(new Date().toISOString()), xCod + 13, y + 10);
  y += hCab + 1.5;

  const linhas = itens.map((t) => [
    t.numero || "—",
    t.bem_codigo || `PAT-${t.bem_id ?? ""}`,
    t.bem_nome || "—",
    t.colaborador_numero ? `${t.colaborador_nome || "—"} (${t.colaborador_numero})` : t.colaborador_nome || "—",
    t.colaborador_departamento || "—",
    dataDe(t.data_entrega),
    dataDe(t.data_devolucao),
    ESTADO_DEVOLUCAO_PDF[t.estado_devolucao] || t.estado_devolucao || "—",
    t.recebido_por || "—",
    t.observacoes_devolucao || "—",
  ]);
  if (linhas.length === 0) {
    linhas.push(["—", "—", "Nenhum bem devolvido", "", "", "", "", "", "", ""]);
  }

  autoTable(doc, {
    startY: y,
    head: [["Termo", "Cód. PAT", "Bem", "Colaborador", "Departamento", "Entrega", "Devolução", "Estado", "Recebido por", "Observações"]],
    body: linhas,
    theme: "grid",
    tableWidth: util,
    margin: { left: margem, right: margem, bottom: 16 },
    styles: { fontSize: 7, cellPadding: 1.5, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
    headStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 7 },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: "bold" },
      1: { cellWidth: 18, fontStyle: "bold" },
      2: { cellWidth: 50 },
      3: { cellWidth: 36 },
      4: { cellWidth: 26 },
      5: { cellWidth: 17 },
      6: { cellWidth: 17 },
      7: { cellWidth: 22 },
      8: { cellWidth: 25 },
      9: { cellWidth: 44 },
    },
  });

  rodapeMarca(doc);
  doc.save(`Ficha_Bens_Devolvidos_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// ============================================================
// FICHA GERAL DE MANUTENÇÃO (PAT-MAN-003)
// ============================================================
// Lista todos os bens patrimoniais que estão neste momento em manutenção.
export async function gerarFichaGeralManutencaoPDF(bens = [], opcoes = {}) {
  const org = opcoes.org || {};
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const util = pw - margem * 2;

  let y = await desenharBandaOrganizacao(doc, org, margem);
  const hCab = 15;
  const xCod = margem + util - 48;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hCab);
  doc.line(xCod, y, xCod, y + hCab);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("FICHA GERAL DE MANUTENÇÃO", margem + 3, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text("Bens patrimoniais que estão em manutenção", margem + 3, y + 11);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 5);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-MAN-003", xCod + 15, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text("Data:", xCod + 2, y + 10);
  doc.setFont("helvetica", "bold");
  doc.text(formatarData(new Date().toISOString()), xCod + 13, y + 10);
  y += hCab + 1.5;

  const linhas = bens.map((b) => [
    b.codigo || `PAT-${b.id ?? ""}`,
    b.nome || "—",
    b.categoria || "—",
    [b.unidade_setor, b.localizacao].filter(Boolean).join(" / ") || "—",
    b.responsavel_guarda || "—",
    b.observacoes || "—",
    "Em manutenção",
  ]);
  while (linhas.length < 8) linhas.push(["", "", "", "", "", "", ""]);

  const pesos = [1.2, 3.6, 1.8, 1.8, 1.7, 2.4, 1.2];
  const somaPesos = pesos.reduce((a, b) => a + b, 0);
  const colStyles = {};
  let acc = 0;
  pesos.forEach((peso, i) => {
    const w = i === pesos.length - 1 ? +(util - acc).toFixed(2) : +((util * peso) / somaPesos).toFixed(2);
    if (i !== pesos.length - 1) acc += w;
    colStyles[i] = { cellWidth: w };
  });
  colStyles[0] = { ...colStyles[0], fontStyle: "bold" };
  colStyles[6] = { ...colStyles[6], halign: "center" };

  autoTable(doc, {
    startY: y,
    head: [["Cód. PAT", "Descrição do Bem", "Categoria", "Localização / Setor", "Responsável", "Observações / Avaria", "Estado"]],
    body: linhas,
    theme: "grid",
    tableWidth: util,
    margin: { left: margem, right: margem, bottom: 16 },
    styles: { fontSize: 7.5, cellPadding: 1.5, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
    headStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 7.5 },
    columnStyles: colStyles,
  });

  rodapeMarca(doc);
  doc.save(`Ficha_Geral_Manutencao_${new Date().toISOString().slice(0, 10)}.pdf`);
}
