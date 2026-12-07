// Relatórios PDF do módulo Marketing (um por submenu: leads, campanhas,
// catálogos e redes sociais). Segue o mesmo modelo de marca dos restantes
// documentos: cabeçalho com logotipo, cartões de indicadores, tabelas e rodapé.

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  TEMA_TABELA_MARCA,
  desenharCabecalhoMarca,
  desenharMarcaDeAgua,
  tituloSecaoMarca,
  desenharKpisMarca,
  finalizarComRodapeMarca,
  LARGURA_UTIL_MARCA,
  MARGEM_MARCA,
  formatarData,
} from "./pdfEstilo";

function nomeFicheiro(titulo) {
  return (
    String(titulo || "relatorio_marketing")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase() || "relatorio_marketing"
  );
}

// `kpis`: [{ label, value }] — desenhados em cartões, 4 por linha.
// `secoes`: [{ titulo, cabecalhos, linhas }] — uma tabela por secção.
export default async function gerarRelatorioMarketing({ titulo, org = {}, kpis = [], secoes = [] }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const { yInicio, logo } = await desenharCabecalhoMarca(doc, {
    titulo: titulo || "Relatório de Marketing",
    empresa: org || {},
    direitos: [`Emissão: ${formatarData(new Date())}`],
  });
  desenharMarcaDeAgua(doc, logo);

  let y = yInicio + 3;

  const cartoes = (Array.isArray(kpis) ? kpis : []).filter((k) => k && k.label);
  for (let i = 0; i < cartoes.length; i += 4) {
    y = desenharKpisMarca(doc, y, cartoes.slice(i, i + 4));
  }

  const lista = (Array.isArray(secoes) ? secoes : []).filter((s) => s && s.cabecalhos);
  lista.forEach((secao) => {
    y = tituloSecaoMarca(doc, secao.titulo || "Dados", MARGEM_MARCA, y) + 4;
    autoTable(doc, {
      startY: y,
      head: [secao.cabecalhos],
      body: secao.linhas && secao.linhas.length ? secao.linhas : [["Sem registos para apresentar"]],
      ...TEMA_TABELA_MARCA,
      tableWidth: LARGURA_UTIL_MARCA,
    });
    const fim = doc.lastAutoTable && doc.lastAutoTable.finalY;
    y = (fim ? fim : y) + 8;
  });

  finalizarComRodapeMarca(doc);
  doc.save(`${nomeFicheiro(titulo)}.pdf`);
}

// Ficha PDF de um único registo (lead, campanha, catálogo ou publicação).
// `campos`: [{ label, valor }] — desenhados em etiqueta/valor.
// `secoes`: [{ titulo, cabecalhos, linhas }] — tabelas ligadas ao registo.
export async function gerarFichaMarketing({ titulo, org = {}, campos = [], secoes = [] }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  const { yInicio, logo } = await desenharCabecalhoMarca(doc, {
    titulo: titulo || "Ficha de Marketing",
    empresa: org || {},
    direitos: [`Emissão: ${formatarData(new Date())}`],
  });
  desenharMarcaDeAgua(doc, logo);

  let y = yInicio + 4;
  const lista = (Array.isArray(campos) ? campos : []).filter((c) => c && c.label);

  y = tituloSecaoMarca(doc, "Dados do registo", MARGEM_MARCA, y) + 4;
  autoTable(doc, {
    startY: y,
    body: lista.length
      ? lista.map((c) => [c.label, c.valor === null || c.valor === undefined || c.valor === "" ? "—" : String(c.valor)])
      : [["Sem dados", "—"]],
    ...TEMA_TABELA_MARCA,
    tableWidth: LARGURA_UTIL_MARCA,
    columnStyles: { 0: { cellWidth: 55, fontStyle: "bold" } },
  });
  y = (doc.lastAutoTable && doc.lastAutoTable.finalY ? doc.lastAutoTable.finalY : y) + 8;

  const tabelas = (Array.isArray(secoes) ? secoes : []).filter((s) => s && s.cabecalhos);
  tabelas.forEach((secao) => {
    y = tituloSecaoMarca(doc, secao.titulo || "Dados", MARGEM_MARCA, y) + 4;
    autoTable(doc, {
      startY: y,
      head: [secao.cabecalhos],
      body: secao.linhas && secao.linhas.length ? secao.linhas : [["Sem registos para apresentar"]],
      ...TEMA_TABELA_MARCA,
      tableWidth: LARGURA_UTIL_MARCA,
    });
    const fim = doc.lastAutoTable && doc.lastAutoTable.finalY;
    y = (fim ? fim : y) + 8;
  });

  finalizarComRodapeMarca(doc);
  doc.save(`${nomeFicheiro(titulo)}.pdf`);
}
