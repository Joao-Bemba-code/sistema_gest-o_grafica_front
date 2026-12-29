import {
  criarDocModelo,
  prepararEmpresa,
  cabecalhoModelo,
  bandaSecao,
  campoRotulo,
  celulaPreta,
  grelhaCampos,
  tabelaPreta,
  blocoAssinaturas,
  finalizarModelo,
  CINZA_FUNDO,
} from "@/lib/fichaModeloComercialPdf";

// Modelo oficial UN03-COM-F03/2026 — Ficha de Orçamento Detalhado e Análise de
// Margem (Módulo Comercial). Reproduz a página 3 do modelo
// "Fichas_6_Submenus_Modulo_Comercial".

const OPCOES_PADRAO = {
  mostrarQtd: true,
  mostrarPrecoUnit: true,
  mostrarTotalItem: true,
};

function juntarOpcoes(opcoes) {
  return { ...OPCOES_PADRAO, ...(opcoes || {}) };
}

function estadoOrcamento(estado) {
  return String(estado || "Pendente").replace(/_/g, " ").toUpperCase();
}

// Número no formato angolano, sem o sufixo "Kz" (as células já têm "Kz" no cabeçalho).
function numKz(valor) {
  const n = Number(valor || 0);
  return n.toLocaleString("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pct(valor) {
  const n = Number(valor || 0);
  return `${n.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

export default async function gerarOrcamentoPdf(orcamento, empresa = {}, opcoesEntrada) {
  const opcoes = juntarOpcoes(opcoesEntrada);
  const doc = criarDocModelo();
  const org = await prepararEmpresa(empresa);
  const cli = orcamento.cliente || {};
  const itens = orcamento.itens || [];
  const servicos = orcamento.servicos || [];
  const modelo = "UN03-COM-F03/2026";
  const registo = orcamento.numero || (orcamento.id ? `ORC-${orcamento.id}` : "—");
  const estado = estadoOrcamento(orcamento.estado);

  let y = cabecalhoModelo(doc, org, {
    submenu: "03/06: Orçamento",
    modelo,
    registo,
    estado,
    titulo: "Ficha de Orçamento Detalhado e Análise de Margem",
    descricao:
      "Discriminação quantitativa de preços em Kwanzas (Kz), enquadramento fiscal e controlo interno de rentabilidade.",
  });

  // 1. Referência do orçamento
  y = bandaSecao(doc, 1, "Referência do Orçamento", y);
  const ivaPct = Number(orcamento.iva) || 0;
  const regime =
    orcamento.regime_fiscal ||
    orcamento.regimeFiscal ||
    (ivaPct > 0 ? `IVA (${ivaPct}%)` : "Regime Simplificado / Geral AGT");
  const propostaNum = orcamento.proposta?.numero || orcamento.proposta_numero || "—";
  const faixa = orcamento.faixa_operacional || orcamento.faixaOperacional || "—";
  y = grelhaCampos(
    doc,
    y,
    [
      [
        campoRotulo("N.º Orçamento:"),
        registo,
        campoRotulo("Proposta Vinculada:"),
        propostaNum,
      ],
      [
        campoRotulo("Entidade Cliente:"),
        cli.nome || cli.empresa || "—",
        campoRotulo("Regime Fiscal:"),
        regime,
      ],
      [
        campoRotulo("Faixa Operacional:"),
        faixa,
        campoRotulo("Estado Aprovação:"),
        celulaPreta(estado),
      ],
    ],
    { 0: { cellWidth: 36 }, 1: { cellWidth: 46 }, 2: { cellWidth: 38 }, 3: { cellWidth: "auto" } }
  );

  // 2. Mapa de quantidades e preços ao cliente
  y = bandaSecao(doc, 2, "Mapa de Quantidades e Preços ao Cliente", y);
  const cols = ["item", "desc", "unid"];
  if (opcoes.mostrarQtd) cols.push("qtd");
  if (opcoes.mostrarPrecoUnit) cols.push("preco");
  cols.push("total");
  const head = cols.map((c) => {
    if (c === "item") return "Item";
    if (c === "desc") return "Descrição do Produto / Serviço";
    if (c === "unid") return "Unid.";
    if (c === "qtd") return "Qtd.";
    if (c === "preco") return "Preço Unit. (Kz)";
    return "Total (Kz)";
  });
  const nCols = head.length;

  const subtotalItens = itens.reduce((s, it) => s + (Number(it.total) || 0), 0);
  const subtotalServicos = servicos.reduce((s, sv) => s + (Number(sv.total) || 0), 0);
  const subtotal = Number(orcamento.subtotal) || subtotalItens + subtotalServicos;
  const desconto = Number(orcamento.desconto) || 0;
  const totalPosDesconto = subtotal - desconto;
  const valorIva = Number(orcamento.valorIva) || (totalPosDesconto * ivaPct) / 100;
  const total = Number(orcamento.total) || totalPosDesconto + valorIva;

  const body = [];
  const linhaItem = (numero, descricao, unidade, qtd, preco, totalItem) =>
    cols.map((c) => {
      if (c === "item") return numero;
      if (c === "desc") return descricao;
      if (c === "unid") return unidade;
      if (c === "qtd") return qtd;
      if (c === "preco") return preco;
      return opcoes.mostrarTotalItem ? totalItem : "—";
    });

  itens.forEach((it, i) => {
    body.push(
      linhaItem(
        String(i + 1).padStart(2, "0"),
        it.descricao || it.nome || "—",
        it.unidade || "Un.",
        String(it.quantidade ?? "—"),
        numKz(it.valorUnitario ?? it.preco_unit),
        numKz(it.total)
      )
    );
  });
  servicos.forEach((sv, idx) => {
    body.push(
      linhaItem(
        String(itens.length + idx + 1).padStart(2, "0"),
        sv.descricao || "—",
        "Sv.",
        "1",
        numKz(sv.total),
        numKz(sv.total)
      )
    );
  });
  if (!itens.length && !servicos.length) {
    body.push(head.map(() => "—"));
  }

  const span = nCols - 1;
  const linhaTotal = (rotulo, valor, { negrito = false, fundo = false } = {}) => {
    const estilo = {
      halign: "right",
      fontStyle: negrito ? "bold" : "normal",
      ...(fundo ? { fillColor: CINZA_FUNDO } : {}),
    };
    return [
      { content: rotulo, colSpan: span, styles: estilo },
      { content: valor, styles: { ...estilo, halign: "right" } },
    ];
  };
  body.push(linhaTotal("SUBTOTAL ILÍQUIDO (KZ):", numKz(subtotal), { negrito: true }));
  if (desconto > 0) {
    body.push(linhaTotal("Desconto Comercial:", numKz(desconto)));
  }
  body.push(
    linhaTotal("Imposto / Retenção na Fonte (conforme enquadramento institucional):", numKz(valorIva))
  );
  body.push(
    linhaTotal("VALOR GLOBAL DO ORÇAMENTO (KZ):", `${numKz(total)} Kz`, {
      negrito: true,
      fundo: true,
    })
  );

  const columnStyles = {};
  cols.forEach((c, i) => {
    if (c === "item") columnStyles[i] = { cellWidth: 12, halign: "center" };
    if (c === "desc") columnStyles[i] = { cellWidth: "auto" };
    if (c === "unid") columnStyles[i] = { cellWidth: 13, halign: "center" };
    if (c === "qtd") columnStyles[i] = { cellWidth: 12, halign: "center" };
    if (c === "preco") columnStyles[i] = { cellWidth: 28, halign: "right" };
    if (c === "total") columnStyles[i] = { cellWidth: 28, halign: "right" };
  });
  y = tabelaPreta(doc, y, head, body, columnStyles);

  // 3. Painel interno de controlo de custos e tesouraria
  y = bandaSecao(
    doc,
    3,
    "Painel Interno de Controlo de Custos e Tesouraria (Uso Exclusivo Kamatambu)",
    y
  );
  let custoCalculado = 0;
  let qtdTotal = 0;
  itens.forEach((it) => {
    const qtd = Number(it.quantidade) || 0;
    qtdTotal += qtd;
    const custoUnit = (it.materiais || []).reduce((s, m) => {
      const totalMaterial =
        Number(m.custo_total) || (Number(m.quantidade) || 0) * (Number(m.custo_unit) || 0);
      return s + totalMaterial;
    }, 0);
    custoCalculado += custoUnit * (qtd || 1);
  });
  const custoDireto = Number(orcamento.custo_direto) || custoCalculado;
  const custoUnitario = custoDireto / (qtdTotal || 1);
  const margem = subtotal - custoDireto;
  const margemPct = subtotal ? (margem / subtotal) * 100 : 0;
  const sinalPct = Number(orcamento.sinal_percentual ?? orcamento.sinalPercentual ?? 55);
  const saldoPct = 100 - sinalPct;
  const sinal = (total * sinalPct) / 100;
  const saldo = total - sinal;

  const negrito = (valor) => ({ content: valor, styles: { fontStyle: "bold" } });
  y = grelhaCampos(
    doc,
    y,
    [
      [
        campoRotulo("Custo Direto Estimado:"),
        `${numKz(custoDireto)} Kz (${numKz(custoUnitario)} Kz/un.)`,
        campoRotulo("Margem Bruta Prevista:"),
        negrito(`${numKz(margem)} Kz (${pct(margemPct)})`),
      ],
      [
        campoRotulo(`Sinal Exigido (${sinalPct}%):`),
        negrito(`${numKz(sinal)} Kz`),
        campoRotulo(`Saldo na Entrega (${saldoPct}%):`),
        `${numKz(saldo)} Kz`,
      ],
    ],
    { 0: { cellWidth: 36 }, 1: { cellWidth: 46 }, 2: { cellWidth: 38 }, 3: { cellWidth: "auto" } }
  );

  const responsavel = orcamento.responsavel || orcamento.responsavel_comercial || "—";
  const responsavelCustos = orcamento.responsavel_custos || orcamento.responsavelCustos || "—";
  y = blocoAssinaturas(doc, y, [
    { nome: responsavel, papel: "Orçamentista / Comercial" },
    { nome: responsavelCustos, papel: "Custos Oficina (UN-01)" },
    { nome: "Gabriel Mbangui", papel: "Autorização Gerência" },
  ]);
  void y;

  finalizarModelo(doc, org, { submenu: "03/06: Orçamento", modelo, registo, estado });
  doc.save(`Orcamento_${orcamento.numero || orcamento.id || "documento"}.pdf`);
}
