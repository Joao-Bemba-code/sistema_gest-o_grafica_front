// Fichas de manutenção em PDF, no estilo do modelo em papel (P&B):
// - PAT-MAN-001 Ficha Individual de Manutenção de Equipamento (A4 vertical)
// - PAT-MAN-002 Mapa Geral de Controlo de Manutenção (A4 horizontal)

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatarData, formatNumero, desenharBandaOrganizacao } from "./pdfEstilo";

const ESTILO_ROTULO = { fillColor: [236, 236, 236], fontStyle: "bold" };
const ESTILO_PE = { fillColor: [236, 236, 236], fontStyle: "bold" };

const dataDe = (v) => {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "" : formatarData(d);
};

// Texto da periodicidade -> caixa do modelo (Mensal / Trimestral / Semestral).
export function periodicidadeModelo(v) {
  const t = String(v || "").toLowerCase();
  if (t.includes("mensal")) return "mensal";
  if (t.includes("trimestral")) return "trimestral";
  if (t.includes("semestral")) return "semestral";
  return "";
}

// Tipo de intervenção -> P (Preventiva) ou C (Corretiva).
export function tipoLetra(v) {
  const t = String(v || "").toLowerCase();
  if (t.includes("prevent")) return "P";
  if (t.includes("corret")) return "C";
  return "";
}

function caixasTipo(v) {
  const l = tipoLetra(v);
  return `[${l === "P" ? "X" : " "}] P [${l === "C" ? "X" : " "}] C`;
}

function caixasPeriodicidade(v) {
  const sel = periodicidadeModelo(v);
  return [
    { id: "mensal", label: "Mensal" },
    { id: "trimestral", label: "Trimestral" },
    { id: "semestral", label: "Semestral" },
  ].map((o) => `[${sel === o.id ? "X" : " "}] ${o.label}`).join("   ");
}

function caixasEstado(v) {
  // Intervenções guardam o estado da máquina depois do serviço.
  const t = String(v || "").toLowerCase();
  const concluido = ["operacional", "concluido", "concluído", "concluida", "concluída"].includes(t);
  return `[${concluido ? " " : "X"}] Curso [${concluido ? "X" : " "}] Concl.`;
}

export function estadoOsConcluido(v) {
  return ["operacional", "concluido", "concluído", "concluida", "concluída"].includes(String(v || "").toLowerCase());
}

const custoDe = (x) => Number(x?.custo) || 0;

// ============================================================
// PAT-MAN-001 — Ficha Individual de Manutenção de Equipamento
// ============================================================
export async function gerarFichaManutencaoPDF(maquina = {}, org = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const util = pw - margem * 2;
  const codigo = maquina.numero_patrimonial || maquina.codigo || `PAT-${maquina.id || ""}`;

  let y = await desenharBandaOrganizacao(doc, org, margem);

  // Cabeçalho do modelo.
  const hCab = 17;
  const xCod = margem + util - 52;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hCab);
  doc.line(xCod, y, xCod, y + hCab);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("FICHA INDIVIDUAL DE MANUTENÇÃO DE", margem + 3, y + 5.6);
  doc.text("EQUIPAMENTO", margem + 3, y + 10.2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(90, 90, 90);
  doc.text("Histórico técnico de intervenções preventivas e corretivas por ativo", margem + 3, y + 14.6);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 6);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-MAN-001", xCod + 14, y + 6);
  doc.setFont("helvetica", "normal");
  doc.text("Cód. Ativo:", xCod + 2, y + 11.5);
  doc.setFont("helvetica", "bold");
  doc.text(String(codigo), xCod + 19, y + 11.5);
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
  const tabela = (opcoes) => {
    autoTable(doc, {
      startY: y,
      theme: "grid",
      tableWidth: util,
      margin: { left: margem, right: margem, bottom: 14 },
      styles: { fontSize: 8, cellPadding: 1.6, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
      ...opcoes,
    });
    y = doc.lastAutoTable.finalY;
  };

  // Identificação do equipamento.
  tabela({
    body: [
      [
        { content: "Equipamento:", styles: ESTILO_ROTULO },
        maquina.nome_comum || "",
        { content: "Nº Série:", styles: ESTILO_ROTULO },
        maquina.numero_serie || "",
      ],
      [
        { content: "Unidade / Setor:", styles: ESTILO_ROTULO },
        maquina.localizacao || "",
        { content: "Periodicidade Prev.:", styles: ESTILO_ROTULO },
        caixasPeriodicidade(maquina.manutencao_periodicidade),
      ],
    ],
    columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 72 }, 2: { cellWidth: 34 }, 3: { cellWidth: 48 } },
  });

  // Histórico de intervenções.
  y += 2;
  barra("HISTÓRICO DE INTERVENÇÕES TÉCNICAS");
  const intervencoes = (Array.isArray(maquina.manutencoes) ? maquina.manutencoes : [])
    .slice()
    .sort((a, b) => new Date(a.data || a.data_manutencao || 0) - new Date(b.data || b.data_manutencao || 0));
  const linhas = intervencoes.map((x) => [
    dataDe(x.data || x.data_manutencao),
    caixasTipo(x.tipo),
    x.intervencao || x.descricao || "",
    x.pecas || "",
    custoDe(x) > 0 ? formatNumero(custoDe(x)) : "",
    x.tecnico || x.fornecedor || "",
  ]);
  while (linhas.length < 8) linhas.push(["", "[ ] P [ ] C", "", "", "", ""]);
  const custoAcumulado = intervencoes.reduce((s, x) => s + custoDe(x), 0);
  tabela({
    head: [["Data", "Tipo", "Descrição da Avaria / Serviço Executado", "Peças Substituídas", "Custo Total", "Técnico/Forn."]],
    body: linhas,
    foot: [[
      { content: "CUSTO ACUMULADO DE MANUTENÇÃO DO EQUIPAMENTO:", colSpan: 4, styles: { ...ESTILO_PE, halign: "right" } },
      { content: custoAcumulado > 0 ? formatNumero(custoAcumulado) : "", styles: { ...ESTILO_PE, halign: "right" } },
      { content: "P=Prev | C=Corr", styles: { ...ESTILO_PE, fontSize: 7 } },
    ]],
    headStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 8 },
    footStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 8 },
    columnStyles: { 0: { cellWidth: 20 }, 1: { cellWidth: 23 }, 2: { cellWidth: 65 }, 3: { cellWidth: 33 }, 4: { cellWidth: 23, halign: "right" }, 5: { cellWidth: 22 } },
  });

  // Assinaturas em duas caixas.
  y += 4;
  if (y > ph - 34) { doc.addPage(); y = 16; }
  const boxH = 13;
  const colW = util / 2;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.setTextColor(17, 17, 17);
  ["Responsável de Compras e Património", "Validação da Direção (custos ≥ 201.000,00 Kz)"].forEach((t, i) => {
    const x = margem + i * colW;
    doc.rect(x, y, colW, boxH);
    doc.line(x + 8, y + 7, x + colW - 8, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(t, x + colW / 2, y + 10.5, { align: "center" });
  });

  doc.save(`Ficha_Manutencao_${String(codigo).replace(/[^\w-]+/g, "_")}.pdf`);
}

// ============================================================
// PAT-MAN-002 — Mapa Geral de Controlo de Manutenção
// ============================================================
export async function gerarMapaManutencaoPDF(maquinas = [], opcoes = {}) {
  const org = opcoes.org || {};
  const mes = Number(opcoes.mes) || new Date().getMonth() + 1;
  const ano = Number(opcoes.ano) || new Date().getFullYear();
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const util = pw - margem * 2;

  let y = await desenharBandaOrganizacao(doc, org, margem);

  // Cabeçalho do modelo.
  const hCab = 15;
  const xCod = margem + util - 74;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hCab);
  doc.line(xCod, y, xCod, y + hCab);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("MAPA GERAL DE CONTROLO DE MANUTENÇÃO", margem + 3, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text("Acompanhamento global das ordens de serviço de máquinas, viaturas e instalações", margem + 3, y + 11);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 5);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-MAN-002", xCod + 15, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text("Período:", xCod + 2, y + 10);
  doc.setFont("helvetica", "bold");
  doc.text(`${String(mes).padStart(2, "0")} / ${ano}`, xCod + 19, y + 10);
  y += hCab + 1.5;

  const noPeriodo = (v) => {
    if (!v) return false;
    const d = new Date(v);
    if (isNaN(d.getTime())) return false;
    return d.getMonth() + 1 === mes && d.getFullYear() === ano;
  };

  const linhas = [];
  (Array.isArray(maquinas) ? maquinas : []).forEach((m) => {
    const intervencoes = Array.isArray(m.manutencoes) ? m.manutencoes : [];
    intervencoes.forEach((x) => {
      if (!noPeriodo(x.data || x.data_manutencao)) return;
      linhas.push([
        x.os || x.numero_os || "",
        dataDe(x.data || x.data_manutencao),
        m.numero_patrimonial || m.codigo || "",
        m.nome_comum || "",
        caixasTipo(x.tipo),
        x.fornecedor || x.tecnico || "",
        custoDe(x) > 0 ? formatNumero(custoDe(x)) : "",
        caixasEstado(x.estado || x.status),
      ]);
    });
  });
  const totalPeriodo = (Array.isArray(maquinas) ? maquinas : []).reduce(
    (s, m) => s + (Array.isArray(m.manutencoes) ? m.manutencoes : [])
      .filter((x) => noPeriodo(x.data || x.data_manutencao))
      .reduce((a, x) => a + custoDe(x), 0),
    0
  );
  while (linhas.length < 8) linhas.push(["", "", "", "", "[ ] P [ ] C", "", "", "[ ] Curso [ ] Concl."]);

  const pesos = [1.2, 1.1, 1.9, 4.2, 1.7, 2.7, 1.5, 1.7];
  const somaPesos = pesos.reduce((a, b) => a + b, 0);
  const colStyles = {};
  let acc = 0;
  pesos.forEach((peso, i) => {
    const w = i === pesos.length - 1 ? +(util - acc).toFixed(2) : +((util * peso) / somaPesos).toFixed(2);
    if (i !== pesos.length - 1) acc += w;
    colStyles[i] = { cellWidth: w };
  });
  colStyles[6] = { ...colStyles[6], halign: "right" };
  colStyles[7] = { ...colStyles[7], fontSize: 6.8 };

  autoTable(doc, {
    startY: y,
    head: [["Nº OS", "Data", "Cód. PAT", "Equipamento / Instalação", "Tipo", "Fornecedor / Técnico", "Custo", "Estado"]],
    body: linhas,
    foot: [[
      { content: "CUSTO TOTAL DE MANUTENÇÃO NO PERÍODO:", colSpan: 6, styles: { ...ESTILO_PE, halign: "right" } },
      { content: totalPeriodo > 0 ? formatNumero(totalPeriodo) : "", styles: { ...ESTILO_PE, halign: "right" } },
      { content: "Visto: ______", styles: { ...ESTILO_PE, fontSize: 7 } },
    ]],
    theme: "grid",
    tableWidth: util,
    margin: { left: margem, right: margem, bottom: 14 },
    styles: { fontSize: 7.5, cellPadding: 1.5, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
    headStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 7.5 },
    footStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 8 },
    columnStyles: colStyles,
  });

  doc.save(`Mapa_Manutencao_${String(mes).padStart(2, "0")}_${ano}.pdf`);
}
