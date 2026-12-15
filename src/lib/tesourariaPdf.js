import {
  criarDocFicha,
  cabecalhoFinancas,
  finalizarFinancas,
  secaoFicha,
  campos2Ficha,
  tabelaFicha,
  assinaturasFicha,
  dataFicha,
  kzFicha,
} from "@/lib/fichaFinancasPdf";

function capitalize(s) {
  if (!s) return "—";
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function rotuloTipo(tipo) {
  if (tipo === "entrada") return "Entrada";
  if (tipo === "saida") return "Saída";
  if (tipo === "transferencia") return "Transferência";
  return capitalize(tipo);
}

function assinaturasTesouraria(doc, y) {
  return assinaturasFicha(doc, y, [
    { nome: "Tesouraria / Finanças", papel: "Elaboração / Técnico" },
    { nome: "Controlo de Gestão", papel: "Conferência / Chefia" },
    { nome: "Gabriel Mbangui (Gerente Geral)", papel: "Homologação / Gerência Geral" },
  ]);
}

// Relatório de tesouraria (resumo + movimentos).
export default async function gerarRelatorioTesourariaPdf(movimentos = [], empresa = {}, resumo = {}) {
  const doc = criarDocFicha();
  const saldoTotal = resumo.saldo_total ?? (resumo.total_entradas ?? 0) - (resumo.total_saidas ?? 0);
  const totalEntradas = resumo.total_entradas ?? 0;
  const totalSaidas = resumo.total_saidas ?? 0;

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Tesouraria",
    codigo: `KSCP-FIN-TES/${new Date().getFullYear()}`,
    titulo: "Relatório de Tesouraria",
    subtitulo: "Resumo de entradas, saídas e movimentos do período.",
  });

  y = secaoFicha(doc, 1, "Resumo do Período", y);
  y = campos2Ficha(
    doc,
    [
      [["Período", resumo.data_inicio || resumo.data_fim ? `${dataFicha(resumo.data_inicio)} a ${dataFicha(resumo.data_fim)}` : "—"], ["Saldo Total", kzFicha(saldoTotal)]],
      [["Entradas do Mês", kzFicha(totalEntradas)], ["Saídas do Mês", kzFicha(totalSaidas)]],
    ],
    y
  );

  y = secaoFicha(doc, 2, "Movimentos Registados", y);
  const body = (movimentos || []).map((m) => [
    dataFicha(m.data),
    rotuloTipo(m.tipo),
    m.categoria || "—",
    m.descricao || "—",
    kzFicha(m.valor),
    m.conta || "—",
    capitalize(m.metodo_pagamento || m.metodo),
    capitalize(m.estado),
  ]);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Tipo", "Categoria", "Descrição", "Valor", "Conta", "Método", "Estado"],
    body,
    fontSize: 6.6,
    columnStyles: {
      0: { cellWidth: 19, halign: "center" },
      1: { cellWidth: 17 },
      2: { cellWidth: 22 },
      4: { cellWidth: 25, halign: "right", fontStyle: "bold" },
      5: { cellWidth: 19 },
      6: { cellWidth: 21 },
      7: { cellWidth: 17, halign: "center" },
    },
  });

  assinaturasTesouraria(doc, y + 2);
  finalizarFinancas(doc, empresa);
  doc.save(`Relatorio_Tesouraria_${resumo.data_inicio || ""}_${resumo.data_fim || ""}.pdf`);
}

// Ficha das saídas de tesouraria (movimentos já filtrados no ecrã).
export async function gerarSaidasTesourariaPdf({ movimentos = [], empresa = {}, filtros = [] } = {}) {
  const doc = criarDocFicha();
  const total = movimentos.reduce((s, m) => s + Number(m.valor || 0), 0);

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Tesouraria • Saídas",
    codigo: `KSCP-FIN-TES/${new Date().getFullYear()}`,
    titulo: "Ficha de Saídas de Tesouraria",
    subtitulo: filtros.length ? filtros.join("  •  ") : "Todas as saídas registadas.",
  });

  y = secaoFicha(doc, 1, "Resumo das Saídas", y);
  y = campos2Ficha(
    doc,
    [
      [["Total de Saídas", kzFicha(total)], ["N.º de Saídas", String(movimentos.length)]],
    ],
    y
  );

  y = secaoFicha(doc, 2, "Saídas Registadas", y);
  const body = movimentos.map((m) => [
    dataFicha(m.data_movimento || m.data),
    m.descricao || m.categoria || "—",
    capitalize(m.categoria),
    m.conta_nome || "—",
    capitalize(m.metodo_pagamento || m.metodo),
    m.referencia || "—",
    kzFicha(m.valor),
  ]);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Descrição", "Categoria", "Conta / Caixa", "Método", "Referência", "Valor"],
    body: body.length ? [...body, ["", "", "", "", "", "TOTAL", kzFicha(total)]] : [],
    fontSize: 6.6,
    columnStyles: {
      0: { cellWidth: 19, halign: "center" },
      2: { cellWidth: 25 },
      3: { cellWidth: 28 },
      4: { cellWidth: 20 },
      5: { cellWidth: 21 },
      6: { cellWidth: 24, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (body.length && data.row.index === body.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  assinaturasTesouraria(doc, y + 2);
  finalizarFinancas(doc, empresa);
  doc.save(`Saidas_Tesouraria_${new Date().toISOString().split("T")[0]}.pdf`);
}

// Ficha de todos os movimentos (entradas, saídas e transferências).
export async function gerarMovimentosTesourariaPdf({ movimentos = [], empresa = {}, filtros = [] } = {}) {
  const doc = criarDocFicha();
  const entradas = movimentos.filter((m) => m.tipo === "entrada");
  const saidas = movimentos.filter((m) => m.tipo === "saida");
  const totalEntradas = entradas.reduce((s, m) => s + Number(m.valor || 0), 0);
  const totalSaidas = saidas.reduce((s, m) => s + Number(m.valor || 0), 0);

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Tesouraria • Movimentos",
    codigo: `KSCP-FIN-TES/${new Date().getFullYear()}`,
    titulo: "Ficha de Entradas e Saídas de Tesouraria",
    subtitulo: filtros.length ? filtros.join("  •  ") : "Todos os movimentos registados.",
  });

  y = secaoFicha(doc, 1, "Resumo dos Movimentos", y);
  y = campos2Ficha(
    doc,
    [
      [[`Entradas (${entradas.length})`, kzFicha(totalEntradas)], [`Saídas (${saidas.length})`, kzFicha(totalSaidas)]],
      [["Saldo", kzFicha(totalEntradas - totalSaidas)], ["N.º de Movimentos", String(movimentos.length)]],
    ],
    y
  );

  y = secaoFicha(doc, 2, "Movimentos Registados", y);
  const body = movimentos.map((m) => [
    dataFicha(m.data_movimento || m.data),
    rotuloTipo(m.tipo),
    m.descricao || m.categoria || "—",
    capitalize(m.categoria),
    m.conta_nome || "—",
    capitalize(m.metodo_pagamento || m.metodo),
    m.referencia || "—",
    kzFicha(m.valor),
  ]);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Tipo", "Descrição", "Categoria", "Conta / Caixa", "Método", "Referência", "Valor"],
    body: body.length
      ? [
          ...body,
          ["", "", "", "", "", "", "TOTAL ENTRADAS", kzFicha(totalEntradas)],
          ["", "", "", "", "", "", "TOTAL SAÍDAS", kzFicha(totalSaidas)],
        ]
      : [],
    fontSize: 6.4,
    columnStyles: {
      0: { cellWidth: 18, halign: "center" },
      1: { cellWidth: 17 },
      3: { cellWidth: 21 },
      4: { cellWidth: 25 },
      5: { cellWidth: 18 },
      6: { cellWidth: 20 },
      7: { cellWidth: 24, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (body.length && data.row.index >= body.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  assinaturasTesouraria(doc, y + 2);
  finalizarFinancas(doc, empresa);
  doc.save(`Movimentos_Tesouraria_${new Date().toISOString().split("T")[0]}.pdf`);
}
