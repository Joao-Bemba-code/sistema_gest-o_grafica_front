// Termo de Responsabilidade de Guarda e Uso (PAT-TER-001) em PDF.
// Documento para assinatura: entrega, compromisso e conferência de devolução.

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  formatKz,
  formatarData,
  desenharCabecalhoMarca,
  desenharMarcaDeAgua,
  rodapeMarca,
  assinaturaMarca,
  tituloSecaoMarca,
  TEMA_TABELA_MARCA,
  MARGEM_MARCA,
  LARGURA_UTIL_MARCA,
} from "./pdfEstilo";

const ESTADO_ENTREGA = {
  novo: "Novo",
  bom: "Bom",
  com_marcas: "Com marcas de uso",
};

const ESTADO_DEVOLUCAO = {
  conforme: "Conforme",
  com_avaria: "Com avaria",
  com_falta_acessorio: "Com falta de acessório",
};

const COMPROMISSO = [
  "1. Utilizar o bem exclusivamente para fins profissionais no desempenho das minhas funções;",
  "2. Zelar pela sua guarda, limpeza e integridade física, não removendo a etiqueta patrimonial;",
  "3. Comunicar imediatamente ao Património/Manutenção qualquer avaria, extravio ou dano;",
  "4. Devolver integralmente o bem e os acessórios quando solicitado ou no ato de rescisão/transferência de função;",
  "5. Autorizar o apuramento de responsabilidade em caso de extravio ou dano por negligência comprovada.",
];

export async function gerarTermoGuardaPDF(termo, org = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const { yInicio, logo } = await desenharCabecalhoMarca(doc, {
    titulo: "Termo de Guarda",
    empresa: org,
    direitos: [
      `Nº ${termo?.numero || "—"}`,
      `Data: ${formatarData(termo?.data_entrega || new Date().toISOString())}`,
    ],
  });
  desenharMarcaDeAgua(doc, logo);

  autoTable(doc, {
    startY: yInicio,
    head: [["Identificação do colaborador", ""]],
    body: [
      ["Nome completo", termo?.colaborador_nome || "—"],
      ["Nº de funcionário", termo?.colaborador_numero || "—"],
      ["Cargo / função", termo?.colaborador_cargo || "—"],
      ["Departamento / unidade", termo?.colaborador_departamento || "—"],
    ],
    ...TEMA_TABELA_MARCA,
    columnStyles: {
      0: { cellWidth: 55, fontStyle: "bold" },
      1: { cellWidth: 127 },
    },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Equipamento entregue", ""]],
    body: [
      ["Código patrimonial", termo?.bem_codigo || "—"],
      ["Descrição", termo?.bem_nome || "—"],
      ["Nº de série", termo?.bem_numero_serie || "—"],
      ["Localização / setor", termo?.bem_localizacao || "—"],
      ["Acessórios incluídos", termo?.acessorios || "—"],
      ["Estado na entrega", ESTADO_ENTREGA[termo?.estado_entrega] || termo?.estado_entrega || "—"],
      ["Valor de referência", formatKz(termo?.valor_referencia)],
      ["Entregue por", termo?.entregue_por || "—"],
    ],
    ...TEMA_TABELA_MARCA,
    columnStyles: {
      0: { cellWidth: 55, fontStyle: "bold" },
      1: { cellWidth: 127 },
    },
  });

  let y = doc.lastAutoTable.finalY + 10;
  tituloSecaoMarca(doc, "Compromisso de guarda e conservação", MARGEM_MARCA, y);
  y += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.4);
  doc.setTextColor(46, 46, 46);
  doc.text(
    doc.splitTextToSize(
      "Declaro ter recebido o equipamento acima identificado em perfeitas condições de funcionamento e conservação, comprometendo-me a:",
      LARGURA_UTIL_MARCA
    ),
    MARGEM_MARCA,
    y
  );
  y += 8;
  COMPROMISSO.forEach((linha) => {
    const partes = doc.splitTextToSize(linha, LARGURA_UTIL_MARCA);
    doc.text(partes, MARGEM_MARCA, y);
    y += partes.length * 4.2 + 1;
  });

  if (termo?.observacoes) {
    y += 2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("Observações:", MARGEM_MARCA, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(termo.observacoes, LARGURA_UTIL_MARCA), MARGEM_MARCA, y);
    y += 6;
  }

  y = Math.min(y + 12, 245);
  assinaturaMarca(doc, y, ["Assinatura do Colaborador (Receção)", "Entrega (Controlo Patrimonial)"]);

  if (termo?.estado === "devolvido") {
    autoTable(doc, {
      startY: y + 16,
      head: [["Conferência de devolução", ""]],
      body: [
        ["Data de devolução", formatarData(termo?.data_devolucao)],
        ["Estado na devolução", ESTADO_DEVOLUCAO[termo?.estado_devolucao] || termo?.estado_devolucao || "—"],
        ["Observações", termo?.observacoes_devolucao || "—"],
        ["Recebido por", termo?.recebido_por || "—"],
      ],
      ...TEMA_TABELA_MARCA,
      columnStyles: {
        0: { cellWidth: 55, fontStyle: "bold" },
        1: { cellWidth: 127 },
      },
    });
  }

  rodapeMarca(doc);
  const ficheiro = String(termo?.numero || "—").replace(/[^A-Za-z0-9_-]+/g, "_");
  doc.save(`Termo_Guarda_${ficheiro}.pdf`);
}
