// Termo de Responsabilidade de Guarda e Uso (PAT-TER-001) em PDF.
// Segue a organização e as cores do modelo em papel (P&B): cabeçalho com
// código e data, barras pretas de secção, equipamentos entregues, compromisso,
// assinaturas e conferência de devolução.

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { formatarData, desenharBandaOrganizacao } from "./pdfEstilo";

const ESTADO_ENTREGA = {
  novo: "Novo",
  bom: "Bom",
  com_marcas: "Com marcas de uso",
};

const COMPROMISSO = [
  "Utilizá-los exclusivamente para fins profissionais no desempenho das minhas funções;",
  "Zelar pela sua guarda, limpeza e integridade física, não removendo a etiqueta patrimonial;",
  "Comunicar imediatamente ao departamento de Património/Manutenção qualquer avaria, extravio ou dano;",
  "Devolver integralmente os bens e acessórios quando solicitado ou no ato de rescisão/transferência de função.",
];

export async function gerarTermoGuardaPDF(termo = {}, org = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margem = 12;
  const pw = doc.internal.pageSize.getWidth();
  const util = pw - margem * 2;
  const dataDe = (v) => {
    if (!v) return "____/____/20____";
    const d = new Date(v);
    return isNaN(d.getTime()) ? "____/____/20____" : formatarData(d);
  };
  const rotulo = { fillColor: [236, 236, 236], fontStyle: "bold" };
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
  doc.text("TERMO DE RESPONSABILIDADE DE GUARDA E USO", margem + 3, y + 6);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(90, 90, 90);
  doc.text("Cessão de equipamentos e ferramentas patrimoniais a colaboradores", margem + 3, y + 11);
  doc.setTextColor(17, 17, 17);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text("Código:", xCod + 2, y + 5);
  doc.setFont("helvetica", "bold");
  doc.text("PAT-TER-001", xCod + 15, y + 5);
  doc.setFont("helvetica", "normal");
  doc.text("Data:", xCod + 2, y + 10);
  doc.setFont("helvetica", "bold");
  doc.text(dataDe(termo.data_entrega), xCod + 13, y + 10);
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
      margin: { left: margem, right: margem, bottom: 16 },
      styles: { fontSize: 8, cellPadding: 1.8, lineColor: [17, 17, 17], lineWidth: 0.15, textColor: [17, 17, 17], overflow: "linebreak", valign: "middle" },
      ...opcoes,
    });
    y = doc.lastAutoTable.finalY;
  };

  // 1. Identificação do colaborador.
  barra("1. IDENTIFICAÇÃO DO COLABORADOR");
  tabela({
    body: [
      [{ content: "Nome Completo:", styles: rotulo }, termo.colaborador_nome || "", { content: "Nº Func.:", styles: rotulo }, termo.colaborador_numero || ""],
      [{ content: "Cargo / Função:", styles: rotulo }, termo.colaborador_cargo || "", { content: "Departamento:", styles: rotulo }, termo.colaborador_departamento || ""],
    ],
  });

  // 2. Equipamentos entregues.
  y += 2;
  barra("2. EQUIPAMENTOS ENTREGUES");
  // Só as linhas dos equipamentos entregues (sem linhas em branco) e só as
  // colunas que têm dados (sem colunas vazias).
  const equipamentos = Array.isArray(termo.bens) && termo.bens.length ? termo.bens : [termo];
  const linhasEquip = equipamentos.map((b) => ({
    codigo: b.bem_codigo || "PAT-________",
    descricao: [b.bem_nome, b.acessorios ? `Acessórios: ${b.acessorios}` : ""].filter(Boolean).join(" — "),
    serie: b.bem_numero_serie || "",
    estado: ESTADO_ENTREGA[b.estado_entrega] || b.estado_entrega || "",
  }));
  const temSerie = linhasEquip.some((l) => l.serie);
  const temEstado = linhasEquip.some((l) => l.estado);
  const colunas = [
    { chave: "codigo", titulo: "Cód. PAT", peso: 20, estilos: { fontStyle: "bold" } },
    { chave: "descricao", titulo: "Descrição do Equipamento e Acessórios", peso: 50 },
    ...(temSerie ? [{ chave: "serie", titulo: "Nº de Série", peso: 20 }] : []),
    ...(temEstado ? [{ chave: "estado", titulo: "Estado Entrega", peso: 20 }] : []),
  ];
  const totalPeso = colunas.reduce((s, c) => s + c.peso, 0);
  const columnStyles = {};
  colunas.forEach((c, i) => {
    columnStyles[i] = { cellWidth: (util * c.peso) / totalPeso, ...(c.estilos || {}) };
  });
  tabela({
    head: [colunas.map((c) => c.titulo)],
    body: linhasEquip.map((l) => colunas.map((c) => l[c.chave])),
    headStyles: { fillColor: [236, 236, 236], textColor: [17, 17, 17], fontStyle: "bold", fontSize: 8 },
    columnStyles,
  });

  // 3. Compromisso de guarda e conservação.
  y += 2;
  barra("3. COMPROMISSO DE GUARDA E CONSERVAÇÃO");
  const intro = "Declaro ter recebido os bens acima descritos em perfeito estado de funcionamento e conservação, comprometendo-me a:";
  const introLinhas = doc.splitTextToSize(intro, util - 6);
  const linhasComp = COMPROMISSO.map((t) => doc.splitTextToSize(`•  ${t}`, util - 10));
  let hBox = introLinhas.length * 4 + 3;
  linhasComp.forEach((l) => { hBox += l.length * 4 + 0.5; });
  if (termo.observacoes) {
    hBox += doc.splitTextToSize(`Observações: ${termo.observacoes}`, util - 6).length * 4 + 1;
  }
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.rect(margem, y, util, hBox + 3);
  doc.setTextColor(17, 17, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  let ty = y + 5;
  doc.text(introLinhas, margem + 3, ty);
  ty += introLinhas.length * 4;
  linhasComp.forEach((l) => {
    doc.text(l, margem + 4, ty);
    ty += l.length * 4 + 0.5;
  });
  if (termo.observacoes) {
    ty += 1;
    doc.setFont("helvetica", "bold");
    doc.text(doc.splitTextToSize(`Observações: ${termo.observacoes}`, util - 6), margem + 3, ty);
    doc.setFont("helvetica", "normal");
  }
  y += hBox + 5;

  // Assinaturas em duas caixas.
  const boxH = 13;
  const colW = util / 2;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  doc.setTextColor(17, 17, 17);
  [
    { rotulo: "Assinatura do Colaborador (Receção)", nome: "" },
    { rotulo: "Entrega (Controlo Patrimonial)", nome: termo.entregue_por || "" },
  ].forEach((a, i) => {
    const x = margem + i * colW;
    doc.rect(x, y, colW, boxH);
    doc.line(x + 8, y + 7, x + colW - 8, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(a.rotulo, x + colW / 2, y + 10.5, { align: "center" });
    if (a.nome) {
      doc.setFontSize(7);
      doc.setTextColor(90, 90, 90);
      doc.text(String(a.nome), x + colW / 2, y + 5.6, { align: "center" });
      doc.setTextColor(17, 17, 17);
    }
  });
  y += boxH + 3;

  // 4. Conferência de devolução.
  barra("4. CONFERÊNCIA DE DEVOLUÇÃO");
  const devolvido = termo.estado === "devolvido";
  const conforme = devolvido && termo.estado_devolucao === "conforme";
  const comAvaria = devolvido && termo.estado_devolucao && termo.estado_devolucao !== "conforme";
  const corpoDev = [
    [
      { content: "Data Devolução:", styles: rotulo },
      devolvido ? dataDe(termo.data_devolucao) : "____/____/20____",
      { content: "Estado:", styles: rotulo },
      `[${conforme ? "X" : " "}] Conforme   [${comAvaria ? "X" : " "}] Com Avaria / Falta Acessório`,
    ],
    [
      { content: "Recebido por:", styles: rotulo },
      { content: devolvido ? (termo.recebido_por || "") : "", colSpan: 3 },
    ],
  ];
  tabela({
    body: corpoDev,
    columnStyles: { 0: { cellWidth: 38 }, 1: { cellWidth: 60 }, 2: { cellWidth: 24 }, 3: { cellWidth: 64 } },
  });
  if (devolvido && termo.observacoes_devolucao) {
    y += 1.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(doc.splitTextToSize(`Observações da devolução: ${termo.observacoes_devolucao}`, util), margem, y + 3);
  }

  const ficheiro = String(termo.numero || "—").replace(/[^A-Za-z0-9_-]+/g, "_");
  doc.save(`Termo_Guarda_${ficheiro}.pdf`);
}
