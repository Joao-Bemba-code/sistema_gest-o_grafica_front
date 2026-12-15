import {
  criarDocFicha,
  cabecalhoStock,
  finalizarStock,
  secaoFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasStock,
  dataFicha,
  kzFicha,
} from "@/lib/fichaStockPdf";
import { identificarRequisicaoStock } from "@/lib/requisicaoStock";
import {
  familias,
  normalizarFamilia,
  tiposItem,
  normalizarTipoItem,
  entradasEspecificacao,
  especificacoesObjeto,
} from "@/lib/estoque";

function kz(v) {
  return kzFicha(v);
}

function num(v) {
  return Number(v || 0).toLocaleString("pt-PT");
}

function statusMaterial(mat) {
  if (mat.status === "esgotado") return "ESGOTADO";
  if (mat.status === "repor") return "ATIVO • REPOSIÇÃO CRÍTICA";
  const q = Number(mat.estoque_disponivel ?? mat.quantidade ?? 0);
  const ponto = Number(mat.ponto_ressuprimento || 0);
  if (ponto > 0 && q <= ponto) return "ATIVO • REPOSIÇÃO CRÍTICA";
  return "ATIVO";
}

function categoriaDe(mat) {
  return mat.categoria?.nome || mat.categoria_nome || especificacoesObjeto(mat.especificacoes).categoria || "—";
}

// 01. Ficha de Cadastro de Artigo & Parâmetros de Stock Mínimo.
export async function gerarFichaMaterialPDF(mat = {}, org = {}) {
  const doc = criarDocFicha();
  const m = mat || {};
  const espec = especificacoesObjeto(m.especificacoes);
  const unidade = m.unidade || "un";
  const qtd = Number(m.quantidade ?? 0);
  const disponivel = Number(m.estoque_disponivel ?? qtd);
  const reservado = Math.max(0, qtd - disponivel);
  const custo = Number(m.custo_unitario ?? m.custo_unit ?? 0);
  const ponto = Number(m.ponto_ressuprimento || 0);

  let y = cabecalhoStock(doc, org, {
    numero: 1,
    submenu: "Cadastro de Artigos",
    titulo: "Ficha de Cadastro de Artigo & Parâmetros de Stock Mínimo",
    subtitulo: "Registo mestre de insumos gráficos, consumíveis técnicos e controlo automático de ponto de reposição",
  });

  y = secaoFicha(doc, 1, "Identificação e Classificação Técnica do Artigo", y);
  y = campos2Ficha(
    doc,
    [
      [["Código SKU / Artigo", m.codigo], ["Estado no Sistema", statusMaterial(m)]],
      [["Designação Oficial", m.nome], ["Nome Técnico", m.nome_tecnico]],
      [["Família / Categoria", [familias[normalizarFamilia(m.categoria?.familia)]?.label || m.categoria?.familia, categoriaDe(m)].filter(Boolean).join(" — ")], ["Tipo de Artigo", tiposItem[normalizarTipoItem(m.categoria?.tipo)]?.label || espec.grupo || "—"]],
      [["Unidade Afeta", m.unidade_negocio || "—"], ["Unidade de Medida", unidade]],
      [["Localização Física", m.localizacao], ["Fornecedor Preferencial", m.fornecedor]],
    ],
    y
  );
  if (m.formato || m.gramagem || m.largura || m.altura) {
    y = campoLinhaFicha(
      doc,
      "Formato / Dimensões",
      [m.formato, m.gramagem ? `${m.gramagem} g/m²` : null, m.largura || m.altura ? `${m.largura || "—"} × ${m.altura || "—"} mm` : null]
        .filter(Boolean)
        .join("  |  "),
      y
    );
  }
  const extraEspec = entradasEspecificacao(m.especificacoes).filter((e) => e.rotulo && e.valor);
  if (extraEspec.length) {
    y = campos2Ficha(
      doc,
      extraEspec.map((e) => [[e.rotulo, e.valor]]),
      y
    );
  }
  y += 1;

  y = secaoFicha(doc, 2, "Parâmetros de Controlo de Stock e Valorização (Custo Médio Ponderado)", y);
  y = campos2Ficha(
    doc,
    [
      [["Stock Mínimo (Segurança)", `${num(m.estoque_min)} ${unidade}`], ["Ponto de Encomenda (Alerta)", `${num(ponto)} ${unidade}`]],
      [["Stock Máximo", `${num(m.estoque_max)} ${unidade}`], ["Saldo Físico Atual", `${num(qtd)} ${unidade}`]],
      [["Reservado (OPs Ativas)", `${num(reservado)} ${unidade}`], ["Disponível Livre", `${num(disponivel)} ${unidade}`]],
      [["Custo Médio Unitário", custo > 0 ? `${kz(custo)} / ${unidade}` : "—"], ["Valor Total em Stock", custo > 0 ? kz(qtd * custo) : "—"]],
      [["Lead Time de Reposição", m.lead_time || "—"], ["Rastreabilidade por Lote", m.controla_lote ? "Sim" : "Não"]],
    ],
    y
  );
  y += 1;

  y = secaoFicha(doc, 3, "Histórico Recente de Movimentos do Artigo", y);
  const movs = Array.isArray(m.movimentacoes) ? m.movimentacoes : Array.isArray(m.movimentos) ? m.movimentos : [];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Tipo de Movimento", "Documento", "Origem / Destino", `Qtd (${unidade})`, "Saldo Após"],
    body: movs.length
      ? movs.slice(0, 20).map((mv) => [
          dataFicha(mv.createdAt || mv.data),
          mv.tipo === "entrada" ? "Nota de Entrada Armazém" : mv.tipo === "saida" ? "Guia de Saída" : String(mv.tipo || "—"),
          mv.referencia || (mv.id ? `#${mv.id}` : "—"),
          mv.fornecedor_nome || mv.cliente_nome || mv.destino || "—",
          `${mv.tipo === "saida" ? "-" : mv.tipo === "entrada" ? "+" : ""}${num(mv.quantidade)}`,
          mv.saldo_apos != null ? num(mv.saldo_apos) : "—",
        ])
      : [["—", "Sem movimentos recentes registados.", "—", "—", "—", "—"]],
    columnStyles: {
      0: { cellWidth: 22, halign: "center" },
      1: { cellWidth: 30, fontStyle: "bold" },
      2: { cellWidth: 28 },
      4: { cellWidth: 20, halign: "right" },
      5: { cellWidth: 20, halign: "right" },
    },
  });

  y = caixaTextoFicha(
    doc,
    `Regra Automática KAMGEST 1.0: Sempre que o Disponível Livre (${num(disponivel)} ${unidade}) atingir ou ficar abaixo do Ponto de Encomenda (${num(ponto)} ${unidade}), o sistema emite alerta prioritário no Submenu 06 (Reposição & Stock Crítico) e notifica o Compras/Património.`,
    y
  );
  if (m.descricao || m.observacoes) {
    y = caixaTextoFicha(doc, [m.descricao, m.observacoes].filter(Boolean).join("\n"), y);
  }

  assinaturasStock(doc, y + 2);
  finalizarStock(doc, org);
  doc.save(`Ficha_Material_${(m.codigo || m.id || "Material").replace(/[^\w-]+/g, "_")}.pdf`);
}

function preparacaoDoMovimento(mov, requisicao) {
  const partes = String(mov?.observacoes || "").split("·").map((s) => s.trim());
  const ler = (prefixo) => {
    const parte = partes.find((s) => s.toLowerCase().startsWith(prefixo));
    return parte ? parte.slice(prefixo.length).trim() : "";
  };
  return {
    preparado_por: requisicao?.preparado_por || ler("preparado por") || "—",
    entregue_por: requisicao?.entregue_por || ler("entregue por") || "—",
    recebido_por: requisicao?.recebido_por || ler("recebido por") || "—",
    entregue_em: requisicao?.entregue_em || null,
  };
}

// 02/03/04. Movimentos de stock: entrada (F02), saída (F03) ou transferência (F04).
export async function gerarRequisicaoPDF(mov = {}, org = {}, requisicao = null) {
  const doc = criarDocFicha();
  const mat = mov.material || {};
  const unidade = mat.unidade || "un";
  const custo = Number(mat.custo_unitario ?? mat.custo_unit ?? 0);
  const quantidade = Number(mov.quantidade) || 0;
  const dataMov = dataFicha(mov.createdAt || mov.data);

  if (mov.tipo === "entrada") {
    const numero = mov.referencia || `NEA-${new Date().getFullYear()}-${String(mov.id || "000").padStart(4, "0")}`;
    let y = cabecalhoStock(doc, org, {
      numero: 2,
      submenu: "Nota de Entrada em Armazém",
      titulo: "Nota de Entrada em Armazém & Conferência de Receção",
      subtitulo: "Registo físico e contabilístico de receção de mercadorias nacionais ou importadas (Compras / Transitário)",
      meta: `Doc. N.º: ${numero}  |  Data: ${dataMov}`,
    });
    y = secaoFicha(doc, 1, "Dados do Fornecedor e Documentação de Origem", y);
    y = campos2Ficha(
      doc,
      [
        [["Fornecedor / Transitário", mov.fornecedor_nome || "—"], ["NIF Fornecedor", mov.fornecedor_nif || "—"]],
        [["Ordem de Compra Ref.ª", mov.ordem_compra || "—"], ["Fatura / Guia Remessa", mov.referencia || "—"]],
        [["Armazém de Destino", mov.armazem_destino || "Armazém Central — Sede / UN-01"], ["Estado Conferência", mov.estado || "Conferido"]],
      ],
      y
    );
    y = secaoFicha(doc, 2, "Itens Recebidos e Atualização de Custo Médio", y);
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Código SKU", "Descrição do Material / Insumo", "Unid.", "Qtd Recebida", "Preço Unit. (Kz)", "Subtotal (Kz)"],
      body: [
        [
          mat.codigo || "—",
          mat.nome || "—",
          unidade,
          num(quantidade),
          custo > 0 ? kz(custo) : "—",
          custo > 0 ? kz(custo * quantidade) : "—",
        ],
      ],
      columnStyles: {
        0: { cellWidth: 24, fontStyle: "bold" },
        2: { cellWidth: 14, halign: "center" },
        3: { cellWidth: 22, halign: "right" },
        4: { cellWidth: 26, halign: "right" },
        5: { cellWidth: 28, halign: "right", fontStyle: "bold" },
      },
    });
    y = campos2Ficha(
      doc,
      [[["TOTAL LÍQUIDO DA ENTRADA EM ARMAZÉM (KWANZAS)", custo > 0 ? kz(custo * quantidade) : "—"], ["Lote", mov.lote || "—"]]],
      y
    );
    y = secaoFicha(doc, 3, "Checklist de Inspeção Física na Receção", y);
    y = tabelaFicha(doc, {
      startY: y,
      head: ["#", "Critério de Inspeção", "Verificação"],
      body: [
        ["1", "Embalagens íntegras, secas e sem sinais de humidade ou danos de transporte?", "Conferido"],
        ["2", "Gramagem, formato e características conferem com a Ordem de Compra?", "Conferido"],
        ["3", "Fatura e Guia de Remessa anexadas ao processo no KAMGEST 1.0?", mov.observacoes ? "Conferido" : "Pendente"],
      ],
      columnStyles: { 0: { cellWidth: 10, halign: "center", fontStyle: "bold" }, 2: { cellWidth: 30, halign: "center", fontStyle: "bold" } },
    });
    y = caixaTextoFicha(
      doc,
      "Integração Contabilística: A validação desta Nota de Entrada atualiza automaticamente os saldos físicos no Armazém Central, recalcula o Custo Médio Ponderado e notifica o Módulo Financeiro para liquidação conforme prazo acordado com o fornecedor.",
      y
    );
    if (mov.observacoes) y = caixaTextoFicha(doc, `Observações: ${mov.observacoes}`, y);
    assinaturasStock(doc, y + 2, { elaboracao: "Fiel de Armazém (Receção)", conferencia: "Conferência Física (KSCP)" });
    finalizarStock(doc, org);
    doc.save(`Nota_Entrada_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
    return;
  }

  if (mov.tipo === "transferencia") {
    const numero = mov.referencia || `TRF-${new Date().getFullYear()}-${String(mov.id || "000").padStart(4, "0")}`;
    let y = cabecalhoStock(doc, org, {
      numero: 4,
      submenu: "Transferência Entre Unidades",
      titulo: "Guia de Transferência Interna Entre Armazéns e Unidades",
      subtitulo: "Movimentação controlada de materiais, kits comerciais e consumíveis entre centros operacionais do Grupo",
      meta: `Doc. N.º: ${numero}  |  Data: ${dataMov}`,
    });
    y = secaoFicha(doc, 1, "Origem e Destino da Transferência Interna", y);
    y = campos2Ficha(
      doc,
      [
        [["Armazém / Unidade Origem", mov.origem || mov.armazem_origem || "Armazém Central"], ["Armazém / Unidade Destino", mov.destino || mov.material_destino_nome || `Material #${mov.material_destino_id || "—"}`]],
        [["Motivo da Transferência", mov.motivo || "—"], ["Responsável Transporte", mov.solicitado_por || "—"]],
        [["Data da Transferência", dataMov], ["Estado Transferência", mov.estado || "Registado"]],
      ],
      y
    );
    y = secaoFicha(doc, 2, "Relação de Bens / Materiais Transferidos", y);
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Código SKU", "Descrição do Item Transferido", "Unid.", "Qtd Enviada", "Qtd Conferida", "Observações"],
      body: [[mat.codigo || "—", mat.nome || "—", unidade, num(quantidade), num(quantidade), mov.observacoes || "—"]],
      columnStyles: { 0: { cellWidth: 24, fontStyle: "bold" }, 2: { cellWidth: 14, halign: "center" }, 3: { cellWidth: 22, halign: "right" }, 4: { cellWidth: 24, halign: "right" } },
    });
    y = secaoFicha(doc, 3, "Nota de Custódia", y);
    y = caixaTextoFicha(
      doc,
      "A transferência interna não altera o património global do Grupo Kamatambu, mas transfere a responsabilidade física e de custódia para o coordenador ou gestor receptor até à entrega final ao cliente ou consumo interno.",
      y
    );
    assinaturasStock(doc, y + 2, { elaboracao: mov.solicitado_por || "Expedição / Origem", conferencia: "Arquivo & Controlo (KSCP)" });
    finalizarStock(doc, org);
    doc.save(`Guia_Transferencia_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
    return;
  }

  // 03. Guia de Saída de Material & Imputação de Consumo.
  const numero = mov.referencia || `GSA-${new Date().getFullYear()}-${String(mov.id || "000").padStart(4, "0")}`;
  const req = identificarRequisicaoStock(mov);
  const prep = preparacaoDoMovimento(mov, requisicao);
  const custoTotal = custo > 0 ? custo * quantidade : 0;
  let y = cabecalhoStock(doc, org, {
    numero: 3,
    submenu: "Guia de Saída & Consumo",
    titulo: "Guia de Saída de Material & Imputação de Consumo",
    subtitulo: "Baixa oficial de stock para execução de Ordem de Produção (OP) ou consumo interno de unidade operacional",
    meta: `Doc. N.º: ${numero}  |  Data: ${dataMov}`,
  });

  const motivo = String(mov.motivo || "").replace(/^Requisição interna:\s*/, "");
  y = secaoFicha(doc, 1, "Origem da Requisição e Centro de Custo", y);
  y = campos2Ficha(
    doc,
    [
      [["Unidade Requisitante", req.destino || mov.destino || "—"], ["Ordem de Produção", req.ordem || requisicao?.ordem_producao_numero || "—"]],
      [["Requisição Interna", requisicao?.numero || motivo || "—"], ["Solicitante / Coordenador", mov.solicitado_por || requisicao?.solicitado_por || "—"]],
      [["Finalidade do Consumo", motivo !== (requisicao?.numero || "") ? motivo || "—" : "—"], ["Estado da Baixa", mov.estado || "Entregue e baixado em stock"]],
    ],
    y
  );
  y = secaoFicha(doc, 2, "Materiais Entregues e Apuramento de Custo Direto", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Código SKU", "Designação do Material", "Unid.", "Qtd Requisitada", "Qtd Entregue", "Custo Médio (Kz)", "Custo Imputado (Kz)"],
    body: [
      [
        mat.codigo || "—",
        mat.nome || "—",
        unidade,
        num(quantidade),
        num(quantidade),
        custo > 0 ? kz(custo) : "—",
        custo > 0 ? kz(custoTotal) : "—",
      ],
      ["CUSTO DIRETO DE MATERIAIS IMPUTADO", "", "", "", "", "", custo > 0 ? kz(custoTotal) : "—"],
    ],
    fontSize: 6.6,
    columnStyles: {
      0: { cellWidth: 22, fontStyle: "bold" },
      2: { cellWidth: 13, halign: "center" },
      3: { cellWidth: 20, halign: "right" },
      4: { cellWidth: 20, halign: "right" },
      5: { cellWidth: 24, halign: "right" },
      6: { cellWidth: 26, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (data.row.index === 1) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });
  y = secaoFicha(doc, 3, "Controlo de Desperdício e Assinaturas", y);
  y = caixaTextoFicha(
    doc,
    "Controlo de Desperdício: As quantidades acima incluem a margem técnica de acerto de máquina (≤ 5%). Qualquer sobra íntegra de resmas ou rolos após o fecho da OP deve ser devolvida ao Armazém Central mediante Nota de Devolução Interna.",
    y
  );
  if (prep.preparado_por !== "—" || prep.entregue_por !== "—" || prep.recebido_por !== "—") {
    y = caixaTextoFicha(
      doc,
      [
        `Preparado por: ${prep.preparado_por}`,
        `Entregue por: ${prep.entregue_por}`,
        `Recebido por: ${prep.recebido_por}`,
        prep.entregue_em ? `Saída do stock: ${dataFicha(prep.entregue_em)}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      y
    );
  }
  if (mov.observacoes) {
    const obs = mov.observacoes.toLowerCase().startsWith("preparado por") ? "" : mov.observacoes;
    if (obs) y = caixaTextoFicha(doc, `Observações: ${obs}`, y);
  }
  assinaturasStock(doc, y + 2, { elaboracao: "Fiel de Armazém (Entrega)", conferencia: mov.solicitado_por || "Receção na Oficina (UN-01)" });
  finalizarStock(doc, org);
  doc.save(`Guia_Saida_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}

// 05. Ficha de Contagem de Inventário Físico & Apuramento de Divergências.
export async function gerarInventarioStockPDF(materiais = [], contagens = {}, org = {}) {
  const doc = criarDocFicha();
  const agora = new Date();
  const contadaDe = (m) => {
    const bruto = contagens[m.id];
    if (bruto === undefined || String(bruto).trim() === "") return null;
    const n = Number(bruto);
    return Number.isFinite(n) ? n : null;
  };
  const linhas = (Array.isArray(materiais) ? materiais : []).map((m) => {
    const controlado = m.mover_estoque !== false;
    const sistema = controlado ? Number(m.quantidade) || 0 : null;
    const contada = controlado ? contadaDe(m) : null;
    const diff = contada === null || sistema === null ? null : Number((contada - sistema).toFixed(4));
    const custo = Number(m.custo_unit || m.custo_unitario) || 0;
    return { codigo: m.codigo || "—", nome: m.nome || "—", unidade: m.unidade || "un", sistema, contada, diff, impacto: diff === null ? 0 : diff * custo };
  });
  const contados = linhas.filter((l) => l.contada !== null).length;
  const diferencas = linhas.filter((l) => l.diff !== null && l.diff !== 0).length;
  const impactoTotal = linhas.reduce((s, l) => s + l.impacto, 0);

  let y = cabecalhoStock(doc, org, {
    numero: 5,
    submenu: "Inventário Físico",
    titulo: "Ficha de Contagem de Inventário Físico & Apuramento de Divergências",
    subtitulo: "Auditoria periódica comparando o saldo contabilístico do KAMGEST 1.0 com a existência física real",
    meta: `Inventário: INV-${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}  |  Data: ${dataFicha(agora)}`,
  });

  y = secaoFicha(doc, 1, "Parâmetros da Auditoria de Inventário", y);
  y = campos2Ficha(
    doc,
    [
      [["Armazém Auditado", "Armazém Central & Oficina UN-01"], ["Tipo de Contagem", "Inventário Rotativo Mensal"]],
      [["Artigos Auditados", String(linhas.length)], ["Artigos Contados", String(contados)]],
      [["Artigos com Divergência", String(diferencas)], ["Equipa de Contagem", "Fiel de Armazém + Controlo KSCP"]],
    ],
    y
  );

  y = secaoFicha(doc, 2, "Mapa Comparativo: Saldo Sistema vs. Contagem Física", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Código SKU", "Designação do Artigo", "Unid.", "Saldo KAMGEST", "Contagem Física", "Diferença", "Impacto (Kz)"],
    body: linhas.length
      ? linhas.map((l) => [
          l.codigo,
          l.nome,
          l.unidade,
          l.sistema === null ? "Não controlado" : num(l.sistema),
          l.contada === null ? "—" : num(l.contada),
          l.diff === null ? "—" : `${l.diff > 0 ? "+" : ""}${num(l.diff)}`,
          l.diff === null || l.diff === 0 ? "CONFORME" : kz(l.impacto),
        ])
      : [["—", "Sem artigos para contar.", "—", "—", "—", "—", "—"]],
    fontSize: 6.6,
    columnStyles: {
      0: { cellWidth: 24, fontStyle: "bold" },
      2: { cellWidth: 13, halign: "center" },
      3: { cellWidth: 22, halign: "right" },
      4: { cellWidth: 24, halign: "right" },
      5: { cellWidth: 20, halign: "right" },
      6: { cellWidth: 28, halign: "right", fontStyle: "bold" },
    },
  });
  y = campos2Ficha(
    doc,
    [[["DIVERGÊNCIA LÍQUIDA APURADA NO INVENTÁRIO", kz(impactoTotal)], ["Situação", diferencas > 0 ? "Aguarda Ajuste Gerência" : "Conforme"]]],
    y
  );
  y = caixaTextoFicha(
    doc,
    "Procedimento de Regularização: Qualquer quebra ou sobra identificada no inventário físico só pode ser ajustada no saldo informático do KAMGEST 1.0 após homologação expressa da Gerência Geral mediante assinatura desta ficha.",
    y
  );
  assinaturasStock(doc, y + 2, { elaboracao: "Fiel de Armazém", conferencia: "2.º Contador / Auditoria (KSCP)" });
  finalizarStock(doc, org);
  doc.save(`Inventario_Stock_${new Date().toISOString().slice(0, 10)}.pdf`);
}

// 06. Relatório de Alertas de Stock Crítico & Sugestão de Reposição.
export async function gerarRelatorioStockPDF(materiais = [], categorias = [], org = {}) {
  void categorias;
  const doc = criarDocFicha();
  const lista = Array.isArray(materiais) ? materiais : [];
  const criticos = lista
    .map((m) => {
      const disponivel = Number(m.estoque_disponivel ?? m.quantidade ?? 0);
      const ponto = Number(m.ponto_ressuprimento || 0);
      const alerta = m.status === "esgotado" || m.status === "repor" || (ponto > 0 && disponivel <= ponto);
      if (!alerta) return null;
      const sugestao = Math.max(1, Math.ceil(ponto > 0 ? Math.max(m.estoque_max || 0, ponto * 2) - disponivel : 1));
      const custo = Number(m.custo_unit || m.custo_unitario) || 0;
      return {
        prioridade: m.status === "esgotado" || disponivel === 0 ? "URGENTE" : disponivel <= ponto * 0.5 ? "URGENTE" : disponivel <= ponto ? "ALTA" : "MÉDIA",
        codigo: m.codigo || "—",
        nome: m.nome || "—",
        unidade: m.unidade || "un",
        disponivel,
        ponto,
        sugestao,
        custo: sugestao * custo,
      };
    })
    .filter(Boolean);
  const orcamento = criticos.reduce((s, c) => s + c.custo, 0);

  let y = cabecalhoStock(doc, org, {
    numero: 6,
    submenu: "Relatório de Reposição",
    titulo: "Relatório de Alertas de Stock Crítico & Sugestão de Reposição",
    subtitulo: "Monitorização preventiva de materiais abaixo do ponto de encomenda para garantir continuidade operacional",
    meta: `Relatório: REP-${new Date().getFullYear()}-${String(Math.ceil((new Date().getDate()) / 7)).padStart(2, "0")}  |  Data: ${dataFicha(new Date())}`,
  });

  y = secaoFicha(doc, 1, "Resumo Executivo de Alertas Ativos no Sistema", y);
  y = campos2Ficha(
    doc,
    [
      [["Total de SKUs Ativos", `${lista.length} Artigos`], ["Artigos em Nível Crítico", `${criticos.length} Artigos`]],
      [["Unidade Mais Impactada", criticos[0] ? (lista.find((m) => m.codigo === criticos[0].codigo)?.unidade_negocio || "—") : "—"], ["Orçamento Estimado Compra", kz(orcamento)]],
    ],
    y
  );

  y = secaoFicha(doc, 2, "Mapa de Artigos Abaixo do Ponto de Encomenda (Sugestão de Compra)", y);
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Prioridade", "Código SKU", "Designação do Artigo", "Disponível", "Pto. Enc.", "Qtd Sugerida", "Custo Est. (Kz)"],
    body: criticos.length
      ? [
          ...criticos.map((c) => [
            c.prioridade,
            c.codigo,
            c.nome,
            `${num(c.disponivel)} ${c.unidade}`,
            `${num(c.ponto)} ${c.unidade}`,
            `${num(c.sugestao)} ${c.unidade}`,
            c.custo > 0 ? kz(c.custo) : "—",
          ]),
          ["INVESTIMENTO ESTIMADO PARA REPOSIÇÃO DE SEGURANÇA", "", "", "", "", "", kz(orcamento)],
        ]
      : [["—", "—", "Sem artigos abaixo do ponto de encomenda.", "—", "—", "—", kz(0)]],
    fontSize: 6.6,
    columnStyles: {
      0: { cellWidth: 20, halign: "center", fontStyle: "bold" },
      1: { cellWidth: 24, fontStyle: "bold" },
      3: { cellWidth: 24, halign: "right" },
      4: { cellWidth: 20, halign: "right" },
      5: { cellWidth: 24, halign: "right" },
      6: { cellWidth: 26, halign: "right", fontStyle: "bold" },
    },
    didParseCell: (data) => {
      if (criticos.length && data.row.index === criticos.length) {
        data.cell.styles.fontStyle = "bold";
        data.cell.styles.fillColor = [235, 235, 235];
      }
    },
  });

  y = secaoFicha(doc, 3, "Encaminhamento Automático de Fluxo (KAMGEST 1.0)", y);
  y = caixaTextoFicha(
    doc,
    [
      `• Gatilho para Compras & Património: Ao aprovar este relatório, o sistema converte automaticamente os ${criticos.length} itens acima numa Requisição de Compra Consolidada para solicitação de 3 cotações (ou ativação de fornecedor homologado).`,
      "• Proteção de Operação: Os artigos em nível crítico devem ser repostos com prioridade para evitar paragem de oficina e cumprir os prazos de produção em curso.",
    ].join("\n"),
    y
  );
  assinaturasStock(doc, y + 2, { elaboracao: "Fiel de Armazém / Logística", conferencia: "Compras & Cotações (KSCP)" });
  finalizarStock(doc, org);
  doc.save(`Relatorio_Stock_Critico_${new Date().toISOString().slice(0, 10)}.pdf`);
}
