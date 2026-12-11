// Ficha PDF de um bem patrimonial (módulo Património).
// Segue o mesmo estilo monocromático de marca dos restantes documentos.

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  formatKz,
  formatarData,
  desenharCabecalhoMarca,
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

export async function gerarFichaBemPDF(bem, org = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const codigo = bem?.codigo || "—";

  const { yInicio, logo } = await desenharCabecalhoMarca(doc, {
    titulo: "Ficha do Bem",
    empresa: org,
    direitos: [`Código: ${codigo}`, `Data: ${formatarData(new Date().toISOString())}`],
  });
  desenharMarcaDeAgua(doc, logo);

  const linhas = [
    ["Código", codigo],
    ["Nome", bem?.nome || "—"],
    ["Categoria", bem?.categoria || "—"],
    ["Família", bem?.familia || "—"],
    ["Subfamília", bem?.subfamilia || "—"],
    ["Grupo", bem?.grupo || "—"],
    ["Tipo", bem?.tipo || "—"],
    ["Valor de Aquisição", bem?.valor_aquisicao != null ? formatKz(bem.valor_aquisicao) : "—"],
    ["Data de Aquisição", formatarData(bem?.data_aquisicao)],
    ["Estado", ESTADOS_LABEL[bem?.estado] || bem?.estado || "—"],
    ["Localização", bem?.localizacao || "—"],
    ["Observações", bem?.observacoes || "—"],
  ];

  autoTable(doc, {
    startY: yInicio,
    head: [["Campo", "Valor"]],
    body: linhas,
    ...TEMA_TABELA_MARCA,
    columnStyles: {
      0: { cellWidth: 55, fontStyle: "bold" },
      1: { cellWidth: 127 },
    },
  });

  rodapeMarca(doc);
  doc.save(`Ficha_Bem_${String(codigo).replace(/[^\w-]+/g, "_")}.pdf`);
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
    b?.localizacao || "—",
    b?.responsavel_guarda || "—",
    formatKz(b?.valor_aquisicao || 0),
    ESTADOS_LABEL[b?.estado] || b?.estado || "—",
    CONTAGEM_LABEL[contagens?.[b?.id]] || "Por contar",
  ]);

  const total = bens.reduce((s, b) => s + Number(b?.valor_aquisicao || 0), 0);

  autoTable(doc, {
    startY: yInicio,
    head: [["Código", "Descrição", "Categoria", "Localização", "Responsável", "Valor (Kz)", "Estado", "Contagem"]],
    body: linhas.length ? linhas : [["—", "Nenhum bem registado", "", "", "", "", "", ""]],
    foot: [["", "", "", "", "Total", formatKz(total), "", ""]],
    ...TEMA_TABELA_MARCA,
    tableWidth: pw - 28,
    styles: { ...TEMA_TABELA_MARCA.styles, fontSize: 7.5, cellPadding: 1.8 },
    columnStyles: {
      0: { cellWidth: 26, fontStyle: "bold" },
      1: { cellWidth: 58 },
      2: { cellWidth: 42 },
      3: { cellWidth: 33 },
      4: { cellWidth: 30 },
      5: { halign: "right", cellWidth: 26 },
      6: { cellWidth: 20 },
      7: { cellWidth: 22 },
    },
  });

  rodapeMarca(doc);
  doc.save(`Inventario_Patrimonio_${new Date().toISOString().slice(0, 10)}.pdf`);
}
