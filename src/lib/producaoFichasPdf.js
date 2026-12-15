import {
  criarDocFicha,
  cabecalhoProducao,
  secaoProducao,
  campos2Ficha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarProducao,
  dataFicha,
} from "@/lib/fichaProducaoPdf";

function numeroOp(op) {
  return op?.numero || (op?.id ? `OP-${op.id}` : "OP");
}

function nomeCliente(op) {
  const cli = op?.clienteDados || (op?.cliente && typeof op.cliente === "object" ? op.cliente : null);
  return (cli?.nome || cli?.empresa || (typeof op?.cliente === "string" ? op.cliente : "") || "—").trim() || "—";
}

function produtoOp(op) {
  const itens = Array.isArray(op?.orcamentoDados?.orcamento_items) ? op.orcamentoDados.orcamento_items : [];
  if (itens.length) return itens.map((it) => it.descricao).filter(Boolean).join("; ");
  return op?.produto || op?.orcamentoDados?.especificacao?.produto || "—";
}

function dadosOrdem(op) {
  return [
    [["N.º Ordem de Produção", numeroOp(op)], ["Cliente / Entidade", nomeCliente(op)]],
    [["Tiragem", op?.quantidade != null && op?.quantidade !== "" ? String(op.quantidade) : "—"], ["Estado da Ordem", String(op?.estado || "—").replace(/_/g, " ").toUpperCase()]],
    [["Produto / Trabalho", produtoOp(op)], ["Prazo de Entrega", dataFicha(op?.data_entrega || op?.dataEntrega)]],
  ];
}

// 02. Pré-Impressão, Fechamento & Termo de Prova Gráfica.
export async function gerarPreImpressaoPdf(op, org = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const numero = numeroOp(op);
  const pre = (Array.isArray(op?.pre_impressaos) && op.pre_impressaos[0]) || op?.preImpressao || op?.pre_impressao || {};
  const conforme = (v) => (v === true || v === "aprovado" || v === "conforme" ? "CONFORME" : v === false ? "PENDENTE" : "—");

  let y = cabecalhoProducao(doc, org, {
    submenu: "02/06",
    codigo: `UN01-PRD-F02/${ano}`,
    titulo: "02. Pré-Impressão, Fechamento & Termo de Prova Gráfica",
    subtitulo: `Auditoria técnica de ficheiros, chapas CTP e validação de prova antes da tiragem  |  ${numero}`,
  });

  y = secaoProducao(doc, 1, "Dados da Ordem de Produção", y);
  y = campos2Ficha(doc, dadosOrdem(op), y);

  y = secaoProducao(doc, 2, "Checklist Técnico de Pré-Impressão (Preflight & Imposição)", y);
  const checks = [
    ["01", "Resolução de imagens e vetores do ficheiro arte-final", "Mínimo 300 DPI / Vetor puro", conforme(pre.imagem300DPI ?? pre.imagens)],
    ["02", "Sangria (Bleed) e marcas de corte/registo na folha", "3,0 mm perimetrais", conforme(pre.tamanhoCorreto ?? pre.tamanho)],
    ["03", "Margem interna de segurança para lombada fresada", "22,0 mm espelhada", conforme(pre.margemLombada ?? pre.margem)],
    ["04", "Perfil de cor e conversão de fontes em curvas", "CMYK / Escala Cinza (100% K)", conforme(pre.CMYK ?? pre.cmyk)],
    ["05", "Conferência de textos institucionais", "Revisão ortográfica 100%", conforme(pre.revisaoOrtografica ?? pre.revisao)],
    ["06", "Gravação de Chapas CTP / Clichê de Hot Stamping", "Chapas + Clichê de gravação", conforme(pre.chapasCtp ?? pre.chapas)],
  ];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Item", "Parâmetro Técnico Auditado", "Especificação Exigida", "Verificação"],
    body: checks,
    fontSize: 7,
    columnStyles: {
      0: { cellWidth: 13, halign: "center", fontStyle: "bold" },
      1: { fontStyle: "bold" },
      2: { cellWidth: 48 },
      3: { cellWidth: 24, halign: "center", fontStyle: "bold" },
    },
  });

  y = secaoProducao(doc, 3, "Termo de Aprovação de Prova Gráfica / Amostra Física Prévia", y);
  y = campos2Ficha(
    doc,
    [
      [["Responsável Pré-Impressão", pre.responsavel || op?.operador || "—"], ["Data de Validação", dataFicha(pre.data_validacao || pre.dataValidacao || op?.data_entrada || op?.dataEntrada)]],
      [["Tipo de Prova Validada", pre.tipo_prova || pre.tipoProva || "—"], ["Aprovação do Cliente", conforme(pre.aprovacaoCliente ?? pre.aprovacao)]],
    ],
    y
  );
  y = caixaTextoFicha(
    doc,
    `Atestamos que a prova gráfica referente à ${numero} (${produtoOp(op)}) foi devidamente conferida quanto ao layout, paginação, ortografia e acabamento de capa, ficando autorizada a entrada em máquina para tiragem definitiva.`,
    y
  );

  y = assinaturasFicha(doc, y + 2, [
    { nome: pre.responsavel || "Pré-Impressão / CTP", papel: "Técnico de Pré-Impressão" },
    { nome: "Lucas Chiwale Rodrigues", papel: "Coordenação UN-01" },
    { nome: "Cliente / Gerência", papel: "Aprovação" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`Pre_Impressao_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}

// 04. Folha Diária de Máquina, Acabamento e Desperdício.
export async function gerarFolhaMaquinaPdf(op, org = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const numero = numeroOp(op);
  const impressoes = Array.isArray(op?.impressaos) ? op.impressaos : op?.impressao ? [op.impressao] : [];
  const acabamentos = Array.isArray(op?.acabamentos) ? op.acabamentos : op?.acabamento ? [op.acabamento] : [];

  let y = cabecalhoProducao(doc, org, {
    submenu: "04/06",
    codigo: `UN01-PRD-F04/${ano}`,
    titulo: "04. Folha Diária de Máquina, Acabamento e Desperdício",
    subtitulo: `Apontamento de tempos operacionais, tiragem efetiva e controlo de perdas (≤ 5%)  |  ${numero}`,
  });

  y = secaoProducao(doc, 1, "Dados da Ordem de Produção", y);
  y = campos2Ficha(doc, dadosOrdem(op), y);

  y = secaoProducao(doc, 2, "Registo de Operações por Posto de Trabalho", y);
  const linhas = [];
  let totalProduzido = 0;
  let totalRejeitado = 0;
  impressoes.forEach((r) => {
    const produzido = Number(r.quantidade_produzida ?? r.quantidadeProduzida) || 0;
    const rejeitado = Number(r.quantidade_rejeitada ?? r.quantidadeRejeitada) || 0;
    totalProduzido += produzido;
    totalRejeitado += rejeitado;
    linhas.push([
      dataFicha(r.data_inicio || r.dataInicio || r.data),
      r.maquina || "—",
      r.operador || "—",
      `${r.data_inicio || r.horaInicio || "—"} – ${r.data_fim || r.horaFim || "—"}`,
      produzido ? `${produzido.toLocaleString("pt-PT")} un.` : "—",
      rejeitado ? `${rejeitado} (perda)` : "0",
    ]);
  });
  acabamentos.forEach((a) => {
    const perdas = Number(a.perdas) || 0;
    totalRejeitado += perdas;
    linhas.push([
      dataFicha(a.data || a.data_registo),
      a.maquina || a.servico || "Acabamento",
      a.operador || "—",
      a.tempo_estimado || a.tempoEstimado || "—",
      a.estado || a.quantidade || "—",
      perdas ? `${perdas} (perda)` : "0",
    ]);
  });
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Posto / Máquina", "Operador", "Horário / Tempo", "Qtd. Produzida", "Acerto / Perda"],
    body: linhas.length ? linhas : [["—", "Sem registo de operações.", "—", "—", "—", "—"]],
    fontSize: 7,
    columnStyles: {
      0: { cellWidth: 21, halign: "center" },
      1: { fontStyle: "bold" },
      2: { cellWidth: 30 },
      3: { cellWidth: 32, halign: "center" },
      4: { cellWidth: 26, halign: "right" },
      5: { cellWidth: 24, halign: "right" },
    },
  });

  y = secaoProducao(doc, 3, "Balanço de Eficiência e Taxa de Desperdício", y);
  const taxa = totalProduzido > 0 ? (totalRejeitado / totalProduzido) * 100 : 0;
  y = campos2Ficha(
    doc,
    [
      [["Total Produzido", `${totalProduzido.toLocaleString("pt-PT")} un.`], ["Total de Perdas / Rejeitados", `${totalRejeitado.toLocaleString("pt-PT")} un.`]],
      [["Taxa de Desperdício Apurada", totalProduzido > 0 ? `${taxa.toFixed(2)}%` : "—"], ["Conformidade Meta (≤ 5%)", totalProduzido > 0 ? (taxa <= 5 ? "DENTRO DA META" : "FORA DA META") : "—"]],
    ],
    y
  );

  y = assinaturasFicha(doc, y + 2, [
    { nome: impressoes[0]?.operador || "Operador de Impressão", papel: "Operador Impressão" },
    { nome: acabamentos[0]?.operador || "Operador de Acabamento", papel: "Operador Acabamento" },
    { nome: "Lucas Chiwale Rodrigues", papel: "Validação • Coordenação UN-01" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`Folha_Maquina_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}

// 05. Inspeção Final de Qualidade e Controlo de Não Conformidades.
export async function gerarQualidadePdf(op, org = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const numero = numeroOp(op);
  const q = (Array.isArray(op?.qualidades) && op.qualidades[0]) || op?.qualidade || {};
  const resultado = (v) => {
    if (v === "aprovado") return "APROVADO";
    if (v === "reprovado") return "REPROVADO";
    return "—";
  };

  let y = cabecalhoProducao(doc, org, {
    submenu: "05/06",
    codigo: `UN01-PRD-F05/${ano}`,
    titulo: "05. Inspeção Final de Qualidade e Controlo de Não Conformidades",
    subtitulo: `Auditoria de lote acabado antes da expedição ao cliente institucional  |  ${numero}`,
  });

  y = secaoProducao(doc, 1, "Dados da Ordem de Produção", y);
  y = campos2Ficha(doc, dadosOrdem(op), y);

  y = secaoProducao(doc, 2, "Grelha de Inspeção Técnica por Amostragem", y);
  const critérios = [
    ["Cor / Nitidez de Impressão", "Sem falhas de tinteiro, borrões ou decalque", q.cor],
    ["Corte / Esquadria e Refile", "Formato exato, cortes limpos", q.corte],
    ["Quantidade", "Lote completo conforme tiragem aprovada", q.quantidade],
    ["Acabamento / Lombada", "Capa e encadernação sem defeitos", q.acabamento],
    ["Embalagem", "Pacotes protegidos e identificados", q.embalagem],
    ["Resultado Final", "Lote conforme para expedição", q.resultado],
  ];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Critério de Qualidade", "Padrão de Aceitação", "Resultado"],
    body: critérios.map(([c, p, v]) => [c, p, resultado(v)]),
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 46 }, 2: { cellWidth: 28, halign: "center", fontStyle: "bold" } },
  });

  y = secaoProducao(doc, 3, "Registo de Não Conformidades e Parecer Final", y);
  const loteLiberado = q.resultado === "aprovado";
  y = campos2Ficha(
    doc,
    [
      [["Unidades Rejeitadas", q.unidades_rejeitadas != null ? `${q.unidades_rejeitadas} Unidades` : "—"], ["Status Qualidade", loteLiberado ? "LIBERADO EXPEDIÇÃO" : q.resultado === "reprovado" ? "REPROVADO" : "—"]],
      [["Ação Corretiva", q.acao_corretiva || "—"], ["Data da Inspeção", dataFicha(q.data || q.createdAt)]],
    ],
    y
  );
  y = caixaTextoFicha(
    doc,
    loteLiberado
      ? `Parecer do Controlo de Qualidade: o lote da ${numero} cumpre as especificações técnicas acordadas. Autorizada a emissão da Guia de Entrega e expedição.`
      : "Parecer do Controlo de Qualidade: inspeção final ainda não aprovada ou sem parecer registado.",
    y
  );

  y = assinaturasFicha(doc, y + 2, [
    { nome: q.inspetor || "Inspetor de Qualidade", papel: "Controlo de Qualidade" },
    { nome: "Lucas Chiwale Rodrigues", papel: "Coordenação UN-01" },
    { nome: "Gabriel Mbangui (Gerente Geral)", papel: "Visto • Gerência Geral" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`Qualidade_${String(numero).replace(/[^\w-]+/g, "_")}.pdf`);
}
