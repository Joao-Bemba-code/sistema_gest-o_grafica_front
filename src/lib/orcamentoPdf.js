import {
  criarDocFicha,
  cabecalhoFicha,
  secaoFicha,
  campos2Ficha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarFicha,
  dataFicha,
  kzFicha,
  FC,
  MARGEM_FC,
} from "@/lib/fichaComercialPdf";

const OPCOES_PADRAO = {
  mostrarQtd: true,
  mostrarPrecoUnit: true,
  mostrarTotalItem: true,
  mostrarMateriais: true,
  mostrarMob: true,
  mostrarPrazo: true,
  mostrarDuracao: true,
  mostrarValorHora: true,
  mostrarTotalServico: true,
};

function juntarOpcoes(opcoes) {
  return { ...OPCOES_PADRAO, ...(opcoes || {}) };
}

function estadoOrcamento(estado) {
  return String(estado || "Pendente").replace(/_/g, " ").toUpperCase();
}

function linhasTotaisOrcamento(doc, y, linhas) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const largura = 86;
  const alturaLinha = 5.6;
  const temTotal = linhas.some((l) => l.total);
  const extraTotal = temTotal ? 3.6 : 0;
  const altura = linhas.length * alturaLinha + 4 + extraTotal;
  if (y + altura > ph - 18) {
    const nova = doc.internal.getNumberOfPages() + 1;
    doc.addPage();
    void nova;
    y = 30;
  }
  const x = pw - MARGEM_FC - largura;
  doc.setFillColor(...FC.fundo);
  doc.rect(x, y, largura, altura, "F");
  let ty = y + 4.8;
  for (const l of linhas) {
    const total = l.total;
    if (total) {
      ty += 3;
      doc.setDrawColor(...FC.preto);
      doc.setLineWidth(0.3);
      doc.line(x + 2, ty - 3, x + largura - 2, ty - 3);
    }
    doc.setFont("helvetica", total ? "bold" : "normal");
    doc.setFontSize(total ? 8.6 : 7.6);
    doc.setTextColor(...(total ? FC.preto : FC.texto));
    doc.text(l.label, x + 3, ty);
    doc.setFont("helvetica", "bold");
    doc.text(l.value, x + largura - 3, ty, { align: "right" });
    ty += alturaLinha;
  }
  return y + altura + 5;
}

export default async function gerarOrcamentoPdf(orcamento, empresa = {}, opcoesEntrada) {
  const opcoes = juntarOpcoes(opcoesEntrada);
  const doc = criarDocFicha();
  const cli = orcamento.cliente || {};
  const itens = orcamento.itens || [];
  const servicos = orcamento.servicos || [];
  const specs = orcamento.especificacao || {};

  let y = cabecalhoFicha(doc, empresa, {
    submenu: "03: Orçamento",
    modelo: "UN03-COM-F03",
    titulo: "Ficha de Orçamento Detalhado",
    meta: [
      `N.º Orçamento: ${orcamento.numero || "—"}`,
      `Ref.ª Proposta: ${orcamento.proposta?.numero || orcamento.proposta_numero || "—"}`,
      `Data: ${dataFicha(orcamento.data || orcamento.createdAt)}`,
    ],
    estado: estadoOrcamento(orcamento.estado),
  });

  // 1. Identificação do cliente e enquadramento fiscal
  y = secaoFicha(doc, 1, "Identificação do Cliente e Enquadramento Fiscal", y);
  y = campos2Ficha(
    doc,
    [
      [
        ["Cliente", cli.nome || cli.empresa || "—"],
        ["NIF", cli.nif || "—"],
      ],
      [
        ["Moeda / Câmbio", "Kwanza (AOA / Kz)"],
        ["Unidade de Custo / Produção", orcamento.unidade || (typeof orcamento.unidade === "string" ? orcamento.unidade : "—")],
      ],
      [
        ["Prazo de Validade", orcamento.validade ? `${dataFicha(orcamento.data_validade) !== "—" ? dataFicha(orcamento.data_validade) : `${orcamento.validade} dias`}` : "—"],
        ["Comercial Responsável", orcamento.responsavel || orcamento.responsavel_comercial || "—"],
      ],
    ],
    y
  );
  if (orcamento.prazoExecucao || orcamento.condicoesPagamento) {
    y = campos2Ficha(
      doc,
      [
        [["Prazo de Execução", orcamento.prazoExecucao], ["Condições de Pagamento", orcamento.condicoesPagamento]],
      ],
      y
    );
  }
  if (Object.keys(specs).length > 0) {
    const entradasSpec = Object.entries(specs)
      .filter(([k, v]) => k && v && k !== "produto")
      .map(([k, v]) => [k, v]);
    if (entradasSpec.length) {
      y = secaoFicha(doc, "1.1", "Especificação Técnica do Produto", y);
      const pares = [];
      for (let i = 0; i < entradasSpec.length; i += 2) {
        const a = entradasSpec[i];
        const b = entradasSpec[i + 1];
        pares.push(b ? [a, b] : [a]);
      }
      y = campos2Ficha(doc, pares, y);
    }
  }
  y += 1;

  // 2. Discriminação quantitativa e financeira dos artigos
  y = secaoFicha(doc, 2, "Discriminação Quantitativa e Financeira dos Artigos", y);

  if (itens.length > 0) {
    const head = ["Código", "Descrição do Produto / Serviço", "Unid."];
    const chaves = [];
    if (opcoes.mostrarQtd) { head.push("Qtd."); chaves.push("qtd"); }
    if (opcoes.mostrarPrecoUnit) { head.push("Preço Unit. (Kz)"); chaves.push("preco"); }
    if (opcoes.mostrarTotalItem) { head.push("Total Líquido (Kz)"); chaves.push("total"); }
    const body = itens.map((it) => [
      it.codigo || it.artigo || "—",
      it.descricao || it.nome || "—",
      it.unidade || "UN",
      ...chaves.map((c) => {
        if (c === "qtd") return String(it.quantidade ?? "—");
        if (c === "preco") return kzFicha(it.valorUnitario ?? it.preco_unit);
        return kzFicha(it.total);
      }),
    ]);
    const columnStyles = { 0: { cellWidth: 22, halign: "center" }, 1: { fontStyle: "bold" }, 2: { cellWidth: 13, halign: "center" } };
    chaves.forEach((c, i) => {
      columnStyles[i + 3] = { halign: c === "qtd" ? "center" : "right", cellWidth: c === "qtd" ? 14 : 28 };
    });
    y = tabelaFicha(doc, { startY: y, head, body, columnStyles });
  }

  if (servicos.length > 0) {
    const head = ["Código", "Descrição do Serviço"];
    const chaves = [];
    if (opcoes.mostrarMob) { head.push("Trab."); chaves.push("mob"); }
    if (opcoes.mostrarPrazo) { head.push("Prazo"); chaves.push("prazo"); }
    if (opcoes.mostrarDuracao) { head.push("Duração"); chaves.push("duracao"); }
    if (opcoes.mostrarValorHora) { head.push("Val./Hora"); chaves.push("valorHora"); }
    if (opcoes.mostrarTotalServico) { head.push("Total"); chaves.push("total"); }
    const body = servicos.map((sv, idx) => {
      const unidade = sv.prazoUnidade || sv.prazo_unidade || "dias";
      const prazoLabel = unidade === "horas" ? "hora" : unidade === "minutos" ? "minuto" : "dia";
      const plural = Number(sv.prazoExecucao) !== 1;
      return [
        sv.codigo || `SV-${String(idx + 1).padStart(2, "0")}`,
        sv.descricao || "—",
        ...chaves.map((c) => {
          if (c === "mob") return String(sv.mob || 1);
          if (c === "prazo") return `${sv.prazoExecucao || 1} ${prazoLabel}${plural ? "s" : ""}`;
          if (c === "duracao") return `${sv.duracaoHoras || 8}h`;
          if (c === "valorHora") return kzFicha(sv.valorHora);
          return kzFicha(sv.total);
        }),
      ];
    });
    const columnStyles = { 0: { cellWidth: 22, halign: "center" }, 1: { fontStyle: "bold" } };
    chaves.forEach((c, i) => {
      columnStyles[i + 2] = { halign: ["mob", "prazo", "duracao"].includes(c) ? "center" : "right", cellWidth: c === "total" ? 26 : 20 };
    });
    y = tabelaFicha(doc, { startY: y, head, body, columnStyles });
  }

  if (itens.length === 0 && servicos.length === 0) {
    y = caixaTextoFicha(doc, "Sem artigos ou serviços registados neste orçamento.", y);
  }

  // Materiais da composição
  const itensComMaterial = itens.filter((it) => (it.materiais || []).length > 0);
  if (itensComMaterial.length > 0 && opcoes.mostrarMateriais) {
    const materialRows = [];
    itensComMaterial.forEach((it) => {
      const fator = Number(it.quantidade) || 1;
      (it.materiais || []).forEach((m) => {
        const qtdTotal = Number((Number(m.quantidade || 0) * fator).toFixed(2));
        const custoTotal = Number((Number(m.custo_total || 0) * fator).toFixed(2));
        materialRows.push([
          it.descricao || "—",
          m.descricao || "—",
          `${qtdTotal} ${m.unidade || "un"}`,
          kzFicha(m.custo_unit),
          kzFicha(custoTotal),
        ]);
      });
    });
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Produto", "Material", "Qtd", "Valor Unit.", "Total"],
      body: materialRows,
      fontSize: 6.8,
      columnStyles: {
        0: { fontStyle: "bold" },
        2: { halign: "center", cellWidth: 24 },
        3: { halign: "right", cellWidth: 28 },
        4: { halign: "right", fontStyle: "bold", cellWidth: 30 },
      },
    });
  }

  // Totais
  const subtotalItens = itens.reduce((s, it) => s + (Number(it.total) || 0), 0);
  const subtotalServicos = servicos.reduce((s, sv) => s + (Number(sv.total) || 0), 0);
  const subtotal = Number(orcamento.subtotal) || (subtotalItens + subtotalServicos);
  const desconto = Number(orcamento.desconto) || 0;
  const totalPosDesconto = subtotal - desconto;
  const ivaPct = Number(orcamento.iva) || 0;
  const valorIva = Number(orcamento.valorIva) || (totalPosDesconto * ivaPct) / 100;
  const total = Number(orcamento.total) || totalPosDesconto + valorIva;

  const linhas = [{ label: "Subtotal Ilíquido", value: kzFicha(subtotal) }];
  linhas.push({ label: `Descontos Comerciais (${desconto > 0 ? ((desconto / (subtotal || 1)) * 100).toFixed(1) : "0"}%)`, value: kzFicha(desconto) });
  linhas.push({ label: `IVA (${ivaPct > 0 ? `${ivaPct}%` : "Regime Simplificado / Isento"})`, value: kzFicha(valorIva) });
  linhas.push({ label: "TOTAL GERAL DO ORÇAMENTO", value: kzFicha(total), total: true });
  y = linhasTotaisOrcamento(doc, y + 1, linhas);

  if (orcamento.observacoes) {
    y = secaoFicha(doc, "2.1", "Observações de Controlo Interno", y);
    y = caixaTextoFicha(doc, orcamento.observacoes, y);
  }

  // 3. Dados bancários e assinaturas
  y = secaoFicha(doc, 3, "Dados Bancários e Autorizações", y);
  const bancoLinhas = [];
  if (empresa.banco_nome) bancoLinhas.push(["Banco", empresa.banco_nome]);
  if (empresa.banco_conta) bancoLinhas.push(["Conta", empresa.banco_conta]);
  if (empresa.banco_iban) bancoLinhas.push(["IBAN", empresa.banco_iban]);
  if (bancoLinhas.length) {
    y = campos2Ficha(doc, bancoLinhas.map((b) => [b]), y);
  } else {
    y = caixaTextoFicha(doc, "Coordenadas bancárias disponíveis na Fatura Pró-Forma.", y);
  }
  y = assinaturasFicha(doc, y + 4, [
    { nome: orcamento.responsavel || orcamento.responsavel_comercial || "Área Comercial", papel: "Elaboração • Área Comercial" },
    { nome: "Administração", papel: "Conferência" },
    { nome: "Gerência Geral", papel: "Autorização" },
  ]);

  finalizarFicha(doc, empresa, { submenu: "Orçamento" });
  doc.save(`Orcamento_${orcamento.numero || orcamento.id || "documento"}.pdf`);
}
