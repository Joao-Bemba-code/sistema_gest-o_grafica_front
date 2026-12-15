import {
  criarDocFicha,
  cabecalhoFinancas,
  finalizarFinancas,
  secaoFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  notaFinancas,
  dataFicha,
  kzFicha,
} from "@/lib/fichaFinancasPdf";

const ANO = () => new Date().getFullYear();

function kz(v) {
  return kzFicha(v);
}

function centrosCusto() {
  return [
    ["CC-00 (KSCP)", "Serviços Centrais Partilhados (Gerência, RH, Finanças, Tesouraria, MKT)", "Gabriel Mbangui", "Centro de Suporte / Rateio Geral"],
    ["CC-01 (UN-01)", "Unidade 01 — Oficina de Artes Gráficas e Produção", "Lucas Rodrigues", "Centro de Resultados (Receita/Custo)"],
    ["CC-02 (UN-02)", "Unidade 02 — Academia de Formação Profissional", "Costa Rodrigues", "Centro de Resultados (Receita/Custo)"],
    ["CC-03 (UN-03)", "Unidade 03 — Ateliê Tecnológico e Sistemas (KAMGEST)", "Gabriel Mbangui", "Centro de Resultados (Receita/Custo)"],
    ["CC-04 (UN-04)", "Unidade 04 — Expansão Comercial e Projetos Institucionais", "Gerência / Comercial", "Centro de Resultados (Receita/Custo)"],
  ];
}

function assinaturasFinancas(doc, y, { elaboracao = "Contabilidade / Finanças", conferencia = "Controlo de Gestão" } = {}) {
  return assinaturasFicha(doc, y, [
    { nome: elaboracao, papel: "Elaboração / Técnico" },
    { nome: conferencia, papel: "Conferência / Chefia" },
    { nome: "Gabriel Mbangui (Gerente Geral)", papel: "Homologação / Gerência Geral" },
  ]);
}

// 01. Plano de Contas & Centros de Custo por Unidade
export async function gerarPlanoContasPdf(empresa = {}) {
  const doc = criarDocFicha();
  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Submenu 01/06",
    codigo: `KSCP-FIN-F01/${ANO()}`,
    titulo: "01. Plano de Contas & Centros de Custo por Unidade",
    subtitulo: "Estrutura analítica de imputação contabilística do Grupo Kamatambu (PGC Angola).",
  });

  y = secaoFicha(doc, 1, "Estrutura Oficial de Centros de Custo", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Código CC", "Unidade / Estrutura Organizacional", "Coordenação", "Natureza Contabilística"],
    body: centrosCusto(),
    columnStyles: { 0: { cellWidth: 24, fontStyle: "bold" }, 2: { cellWidth: 32 }, 3: { cellWidth: 44 } },
  });

  y = secaoFicha(doc, 2, "Principais Rubricas do Plano de Contas Analítico (PGC)", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Conta PGC", "Designação da Conta", "Tipo", "Regra de Imputação"],
    body: [
      ["61.1 / 61.2", "Vendas de Produtos Gráficos (UN-01) e Prestações de Serviços (UN-02/03/04)", "Proveito", "Directa por Fatura Certificada"],
      ["71.1 / 71.2", "Custo das Matérias-Primas Consumidas (Papel, Tintas, Chapas, Acabamento)", "Custo Directo", "Automática via Guia Saída Stock / OP"],
      ["72.1 / 72.2", "Remunerações do Pessoal, Subsídios (Transporte/Alimentação) e Encargos INSS", "Custo Fixo", "Directa por Unidade + Rateio KSCP"],
      ["75.2", "Fornecimentos e Serviços Externos (Energia, Água, Comunicações, Marketing)", "Custo Operacional", "Imputação por Centro de Custo"],
    ],
    columnStyles: { 0: { cellWidth: 22, fontStyle: "bold" }, 2: { cellWidth: 26, halign: "center" }, 3: { cellWidth: 44 } },
  });

  y = notaFinancas(
    doc,
    "Parametrização KAMGEST 1.0: Todo lançamento financeiro, requisição de compra ou fatura exige a seleção obrigatória de um Centro de Custo (CC-00 a CC-04) para apuramento exato da rentabilidade individual de cada unidade.",
    y
  );
  assinaturasFinancas(doc, y + 2, { elaboracao: "Contabilidade / Finanças", conferencia: "Controlo de Gestão" });

  finalizarFinancas(doc, empresa);
  doc.save("Ficha_Financas_F01_Plano_Contas.pdf");
}

function diasAte(data, hoje) {
  if (!data) return 0;
  const d = new Date(data);
  if (isNaN(d.getTime())) return 0;
  return Math.max(0, Math.floor((hoje - d) / 86400000));
}

// 02. Contas a Receber & Antiguidade de Saldos
export async function gerarContasReceberPdf(faturas = [], empresa = {}) {
  const doc = criarDocFicha();
  const hoje = new Date();
  const abertas = (Array.isArray(faturas) ? faturas : [])
    .filter((f) => !["cancelada", "paga"].includes(f.estado))
    .map((f) => {
      const total = Number(f.total || f.valor) || 0;
      const pago = Number(f.valor_pago) || 0;
      return { ...f, _saldo: Math.max(0, total - pago) };
    })
    .filter((f) => f._saldo > 0.005);

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Submenu 02/06",
    codigo: `KSCP-FIN-F02/${ANO()}`,
    titulo: "02. Contas a Receber & Antiguidade de Saldos",
    subtitulo: "Análise analítica da carteira pública por prazos de vencimento (Ciclo Institucional de 120 Dias).",
  });

  y = secaoFicha(doc, 1, `Resumo da Carteira por Escalões de Antiguidade (Data Base: ${dataFicha(hoje)})`, y);
  const porCliente = new Map();
  for (const f of abertas) {
    const nome = f.cliente?.nome || f.cliente?.empresa || "—";
    const atual = porCliente.get(nome) || { nome, b0: 0, b30: 0, b60: 0, b90: 0, b120: 0, total: 0 };
    const dias = diasAte(f.data_emissao || f.data || f.createdAt, hoje);
    if (dias <= 30) atual.b0 += f._saldo;
    else if (dias <= 60) atual.b30 += f._saldo;
    else if (dias <= 90) atual.b60 += f._saldo;
    else if (dias <= 120) atual.b90 += f._saldo;
    else atual.b120 += f._saldo;
    atual.total += f._saldo;
    porCliente.set(nome, atual);
  }
  const linhas = [...porCliente.values()].sort((a, b) => b.total - a.total);
  const tot = linhas.reduce(
    (s, l) => ({
      b0: s.b0 + l.b0,
      b30: s.b30 + l.b30,
      b60: s.b60 + l.b60,
      b90: s.b90 + l.b90,
      b120: s.b120 + l.b120,
      total: s.total + l.total,
    }),
    { b0: 0, b30: 0, b60: 0, b90: 0, b120: 0, total: 0 }
  );
  const body = linhas.length
    ? [
        ...linhas.map((l) => [
          l.nome,
          kz(l.b0),
          kz(l.b30),
          kz(l.b60),
          kz(l.b90),
          kz(l.b120),
          kz(l.total),
        ]),
        ["TOTAL CONTAS A RECEBER", kz(tot.b0), kz(tot.b30), kz(tot.b60), kz(tot.b90), kz(tot.b120), kz(tot.total)],
      ]
    : [["Sem contas em aberto.", "—", "—", "—", "—", "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Entidade Pública / Cliente", "0–30 Dias (Kz)", "31–60 Dias (Kz)", "61–90 Dias (Kz)", "91–120 Dias (Kz)", "> 120 Dias (Atraso)", "Total em Aberto (Kz)"],
    body,
    fontSize: 6.6,
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { halign: "right", cellWidth: 23 },
      2: { halign: "right", cellWidth: 23 },
      3: { halign: "right", cellWidth: 23 },
      4: { halign: "right", cellWidth: 23 },
      5: { halign: "right", cellWidth: 24 },
      6: { halign: "right", cellWidth: 26, fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.row.index === body.length - 1 && linhas.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = secaoFicha(doc, 2, "Políticas de Crédito e Bloqueio Automático", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Regra Operacional", "Critério Aplicado no KAMGEST 1.0"],
    body: [
      ["Prazo Médio Institucional", "120 dias (4 meses) contados a partir da Data de Protocolo carimbada na instituição."],
      ["Plafond Máximo por Operação", "1.500.000,00 Kz por adjudicação (valores superiores exigem aprovação expressa da Gerência Geral)."],
      ["Alerta de Cobrança / Bloqueio", "Saldos > 120 dias disparam carta de cobrança institucional; saldos > 150 dias bloqueiam novas propostas a crédito."],
    ],
    columnStyles: { 0: { cellWidth: 48, fontStyle: "bold" } },
  });
  assinaturasFinancas(doc, y + 2, { elaboracao: "Analista Financeiro", conferencia: "Área Comercial" });

  finalizarFinancas(doc, empresa);
  doc.save(`Ficha_Financas_F02_Contas_Receber_${new Date().toISOString().split("T")[0]}.pdf`);
}

// 03. Contas a Pagar & Obrigações Contratuais
export async function gerarContasPagarPdf(movimentos = [], empresa = {}) {
  const doc = criarDocFicha();
  const saidas = (Array.isArray(movimentos) ? movimentos : []).filter(
    (m) => m.tipo === "saida" && m.estado !== "anulado"
  );
  const total = saidas.reduce((s, m) => s + Number(m.valor || 0), 0);

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Submenu 03/06",
    codigo: `KSCP-FIN-F03/${ANO()}`,
    titulo: "03. Contas a Pagar & Obrigações Contratuais",
    subtitulo: "Controlo de faturas de fornecedores, contratos fixos e liberação para pagamento na Tesouraria.",
  });

  y = secaoFicha(doc, 1, "Mapa de Compromissos a Pagar por Vencimento", y);
  const body = saidas.length
    ? [
        ...saidas.map((m) => [
          m.entidade || m.fornecedor || m.descricao || "—",
          m.referencia || "—",
          m.unidade_negocio || m.unidade || m.centro_custo || "—",
          dataFicha(m.data_vencimento || m.data_movimento || m.data),
          kz(m.valor),
          m.estado ? String(m.estado).replace(/_/g, " ") : "Pendente",
        ]),
        ["TOTAL DE OBRIGAÇÕES A PAGAR NO PERÍODO", "", "", "", kz(total), ""],
      ]
    : [["Sem obrigações registadas.", "—", "—", "—", kz(0), "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Fornecedor / Credor", "Ref.ª Fatura / Contrato", "Unidade", "Vencimento", "Valor a Pagar (Kz)", "Situação"],
    body,
    fontSize: 6.8,
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { cellWidth: 34 },
      2: { cellWidth: 20, halign: "center" },
      3: { cellWidth: 22, halign: "center" },
      4: { cellWidth: 30, halign: "right", fontStyle: "bold" },
      5: { cellWidth: 26 },
    },
    didParseCell: (data) => {
      if (data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = notaFinancas(
    doc,
    "Fluxo de Validação: O Módulo de Finanças valida a conformidade fiscal da fatura do fornecedor e a receção física no Módulo de Compras antes de encaminhar o título para emissão de Ordem de Pagamento (OPG) na Tesouraria.",
    y
  );
  assinaturasFinancas(doc, y + 2, { elaboracao: "Contabilidade / Finanças", conferencia: "Compras & Património" });

  finalizarFinancas(doc, empresa);
  doc.save(`Ficha_Financas_F03_Contas_Pagar_${new Date().toISOString().split("T")[0]}.pdf`);
}

// 04. Apuramento Fiscal & Retenções (AGT / INSS)
export async function gerarApuramentoFiscalPdf(faturas = [], empresa = {}) {
  const doc = criarDocFicha();
  const ivaApurado = (Array.isArray(faturas) ? faturas : [])
    .filter((f) => f.estado !== "cancelada")
    .reduce((s, f) => s + Number(f.valor_iva || 0), 0);

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Submenu 04/06",
    codigo: `KSCP-FIN-F04/${ANO()}`,
    titulo: "04. Apuramento Fiscal & Retenções (AGT / INSS)",
    subtitulo: "Mapa mensal consolidado de obrigações fiscais e parafiscais para liquidação nos portais oficiais.",
  });

  y = secaoFicha(doc, 1, `Resumo de Impostos e Contribuições Apuradas (Competência: ${dataFicha(new Date())})`, y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Tributo / Encargo Legal", "Base de Incidência / Referência", "Portal / Entidade", "Data Limite", "Valor Apurado (Kz)"],
    body: [
      ["IVA — Imposto sobre o Valor Acrescentado", "Apuramento mensal de faturas emitidas no sistema", "Portal Contribuinte (AGT)", "Último dia útil do mês", kz(ivaApurado)],
      ["IRT — Imposto sobre Rendimentos do Trabalho", "Retenção folha salarial mensal (SGRH)", "Portal Contribuinte (AGT)", "Até dia 10", "—"],
      ["INSS — Segurança Social (8% Entidade + 3% Trab.)", "Folha de remunerações registada no SGRH", "Portal INSS Angola", "Até dia 10", "—"],
      ["Retenção na Fonte (6,5% Serviços)", "Serviços prestados por terceiros sujeitos a retenção", "Portal Contribuinte (AGT)", "Último dia útil do mês", "—"],
      ["TOTAL DE OBRIGAÇÕES FISCAIS E PARAFISCAIS DO PERÍODO", "", "", "", kz(ivaApurado)],
    ],
    fontSize: 6.8,
    columnStyles: {
      0: { cellWidth: 46, fontStyle: "bold" },
      2: { cellWidth: 30 },
      3: { cellWidth: 26, halign: "center" },
      4: { cellWidth: 30, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.row.index === 4) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = notaFinancas(
    doc,
    "Conformidade Regulatória: Os comprovativos de liquidação (DUC / Referência de Pagamento) devem ser anexados ao registo no KAMGEST 1.0 e arquivados na pasta fiscal para manter a Certidão de Não Devedor (AGT e INSS) sempre atualizada para concursos públicos e ANPG.",
    y
  );
  assinaturasFinancas(doc, y + 2, { elaboracao: "Contabilidade / Fiscalidade", conferencia: "Recursos Humanos (SGRH)" });

  finalizarFinancas(doc, empresa);
  doc.save(`Ficha_Financas_F04_Apuramento_Fiscal_${new Date().toISOString().split("T")[0]}.pdf`);
}

// 05. Orçamento Anual & Desvios por Unidade
export async function gerarOrcamentoDesviosPdf(movimentos = [], empresa = {}) {
  const doc = criarDocFicha();
  const despesas = (Array.isArray(movimentos) ? movimentos : []).filter(
    (m) => m.tipo === "saida" && m.estado !== "anulado"
  );
  const porUnidade = new Map();
  for (const m of despesas) {
    const unidade = m.unidade_negocio || m.unidade || m.centro_custo || "KSCP / Operação";
    porUnidade.set(unidade, (porUnidade.get(unidade) || 0) + Number(m.valor || 0));
  }
  const linhas = [...porUnidade.entries()].sort((a, b) => b[1] - a[1]);
  const totalExec = linhas.reduce((s, [, v]) => s + v, 0);

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Submenu 05/06",
    codigo: `KSCP-FIN-F05/${ANO()}`,
    titulo: "05. Orçamento Anual & Desvios por Unidade",
    subtitulo: "Acompanhamento de execução orçamental (Previsto vs. Realizado) por unidade operacional.",
  });

  y = secaoFicha(doc, 1, `Execução Orçamental de Campanhas e Operação (${dataFicha(new Date())})`, y);
  const body = linhas.length
    ? [
        ...linhas.map(([unidade, valor]) => [unidade, "Despesas de operação registadas", "—", kz(valor), "—", "—"]),
        ["TOTAL ORÇAMENTO DE EXPANSÃO", "", "—", kz(totalExec), "—", "—"],
      ]
    : [["—", "Sem despesas registadas no período.", "—", kz(0), "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Unidade / Centro de Custo", "Rubrica Orçamental", "Orçamento Aprovado (Kz)", "Executado (Kz)", "Saldo Disponível (Kz)", "% Exec."],
    body,
    fontSize: 6.8,
    columnStyles: {
      0: { cellWidth: 40, fontStyle: "bold" },
      2: { cellWidth: 28, halign: "right" },
      3: { cellWidth: 28, halign: "right", fontStyle: "bold" },
      4: { cellWidth: 28, halign: "right" },
      5: { cellWidth: 16, halign: "center" },
    },
    didParseCell: (data) => {
      if (data.row.index === body.length - 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = notaFinancas(
    doc,
    "Controlo Orçamental: Qualquer despesa que exceda o teto orçamental aprovado da unidade bloqueia automaticamente a Requisição de Compra no KAMGEST 1.0 até reforço autorizado pela Gerência Geral. O orçamento aprovado por rubrica é definido pela Direção Financeira.",
    y
  );
  assinaturasFinancas(doc, y + 2, { elaboracao: "Controlo de Gestão", conferencia: "Direção Financeira" });

  finalizarFinancas(doc, empresa);
  doc.save(`Ficha_Financas_F05_Orcamento_Desvios_${new Date().toISOString().split("T")[0]}.pdf`);
}

// 06. Demonstração de Resultados por Unidade (DRE)
export async function gerarDrePdf(faturas = [], movimentos = [], empresa = {}) {
  const doc = criarDocFicha();
  const receitaBruta = (Array.isArray(faturas) ? faturas : [])
    .filter((f) => f.estado !== "cancelada")
    .reduce((s, f) => s + Number(f.total || f.valor || 0), 0);
  const custosDiretos = (Array.isArray(movimentos) ? movimentos : [])
    .filter((m) => m.tipo === "saida" && m.estado !== "anulado")
    .reduce((s, m) => s + Number(m.valor || 0), 0);
  const receitaLiquida = receitaBruta;
  const margemBruta = receitaLiquida - custosDiretos;
  const ebitda = margemBruta;

  let y = cabecalhoFinancas(doc, empresa, {
    submenu: "Submenu 06/06",
    codigo: `KSCP-FIN-F06/${ANO()}`,
    titulo: "06. Demonstração de Resultados por Unidade (DRE)",
    subtitulo: "Apuramento gerencial de receitas, custos diretos e margem líquida por unidade de negócio.",
  });

  y = secaoFicha(doc, 1, "Demonstrativo Consolidado (Valores em Kwanza — Mensal)", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Rubrica de Resultado", "Total Grupo (Kz)"],
    body: [
      ["1. Receita Operacional Bruta", kz(receitaBruta)],
      ["(-) Deduções e Impostos sobre Vendas", "—"],
      ["2. Receita Operacional Líquida", kz(receitaLiquida)],
      ["(-) Custos Diretos de Produção / Serviços (OP)", `-${kz(custosDiretos)}`],
      ["3. Margem Bruta de Contribuição", kz(margemBruta)],
      ["(-) Despesas com Pessoal e Rateio KSCP", "—"],
      ["4. RESULTADO OPERACIONAL LÍQUIDO (EBITDA)", kz(ebitda)],
    ],
    columnStyles: { 0: { fontStyle: "bold" }, 1: { halign: "right", cellWidth: 50, fontStyle: "bold" } },
    didParseCell: (data) => {
      if ([2, 4, 6].includes(data.row.index)) {
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = notaFinancas(
    doc,
    "Indicador Executivo: A DRE por unidade permite à Gerência Geral avaliar o ponto de equilíbrio individual de cada área (ex.: quórum mínimo na UN-02, margem de impressão B2 na UN-01 e recorrência SaaS na UN-03). Os valores por unidade dependem da classificação de cada lançamento no respetivo Centro de Custo.",
    y
  );
  assinaturasFinancas(doc, y + 2, { elaboracao: "Contabilidade / Finanças", conferencia: "Controlo de Gestão" });

  finalizarFinancas(doc, empresa);
  doc.save(`Ficha_Financas_F06_DRE_${new Date().toISOString().split("T")[0]}.pdf`);
}

// Caixa de texto simples usada nos anexos.
void caixaTextoFicha;
