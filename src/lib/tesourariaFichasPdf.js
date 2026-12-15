import {
  criarDocFicha,
  cabecalhoTesouraria,
  finalizarTesouraria,
  secaoTesouraria,
  campos2Ficha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasTesouraria,
  dataFicha,
  kzFicha,
} from "@/lib/fichaTesourariaPdf";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function kz(v) {
  return kzFicha(v);
}

function nomeConta(c) {
  return [c?.nome || c?.descricao || c?.banco_nome || "Conta", c?.banco_nome && c?.nome ? c.banco_nome : null]
    .filter(Boolean)
    .join(" · ");
}

function saldoConta(c) {
  return Number(c?.saldo_atual ?? c?.saldo ?? c?.saldo_disponivel ?? 0) || 0;
}

function linhaDocumento(m) {
  return m?.referencia || m?.numero || (m?.id ? `#${m.id}` : "—");
}

function metodoLabel(m) {
  const mapa = {
    dinheiro: "Numerário / Caixa",
    transferencia: "Transferência Bancária",
    ordem_saida: "Ordem de Saída",
    deposito: "Depósito",
    multicaixa: "Multicaixa",
    referencia: "Referência",
    cheque: "Cheque",
    tpa: "TPA",
  };
  return mapa[m] || m || "—";
}

// 01. Contas Bancárias & Posição Diária de Caixa (Boletim Diário).
export async function gerarPosicaoTesourariaPdf({ contas = [], movimentos = [], empresa = {} } = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const hoje = new Date();
  const hojeISO = hoje.toLocaleDateString("pt-PT");
  const movHoje = (Array.isArray(movimentos) ? movimentos : []).filter((m) => {
    const d = String(m.data_movimento || m.data || "").slice(0, 10);
    return d && d === new Date().toISOString().slice(0, 10);
  });

  let y = cabecalhoTesouraria(doc, empresa, {
    submenu: "Submenu 01/06",
    codigo: `KSCP-TES-F01/${ano}`,
    titulo: "01. Contas Bancárias & Posição Diária de Caixa",
    subtitulo: "Mapa consolidado de liquidez imediata, saldos bancários e disponibilidades em caixa físico (KSCP).",
  });

  y = secaoTesouraria(doc, 1, "Identificação do Boletim Diário", y);
  y = campos2Ficha(
    doc,
    [
      [["N.º Boletim", `TES-POS-${ano}-${String(Math.floor(Math.random() * 9000) + 1000)}`], ["Data de Referência", hojeISO]],
      [["Moeda Base", "Kwanza (AOA / Kz)"], ["Estado", "Conferido"]],
    ],
    y
  );

  y = secaoTesouraria(doc, 2, "Posição Consolidada de Contas Bancárias e Caixa Físico", y);
  const lista = Array.isArray(contas) ? contas : [];
  const linhas = lista.map((c) => {
    const saldoAtual = saldoConta(c);
    const movs = movHoje.filter((m) => String(m.conta_bancaria_id) === String(c.id));
    const entradas = movs.filter((m) => m.tipo === "entrada").reduce((s, m) => s + Number(m.valor || 0), 0);
    const saidas = movs.filter((m) => m.tipo === "saida").reduce((s, m) => s + Number(m.valor || 0), 0);
    return [
      nomeConta(c),
      [c.banco_nome, c.iban || c.numero_conta].filter(Boolean).join(" • ") || "—",
      kz(saldoAtual - entradas + saidas),
      kz(entradas),
      kz(saidas),
      kz(saldoAtual),
    ];
  });
  const totais = lista.reduce(
    (s, c) => {
      const saldoAtual = saldoConta(c);
      const movs = movHoje.filter((m) => String(m.conta_bancaria_id) === String(c.id));
      const entradas = movs.filter((m) => m.tipo === "entrada").reduce((a, m) => a + Number(m.valor || 0), 0);
      const saidas = movs.filter((m) => m.tipo === "saida").reduce((a, m) => a + Number(m.valor || 0), 0);
      return {
        anterior: s.anterior + (saldoAtual - entradas + saidas),
        entradas: s.entradas + entradas,
        saidas: s.saidas + saidas,
        saldo: s.saldo + saldoAtual,
      };
    },
    { anterior: 0, entradas: 0, saidas: 0, saldo: 0 }
  );
  const body = linhas.length
    ? [
        ...linhas,
        ["TOTAL DISPONÍVEL CONSOLIDADO (CAIXA + BANCOS)", "", kz(totais.anterior), kz(totais.entradas), kz(totais.saidas), kz(totais.saldo)],
      ]
    : [["Sem contas registadas.", "—", "—", "—", "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Conta / Cofre", "Instituição / IBAN", "Saldo Anterior (Kz)", "Entradas Dia (Kz)", "Saídas Dia (Kz)", "Saldo Disponível (Kz)"],
    body,
    fontSize: 6.8,
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { cellWidth: 46 },
      2: { cellWidth: 24, halign: "right" },
      3: { cellWidth: 22, halign: "right" },
      4: { cellWidth: 22, halign: "right" },
      5: { cellWidth: 26, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.row.index === body.length - 1 && linhas.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = secaoTesouraria(doc, 3, "Valores Cativos, Cheques em Trânsito e Observações de Liquidez", y);
  const pendentes = movHoje.filter((m) => m.estado === "pendente" || m.conciliado === false);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Descrição do Movimento Pendente", "Conta Bancária", "Montante (Kz)", "Estado"],
    body: pendentes.length
      ? pendentes.slice(0, 15).map((m) => [m.descricao || m.categoria || "—", m.conta_nome || "—", kz(m.valor), m.estado || "Pendente"])
      : [["Sem valores cativos ou movimentos pendentes registados.", "—", kz(0), "—"]],
    columnStyles: { 2: { cellWidth: 28, halign: "right" }, 3: { cellWidth: 26, halign: "center" } },
  });
  y = caixaTextoFicha(
    doc,
    "Nota de Controlo: Boletim fechado diariamente pela Tesouraria (KSCP) e submetido à Gerência Geral para validação de liquidez e autorizações de pagamento do dia seguinte.",
    y
  );

  assinaturasTesouraria(doc, y + 2, { elaboracao: "Tesouraria (KSCP)" });
  finalizarTesouraria(doc, empresa);
  doc.save(`Ficha_Tesouraria_F01_Posicao_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// 02. Registo de Recebimentos & Baixa Bancária.
export async function gerarRecebimentoTesourariaPdf(mov = {}, empresa = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const m = mov || {};
  const numero = m.referencia || m.numero || `REC-TES-${ano}-${String(m.id || "000").padStart(4, "0")}`;

  let y = cabecalhoTesouraria(doc, empresa, {
    submenu: "Submenu 02/06",
    codigo: `KSCP-TES-F02/${ano}`,
    titulo: "02. Registo de Recebimentos & Baixa Bancária",
    subtitulo: "Comprovativo interno de entrada de fundos e liquidação de títulos no Módulo Comercial.",
  });

  y = secaoTesouraria(doc, 1, "Dados do Recebimento e Entidade Pagadora", y);
  y = campos2Ficha(
    doc,
    [
      [["N.º Recibo Interno", numero], ["Data Crédito Bancário", dataFicha(m.data_movimento || m.data)]],
      [["Meio de Pagamento", metodoLabel(m.metodo_pagamento || m.metodo)], ["Banco Destino / Conta", m.conta_nome || m.conta || "—"]],
      [["Entidade Cliente", m.cliente_nome || m.entidade || m.descricao || "—"], ["Categoria / Origem", m.categoria || "—"]],
      [["Ref.ª Borderô / Talão", m.referencia || "—"], ["Estado", m.estado || "Confirmado"]],
    ],
    y
  );

  y = secaoTesouraria(doc, 2, "Documentos Comerciais Liquidados (Integração Módulo Comercial)", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Documento Comercial", "Natureza do Recebimento", "Valor Total Doc. (Kz)", "Valor Recebido (Kz)", "Saldo Remanescente (Kz)"],
    body: [
      [
        m.documento || m.fatura_numero || m.referencia || "—",
        m.descricao || m.categoria || "Recebimento",
        kz(m.valor_documento ?? m.valor),
        kz(m.valor),
        kz(Math.max(0, Number(m.valor_documento ?? m.valor) - Number(m.valor || 0))),
      ],
    ],
    columnStyles: { 0: { fontStyle: "bold" }, 2: { halign: "right", cellWidth: 30 }, 3: { halign: "right", cellWidth: 30, fontStyle: "bold" }, 4: { halign: "right", cellWidth: 32 } },
  });

  y = secaoTesouraria(doc, 3, "Efeitos Automáticos no Sistema KAMGEST 1.0", y);
  y = caixaTextoFicha(
    doc,
    `Validação Documental: o recebimento de ${kz(m.valor)} foi registado na conta ${m.conta_nome || "destino"} e baixado no saldo do documento comercial. Cópia do comprovativo bancário deve ser anexada digitalmente ao registo no KAMGEST 1.0 e arquivada na Pasta de Tesouraria (Gaveta 02).`,
    y
  );

  assinaturasTesouraria(doc, y + 2, { elaboracao: "Tesouraria (KSCP)", conferencia: "Área Comercial" });
  finalizarTesouraria(doc, empresa);
  doc.save(`Ficha_Tesouraria_F02_Recebimento_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}

// 03. Ordem de Pagamento & Liquidação (OPG).
export async function gerarOrdemPagamentoPdf(mov = {}, empresa = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const m = mov || {};
  const numero = m.referencia || m.numero || `OPG-${ano}-${String(m.id || "000").padStart(4, "0")}`;
  const valor = Number(m.valor || 0);

  let y = cabecalhoTesouraria(doc, empresa, {
    submenu: "Submenu 03/06",
    codigo: `KSCP-TES-F03/${ano}`,
    titulo: "03. Ordem de Pagamento & Liquidação (OPG)",
    subtitulo: "Autorização formal de saída de fundos para fornecedores, salários e obrigações operacionais.",
  });

  y = secaoTesouraria(doc, 1, "Identificação da Ordem de Pagamento", y);
  y = campos2Ficha(
    doc,
    [
      [["N.º Ordem Pagamento", numero], ["Data Emissão", dataFicha(m.data_movimento || m.data)]],
      [["Centro de Custo / Unidade", m.unidade_negocio || m.unidade || m.centro_custo || "KSCP"], ["Prioridade", m.prioridade || "Normal"]],
      [["Beneficiário / Fornecedor", m.fornecedor_nome || m.entidade || m.descricao || "—"], ["Categoria", m.categoria || "—"]],
      [["Conta Bancária de Origem", m.conta_nome || "—"], ["Método de Liquidação", metodoLabel(m.metodo_pagamento || m.metodo)]],
    ],
    y
  );

  y = secaoTesouraria(doc, 2, "Discriminação dos Documentos a Liquidar", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Doc. Origem", "Descrição da Despesa", "Valor Bruto (Kz)", "Retenção na Fonte", "Líquido a Pagar (Kz)"],
    body: [
      [m.documento || m.referencia || "—", m.descricao || m.categoria || "—", kz(valor), kz(m.retencao || 0), kz(valor - Number(m.retencao || 0))],
      ["TOTAL AUTORIZADO PARA PAGAMENTO", "", kz(valor), kz(m.retencao || 0), kz(valor - Number(m.retencao || 0))],
    ],
    columnStyles: { 0: { cellWidth: 34, fontStyle: "bold" }, 2: { cellWidth: 26, halign: "right" }, 3: { cellWidth: 26, halign: "right" }, 4: { cellWidth: 28, halign: "right", fontStyle: "bold" } },
    didParseCell: (data) => {
      if (data.row.index === 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = secaoTesouraria(doc, 3, "Execução Bancária e Conferência", y);
  y = campos2Ficha(
    doc,
    [
      [["Conta Debitada", m.conta_nome || "—"], ["Forma de Liquidação", metodoLabel(m.metodo_pagamento || m.metodo)]],
      [["Data Execução", dataFicha(m.data_pagamento || m.data_movimento || m.data)], ["Estado", m.estado || "Pendente"]],
    ],
    y
  );
  y = caixaTextoFicha(
    doc,
    "Regra de Controlo Interno: Nenhuma Ordem de Pagamento (OPG) superior a 50.000,00 Kz pode ser executada sem a assinatura prévia da Gerência Geral e a respetiva Ordem de Compra conferida.",
    y
  );

  assinaturasTesouraria(doc, y + 2, { elaboracao: "Tesouraria (KSCP)", conferencia: "Finanças" });
  finalizarTesouraria(doc, empresa);
  doc.save(`Ficha_Tesouraria_F03_OPG_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}

// 04. Reconciliação Bancária Mensal.
export async function gerarReconciliacaoBancariaPdf({ contas = [], movimentos = [], empresa = {} } = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const agora = new Date();
  const ref = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
  const conta = (Array.isArray(contas) && contas[0]) || {};

  let y = cabecalhoTesouraria(doc, empresa, {
    submenu: "Submenu 04/06",
    codigo: `KSCP-TES-F04/${ano}`,
    titulo: "04. Reconciliação Bancária Mensal",
    subtitulo: "Conferência analítica entre o extrato bancário oficial e os registos contabilísticos do KAMGEST 1.0.",
  });

  y = secaoTesouraria(doc, 1, "Dados da Conta e Período Conciliado", y);
  y = campos2Ficha(
    doc,
    [
      [["Instituição Bancária", conta.banco_nome || "—"], ["Conta / IBAN", [conta.iban, conta.numero_conta].filter(Boolean).join(" • ") || "—"]],
      [["Mês de Referência", `${MESES[ref.getMonth()]} de ${ref.getFullYear()}`], ["Estado", "Em conferência"]],
    ],
    y
  );

  const saldoAtual = saldoConta(conta);
  y = secaoTesouraria(doc, 2, "Apuramento de Saldos e Partidas de Reconciliação", y);
  const pendentes = (Array.isArray(movimentos) ? movimentos : []).filter(
    (m) => m.conciliado === false || m.estado === "pendente"
  );
  const totalPend = pendentes.reduce((s, m) => s + Number(m.valor || 0), 0);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Descrição da Rubrica de Reconciliação", "Montante (Kz)"],
    body: [
      ["A. Saldo Final conforme Extrato Bancário Oficial", kz(saldoAtual)],
      ["(+) Créditos registados no KAMGEST ainda não refletidos no extrato", kz(0)],
      ["(-) Ordens de Pagamento emitidas e não debitadas pelo banco", kz(-totalPend)],
      ["B. SALDO BANCÁRIO AJUSTADO (= SALDO CONTABILÍSTICO KAMGEST 1.0)", kz(saldoAtual)],
    ],
    columnStyles: { 0: { fontStyle: "bold" }, 1: { cellWidth: 50, halign: "right", fontStyle: "bold" } },
    didParseCell: (data) => {
      if (data.row.index === 3) data.cell.styles.fillColor = [235, 235, 235];
    },
  });

  y = secaoTesouraria(doc, 3, "Detalhe de Itens em Trânsito / Movimentos a Conciliar", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Ref.ª Documento", "Descrição do Movimento", "Valor (Kz)", "Situação"],
    body: pendentes.length
      ? pendentes.slice(0, 20).map((m) => [
          dataFicha(m.data_movimento || m.data),
          linhaDocumento(m),
          m.descricao || m.categoria || "—",
          kz(m.valor),
          "A compensar",
        ])
      : [["—", "—", "Sem itens em trânsito registados.", kz(0), "—"]],
    columnStyles: { 0: { cellWidth: 22, halign: "center" }, 1: { cellWidth: 30 }, 3: { cellWidth: 28, halign: "right" }, 4: { cellWidth: 28 } },
  });
  y = caixaTextoFicha(
    doc,
    "Prazo de Fecho: A reconciliação bancária de todas as contas do Grupo Kamatambu deve ser encerrada até ao 5.º dia útil do mês seguinte e arquivada junto ao extrato original.",
    y
  );

  assinaturasTesouraria(doc, y + 2, { elaboracao: "Tesouraria (KSCP)", conferencia: "Contabilidade / Finanças" });
  finalizarTesouraria(doc, empresa);
  doc.save(`Ficha_Tesouraria_F04_Reconciliacao_${ano}.pdf`);
}

// 05. Fundo Fixo de Caixa & Despesas Miúdas.
export async function gerarFundoCaixaPdf(movimentos = [], empresa = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const agora = new Date();
  const primeiro = new Date(agora.getFullYear(), agora.getMonth(), 1).toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" });
  const hoje = agora.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" });

  // Despesas pagas em numerário / caixa.
  const cx = (Array.isArray(movimentos) ? movimentos : []).filter(
    (m) => m.tipo === "saida" && m.estado !== "anulado" && (m.metodo_pagamento === "dinheiro" || /caixa/i.test(String(m.conta_nome || m.conta || "")))
  );
  const total = cx.reduce((s, m) => s + Number(m.valor || 0), 0);
  const fundo = Number(empresa.fundo_caixa || 150000);

  let y = cabecalhoTesouraria(doc, empresa, {
    submenu: "Submenu 05/06",
    codigo: `KSCP-TES-F05/${ano}`,
    titulo: "05. Fundo Fixo de Caixa & Despesas Miúdas",
    subtitulo: "Folha de prestação de contas e pedido de reposição do fundo de maneio operacional.",
  });

  y = secaoTesouraria(doc, 1, "Parâmetros do Fundo Fixo de Caixa", y);
  y = campos2Ficha(
    doc,
    [
      [["Fundo Autorizado", kz(fundo)], ["Responsável pela Guarda", empresa.responsavel_caixa || "Administração KSCP"]],
      [["Período de Prestação", `${primeiro} a ${hoje}`], ["Limite por Despesa", kz(empresa.limite_despesa_caixa || 25000)]],
    ],
    y
  );

  y = secaoTesouraria(doc, 2, "Relação de Despesas Pagas por Caixa (Com Comprovativos Anexos)", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "N.º Fatura / Recibo", "Fornecedor / Descrição da Despesa", "Unidade", "Valor (Kz)"],
    body: cx.length
      ? [
          ...cx.slice(0, 25).map((m) => [
            dataFicha(m.data_movimento || m.data),
            m.referencia || linhaDocumento(m),
            m.descricao || m.categoria || "—",
            m.unidade_negocio || m.unidade || "KSCP",
            kz(m.valor),
          ]),
          ["TOTAL DE DESPESAS COMPROVADAS A REPOR", "", "", "", kz(total)],
        ]
      : [["—", "—", "Sem despesas de caixa no período.", "—", kz(0)]],
    columnStyles: { 0: { cellWidth: 22, halign: "center" }, 1: { cellWidth: 30 }, 3: { cellWidth: 20, halign: "center" }, 4: { cellWidth: 28, halign: "right", fontStyle: "bold" } },
    didParseCell: (data) => {
      if (cx.length && data.row.index === Math.min(cx.length, 25)) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = secaoTesouraria(doc, 3, "Resumo de Conferência Física do Cofre", y);
  y = campos2Ficha(
    doc,
    [
      [["Valor Fixo do Fundo", kz(fundo)], ["(-) Vales / Faturas Anexas", kz(total)]],
      [["(=) Numerário Físico em Cofre", kz(fundo - total)], ["Diferença / Quebra", kz(0)]],
    ],
    y
  );
  y = caixaTextoFicha(
    doc,
    "Norma Interna: É proibida a realização de despesas sem fatura fiscal válida com o NIF do Grupo Kamatambu (5001191497) ou vale de caixa previamente assinado pela Gerência Geral.",
    y
  );

  assinaturasTesouraria(doc, y + 2, { elaboracao: "Fiel de Caixa", conferencia: "Tesouraria" });
  finalizarTesouraria(doc, empresa);
  doc.save(`Ficha_Tesouraria_F05_Fundo_Caixa_${ano}.pdf`);
}

// 06. Mapa de Fluxo de Caixa (Projeção 120 Dias).
export async function gerarFluxoCaixaPdf({ faturas = [], contas = [], empresa = {} } = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const agora = new Date();
  const saldoInicial = (Array.isArray(contas) ? contas : []).reduce((s, c) => s + saldoConta(c), 0);

  const meses = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(agora.getFullYear(), agora.getMonth() + i, 1);
    meses.push({ ano: d.getFullYear(), mes: d.getMonth(), label: `${MESES[d.getMonth()]} ${d.getFullYear()}` });
  }
  const abertas = (Array.isArray(faturas) ? faturas : []).filter(
    (f) => !["paga", "cancelada"].includes(f.estado)
  );
  const recebPorMes = meses.map((mm) =>
    abertas
      .filter((f) => {
        const base = f.data_vencimento || f.data_emissao;
        if (!base) return false;
        const d = new Date(base);
        return !isNaN(d.getTime()) && d.getFullYear() === mm.ano && d.getMonth() === mm.mes;
      })
      .reduce((s, f) => s + Math.max(0, Number(f.total || f.valor || 0) - Number(f.valor_pago || 0)), 0)
  );
  const totalAReceber = abertas.reduce(
    (s, f) => s + Math.max(0, Number(f.total || f.valor || 0) - Number(f.valor_pago || 0)),
    0
  );

  let saldo = saldoInicial;
  const rows = [];
  rows.push(["Saldo Inicial Disponível", ...meses.map(() => "—")]);
  saldoInicial !== 0 && (rows[0][1] = kz(saldoInicial));
  const recebRow = ["(+) Recebimentos Previstos de Faturas em Aberto", ...recebPorMes.map((v) => kz(v))];
  rows.push(recebRow);
  rows.push(["(-) Saídas Previstas (Folha, Fornecedores e Fixos)", ...meses.map(() => "—")]);
  const saldoFinal = meses.map((_, i) => {
    saldo = (i === 0 ? saldoInicial : saldo) + recebPorMes[i];
    return saldo;
  });
  rows.push(["SALDO FINAL PROJETADO", ...saldoFinal.map((v) => kz(v))]);

  let y = cabecalhoTesouraria(doc, empresa, {
    submenu: "Submenu 06/06",
    codigo: `KSCP-TES-F06/${ano}`,
    titulo: "06. Mapa de Fluxo de Caixa (Projeção 120 Dias)",
    subtitulo: "Previsão de liquidez considerando o ciclo médio de recebimento de entidades públicas (4 meses).",
  });

  y = secaoTesouraria(doc, 1, "Horizonte de Projeção Financeira", y);
  y = campos2Ficha(
    doc,
    [
      [["Data Base", agora.toLocaleDateString("pt-PT")], ["Horizonte", `${meses[0].label} a ${meses[3].label} (120 Dias)`]],
      [["Saldo Inicial Caixa+Bancos", kz(saldoInicial)], ["Total a Receber (Faturas em Aberto)", kz(totalAReceber)]],
    ],
    y
  );

  y = secaoTesouraria(doc, 2, "Projeção Mensal de Entradas e Saídas (Valores em Kwanza)", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Rubrica de Fluxo de Caixa", ...meses.map((m) => m.label)],
    body: rows,
    fontSize: 6.8,
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 46 },
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
    didParseCell: (data) => {
      if (data.row.index === rows.length - 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });
  y = caixaTextoFicha(
    doc,
    "Análise Preventiva: O equilíbrio de tesouraria durante o ciclo de 120 dias dos contratos públicos depende da cobrança rigorosa de sinais de 50%–60% nas novas adjudicações e do acompanhamento semanal das faturas protocoladas.",
    y
  );

  assinaturasTesouraria(doc, y + 2, { elaboracao: "Tesouraria (KSCP)", conferencia: "Direção Financeira" });
  finalizarTesouraria(doc, empresa);
  doc.save(`Ficha_Tesouraria_F06_Fluxo_Caixa_${ano}.pdf`);
}
