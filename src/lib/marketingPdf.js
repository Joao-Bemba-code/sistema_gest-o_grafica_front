// Formulários PDF do módulo Marketing (KAMGEST 1.0 — Módulo de Marketing e
// Captação): Leads (KGT-MKT-01), Campanhas (02), Catálogos (03),
// Redes Sociais (04) e Relatório Periódico (05).

import {
  criarDocFicha,
  cabecalhoMarketing,
  secaoMarketing,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasMarketing,
  finalizarMarketing,
  dataFicha,
} from "@/lib/fichaMarketingPdf";

function nomeFicheiro(titulo) {
  return (
    String(titulo || "formulario_marketing")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase() || "formulario_marketing"
  );
}

const normalizar = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const fmt = (v) => (v === null || v === undefined || String(v).trim() === "" ? "—" : String(v));

function indexarCampos(fontes = []) {
  const mapa = new Map();
  for (const fonte of fontes) {
    for (const c of fonte || []) {
      if (!c || !c.label) continue;
      const chave = normalizar(c.label);
      const valor = fmt(c.valor);
      if (!mapa.has(chave) || mapa.get(chave) === "—") mapa.set(chave, valor);
    }
  }
  return mapa;
}

function valorDe(mapa, de) {
  const chaves = Array.isArray(de) ? de : [de];
  const valores = chaves
    .map((k) => mapa.get(normalizar(k)))
    .filter((v) => v && v !== "—");
  return [...new Set(valores)].join("  |  ") || "—";
}

// ── Definição dos formulários (secções e campos do modelo) ──────
const FORMULARIOS = {
  lead: {
    codigo: "KGT-MKT-01",
    submenu: "Leads & Triagem",
    titulo: "Ficha de Captação, Triagem e Qualificação de Leads",
    assinaturas: ["Assistente Marketing / Captação", "Coordenação Comercial / Ateliê", "Visto da Gerência"],
    secoes: [
      {
        titulo: "Identificação do Lead / Potencial Cliente",
        campos: [
          { label: "Código do Lead", de: ["Código do Lead", "Código"] },
          { label: "Data de Captação", de: ["Data de Captação", "Data de registo"] },
          { label: "Entidade / Empresa / Nome", de: ["Entidade / Empresa / Nome", "Entidade / empresa", "Nome do lead"] },
          { label: "Setor de Atividade", de: ["Setor de Atividade", "Setor", "Tipo de cliente"] },
          { label: "Natureza", de: ["Natureza", "Tipo de cliente"] },
          { label: "Pessoa de Contacto / Cargo", de: ["Pessoa de Contacto / Cargo", "Ponto focal / decisor", "Cargo"] },
          { label: "Telefone / WhatsApp / E-mail", de: ["Telefone / WhatsApp / E-mail", "Telefone", "Email"] },
          { label: "Canal de Origem", de: ["Canal de Origem", "Canal de origem", "Origem", "Publicação de origem"] },
          { label: "Responsável Triagem", de: ["Responsável Triagem", "Responsável"] },
        ],
      },
      {
        titulo: "Levantamento de Necessidade e Enquadramento",
        campos: [
          { label: "Unidade de Destino", de: ["Unidade de Destino", "Unidade de negócio executora"] },
          { label: "Produtos / Serviços de Interesse", de: ["Produtos / Serviços de Interesse", "Descrição do pedido"] },
          { label: "Estimativa de Volume / Tiragem", de: ["Estimativa de Volume / Tiragem", "Amostra solicitada"] },
          { label: "Orçamento Estimado (Kz)", de: ["Orçamento Estimado (Kz)", "Valor estimado"] },
          { label: "Prazo Pretendido pelo Cliente", de: ["Prazo Pretendido pelo Cliente", "Prazo SLA"] },
          { label: "Nível de Urgência", de: ["Nível de Urgência"] },
          { label: "Consulta prévia de crédito", de: ["Consulta prévia de crédito"] },
          { label: "Modalidade de pagamento", de: ["Modalidade de pagamento"] },
        ],
      },
      {
        titulo: "Qualificação e Encaminhamento Comercial",
        campos: [
          { label: "Classificação do Lead", de: ["Classificação do Lead", "Resultado da triagem"] },
          { label: "Próxima Ação Agendada", de: ["Próxima Ação Agendada", "Estado"] },
          { label: "Data da Próxima Ação", de: ["Data da Próxima Ação", "Data de contacto", "Prazo SLA"] },
          { label: "Gestor Comercial Atribuído", de: ["Gestor Comercial Atribuído", "Gestor comercial"] },
          { label: "Código Gerado no Comercial", de: ["Código gerado no comercial"] },
          { label: "Notas", de: ["Notas"] },
        ],
      },
    ],
    linhas: [{ label: "Descrição do Pedido", de: ["Descrição do pedido"] }, { label: "Notas", de: ["Notas"] }],
  },
  campanha: {
    codigo: "KGT-MKT-02",
    submenu: "Campanhas & Divulgação",
    titulo: "Plano e Ficha de Campanha e Divulgação",
    assinaturas: ["Assistente de Marketing", "Coordenação UN-03 (Ateliê Digital)", "Aprovação da Gerência"],
    secoes: [
      {
        titulo: "Identificação da Campanha",
        campos: [
          { label: "Código da Campanha", de: ["Código da Campanha", "Código"] },
          { label: "Data de Abertura", de: ["Data de Abertura", "Data de início"] },
          { label: "Título / Tema da Campanha", de: ["Título / Tema da Campanha", "Designação"] },
          { label: "Unidade(s) Abrangida(s)", de: ["Unidade(s) Abrangida(s)", "Unidade beneficiária"] },
          { label: "Período de Vigência", de: ["Período de Vigência", "Data de início", "Data de término"] },
          { label: "Responsável pela Execução", de: ["Responsável pela Execução", "Responsável"] },
          { label: "Tipo de Campanha", de: ["Tipo"] },
          { label: "Estado", de: ["Estado"] },
        ],
      },
      {
        titulo: "Estratégia, Público-Alvo e Canais",
        campos: [
          { label: "Objetivo Principal", de: ["Objetivo Principal", "Objetivo"] },
          { label: "Segmento / Público-Alvo", de: ["Segmento / Público-Alvo", "Público-alvo"] },
          { label: "Canais de Divulgação", de: ["Canais de Divulgação", "Canal"] },
          { label: "Mensagem-Chave / Oferta", de: ["Mensagem-Chave / Oferta", "Tipo"] },
        ],
      },
      {
        titulo: "Orçamento e Metas de Desempenho (KPIS)",
        campos: [
          { label: "Orçamento Aprovado (Kz)", de: ["Orçamento Aprovado (Kz)", "Orçamento aprovado"] },
          { label: "Custo Real Executado (Kz)", de: ["Custo Real Executado (Kz)"] },
          { label: "Meta de Leads / Contactos", de: ["Meta de Leads / Contactos", "Meta de leads"] },
          { label: "Leads Efetivamente Gerados", de: ["Leads Efetivamente Gerados"] },
          { label: "Meta de Alcance", de: ["Meta de alcance"] },
          { label: "Meta de Amostras", de: ["Meta de amostras"] },
          { label: "Meta de Encomendas", de: ["Meta de encomendas"] },
        ],
      },
    ],
    linhas: [{ label: "Observações de Encerramento", de: ["Observações de Encerramento", "Observações"] }],
  },
  catalogo: {
    codigo: "KGT-MKT-03",
    submenu: "Catálogos & Portefólio B2",
    titulo: "Ficha de Controlo de Catálogos e Portefólio B2",
    assinaturas: ["Produção Gráfica / Ateliê", "Comercial / Marketing", "Conferência de Estoque"],
    secoes: [
      {
        titulo: "Identificação do Material Promocional / Amostra",
        campos: [
          { label: "Código do Catálogo / Peça", de: ["Código do Catálogo / Peça", "Código do artigo B2B"] },
          { label: "Data de Produção / Atualização", de: ["Data de Produção / Atualização"] },
          { label: "Designação do Catálogo / Kit", de: ["Designação do Catálogo / Kit", "Designação comercial"] },
          { label: "Segmento Editorial", de: ["Segmento Editorial", "Setor"] },
          { label: "Unidade Produtora", de: ["Unidade Produtora", "Unidade / linha de portefólio"] },
          { label: "Versão Editorial", de: ["Versão editorial"] },
          { label: "Categoria", de: ["Categoria"] },
          { label: "Estado", de: ["Estado"] },
        ],
      },
      {
        titulo: "Especificações Técnicas de Produção (Padrão B2 / Editorial)",
        campos: [
          { label: "Formato Fechado / Aberto", de: ["Formato Fechado / Aberto"] },
          { label: "Capacidade / Imposição", de: ["Capacidade / Imposição"] },
          { label: "Substrato Miolo e Capa", de: ["Substrato Miolo e Capa", "Especificações técnicas"] },
          { label: "Acabamentos Especiais", de: ["Acabamentos Especiais", "Checklist editorial"] },
          { label: "Tiragem Física Produzida", de: ["Tiragem Física Produzida", "Tiragem mínima"] },
          { label: "Custo Unitário de Produção (Kz)", de: ["Custo Unitário de Produção (Kz)", "Preço base"] },
        ],
      },
      {
        titulo: "Registo de Distribuição e Entrega a Clientes",
        campos: [
          { label: "Entidade / Cliente Destinatário", de: ["Entidade / Cliente Destinatário"] },
          { label: "Qtd. Entregue / Data", de: ["Qtd. Entregue / Data"] },
          { label: "Saldo Disponível em Estoque", de: ["Saldo Disponível em Estoque"] },
          { label: "Responsável pelo Controlo", de: ["Responsável pelo Controlo", "Responsável"] },
          { label: "Amostra Prévia", de: ["Amostra prévia"] },
          { label: "Regra de Adjudicação", de: ["Regra de adjudicação"] },
        ],
      },
    ],
    linhas: [{ label: "Descrição", de: ["Descrição"] }, { label: "Observações", de: ["Observações"] }],
  },
  publicacao: {
    codigo: "KGT-MKT-04",
    submenu: "Redes Sociais",
    titulo: "Grelha de Planeamento e Publicação em Redes Sociais",
    assinaturas: ["Assistente Comunicação/Marketing", "Coordenação UN-03 (Ateliê Digital)", "Visto da Gerência"],
    secoes: [
      {
        titulo: "Identificação do Ciclo Editorial",
        campos: [
          { label: "Código do Plano", de: ["Código do Plano", "Código da peça"] },
          { label: "Mês / Semana de Referência", de: ["Mês / Semana de Referência", "Data programada"] },
          { label: "Plataformas Ativas", de: ["Plataformas Ativas", "Plataforma"] },
          { label: "Campanha Associada", de: ["Campanha associada"] },
          { label: "Estado", de: ["Estado"] },
          { label: "Responsável pela Execução", de: ["Responsável pela Execução", "Responsável pela execução"] },
          { label: "Aprovado por", de: ["Aprovado por"] },
        ],
      },
      {
        titulo: "Cronograma de Conteúdos Programados",
        campos: [
          { label: "Data / Hora", de: ["Data / Hora", "Data programada", "Hora"] },
          { label: "Tema / Pilar", de: ["Tema / Pilar", "Campanha associada"] },
          { label: "Conteúdo / Legenda Oficial", de: ["Conteúdo / legenda oficial"] },
          { label: "Chamada para Ação (CTA)", de: ["Chamada para ação (CTA)"] },
        ],
      },
      {
        titulo: "Validação de Arte, Copy e Métricas",
        campos: [
          { label: "Checklist antes de publicar", de: ["Checklist antes de publicar"] },
          { label: "Alcance Pretendido", de: ["Alcance Pretendido", "Alcance pretendido"] },
          { label: "Alcance Alcançado", de: ["Alcance Alcançado", "Alcance alcançado"] },
          { label: "Cumprimento da Meta", de: ["Cumprimento da meta"] },
          { label: "Verba Paga", de: ["Verba paga"] },
          { label: "Ordem de Pagamento", de: ["Ordem de pagamento"] },
          { label: "Leads Gerados", de: ["Leads gerados"] },
        ],
      },
    ],
    linhas: [{ label: "Observações", de: ["Observações"] }],
  },
};

function detectarFormulario(titulo, codigo) {
  const c = String(codigo || "").toUpperCase();
  if (c.includes("01")) return "lead";
  if (c.includes("02")) return "campanha";
  if (c.includes("03")) return "catalogo";
  if (c.includes("04")) return "publicacao";
  if (c.includes("05")) return "relatorio";
  const t = normalizar(titulo);
  if (t.includes("lead")) return "lead";
  if (t.includes("campanha")) return "campanha";
  if (t.includes("catalogo") || t.includes("portefolio")) return "catalogo";
  if (t.includes("publicacao") || t.includes("rede")) return "publicacao";
  if (t.includes("relatorio")) return "relatorio";
  return "lead";
}

// Formulário de um único registo (lead, campanha, catálogo ou publicação).
export async function gerarFichaMarketing({ titulo, org = {}, campos = [], secoes = [], secoesCampos = [], formulario, codigo } = {}) {
  const tipo = formulario || detectarFormulario(titulo, codigo);
  const form = FORMULARIOS[tipo] || FORMULARIOS.lead;
  const doc = criarDocFicha();

  let y = cabecalhoMarketing(doc, org || {}, {
    codigo: form.codigo,
    submenu: form.submenu,
    titulo: form.titulo,
  });

  const fontes = [
    campos,
    ...(Array.isArray(secoesCampos) ? secoesCampos.map((g) => g?.campos || []) : []),
  ];
  const mapa = indexarCampos(fontes);
  const usados = new Set();

  form.secoes.forEach((secao, i) => {
    y = secaoMarketing(doc, i + 1, secao.titulo, y);
    const pares = [];
    const camposSecao = secao.campos.map((c) => {
      c.de.forEach((k) => usados.add(normalizar(k)));
      return [c.label, valorDe(mapa, c.de)];
    });
    for (let j = 0; j < camposSecao.length; j += 2) {
      pares.push(camposSecao[j + 1] ? [camposSecao[j], camposSecao[j + 1]] : [camposSecao[j]]);
    }
    y = campos2Ficha(doc, pares, y);
  });

  // Linhas de texto do modelo (notas, observações, etc.)
  const linhas = (form.linhas || []).map((l) => {
    l.de.forEach((k) => usados.add(normalizar(k)));
    return [l.label, valorDe(mapa, l.de)];
  });
  const linhasComValor = linhas.filter(([, valor]) => valor && valor !== "—");
  if (linhasComValor.length) {
    y = secaoMarketing(doc, form.secoes.length + 1, "Observações e Notas", y);
    for (const [rotulo, texto] of linhasComValor) {
      y = caixaTextoFicha(doc, `${rotulo}: ${texto}`, y);
    }
  }

  // Tabelas adicionais, se existirem.
  const tabelas = (Array.isArray(secoes) ? secoes : []).filter((s) => s && s.cabecalhos);
  if (tabelas.length) {
    y = secaoMarketing(doc, form.secoes.length + 2, "Dados Complementares", y);
    for (const secao of tabelas) {
      y = tabelaFicha(doc, {
        startY: y,
        head: secao.cabecalhos,
        body: secao.linhas && secao.linhas.length ? secao.linhas : [secao.cabecalhos.map(() => "—")],
      });
    }
  }

  // Campos do registo que não constam no formulário (para não perder dados).
  const restantes = (Array.isArray(campos) ? campos : []).filter(
    (c) => c && c.label && !usados.has(normalizar(c.label)) && fmt(c.valor) !== "—"
  );
  if (restantes.length) {
    y = secaoMarketing(doc, form.secoes.length + (linhasComValor.length ? 1 : 0) + (tabelas.length ? 1 : 0) + 1, "Outros Dados do Registo", y);
    const pares = [];
    for (let i = 0; i < restantes.length; i += 2) {
      const a = [restantes[i].label, fmt(restantes[i].valor)];
      const b = restantes[i + 1] ? [restantes[i + 1].label, fmt(restantes[i + 1].valor)] : null;
      pares.push(b ? [a, b] : [a]);
    }
    y = campos2Ficha(doc, pares, y);
  }

  y = assinaturasMarketing(doc, y + 4, form.assinaturas);
  void campoLinhaFicha;
  finalizarMarketing(doc, org || {});
  doc.save(`${nomeFicheiro(titulo || form.titulo)}.pdf`);
}

// Relatório Periódico de Desempenho de Marketing e Captação (KGT-MKT-05).
export default async function gerarRelatorioMarketing({ titulo, org = {}, kpis = [], secoes = [] } = {}) {
  const doc = criarDocFicha();
  const listaKpis = (Array.isArray(kpis) ? kpis : []).filter((k) => k && k.label);
  const listaSecoes = (Array.isArray(secoes) ? secoes : []).filter((s) => s && s.cabecalhos);

  let y = cabecalhoMarketing(doc, org || {}, {
    codigo: "KGT-MKT-05",
    submenu: "Relatórios",
    titulo: "Relatório Periódico de Desempenho de Marketing e Captação",
  });

  // 01. Identificação do relatório
  y = secaoMarketing(doc, 1, "Identificação do Relatório", y);
  const kpiPor = new Map(listaKpis.map((k) => [normalizar(k.label), k.value]));
  y = campos2Ficha(
    doc,
    [
      [["Relatório N.º", titulo || "Relatório de Marketing"], ["Data de Emissão", dataFicha(new Date())]],
      [["Período Analisado", "—"], ["Elaborado por", (org?.nome || "Marketing")]],
      [["Unidades Reportadas", "Grupo (Todas)"], ["Registos Analisados", listaSecoes.map((s) => `${s.titulo}: ${(s.linhas || []).length}`).join("  |  ") || "—"]],
    ],
    y
  );

  // 02. Indicadores consolidados de captação e conversão
  y = secaoMarketing(doc, 2, "Indicadores Consolidados de Captação e Conversão", y);
  const rotulosModelo = [
    ["Total de Leads Captados", ["Leads", "Total de Leads Captados"]],
    ["Leads Qualificados (Quentes) / Convertidos", ["Convertidos", "Leads Qualificados (Quentes)"]],
    ["Valor Total Orçamentado (Kz)", ["Valor estimado", "Valor Total Orçamentado (Kz)"]],
    ["Investimento em Marketing (Kz)", ["Investimento", "Investimento em Marketing (Kz)"]],
    ["Orçamentos Emitidos (N.º)", ["Orçamentos Emitidos (N.º)"]],
    ["Propostas Adjudicadas (N.º)", ["Propostas Adjudicadas (N.º)"]],
    ["Taxa de Conversão (%)", ["Taxa de Conversão (%)"]],
    ["Catálogos / Amostras Entregues", ["Catálogo", "Catálogos / Amostras Entregues"]],
    ["Campanhas", ["Campanhas"]],
    ["Publicações", ["Publicações"]],
    ["Alcance", ["Alcance"]],
  ];
  const usados = new Set();
  const camposKpi = [];
  for (const [label, chaves] of rotulosModelo) {
    const achado = chaves.map((k) => kpiPor.get(normalizar(k))).find((v) => v !== undefined && v !== "");
    chaves.forEach((k) => usados.add(normalizar(k)));
    if (achado !== undefined) camposKpi.push([label, String(achado)]);
  }
  for (const k of listaKpis) {
    if (!usados.has(normalizar(k.label))) camposKpi.push([k.label, String(k.value)]);
  }
  if (!camposKpi.length) camposKpi.push(["Indicadores", "—"]);
  const paresKpi = [];
  for (let i = 0; i < camposKpi.length; i += 2) {
    paresKpi.push(camposKpi[i + 1] ? [camposKpi[i], camposKpi[i + 1]] : [camposKpi[i]]);
  }
  y = campos2Ficha(doc, paresKpi, y);

  // 03. Dados consolidados por submenu
  if (listaSecoes.length) {
    y = secaoMarketing(doc, 3, "Dados Consolidados por Submenu", y);
    for (const secao of listaSecoes) {
      y = tabelaFicha(doc, {
        startY: y,
        head: secao.cabecalhos,
        body: secao.linhas && secao.linhas.length ? secao.linhas : [secao.cabecalhos.map(() => "—")],
        fontSize: 6.8,
      });
    }
  }

  // 04. Análise qualitativa e plano de ação seguinte
  const nAnalise = listaSecoes.length ? 4 : 3;
  y = secaoMarketing(doc, nAnalise, "Análise Qualitativa e Plano de Ação Seguinte", y);
  y = campos2Ficha(
    doc,
    [
      [["Principais Resultados e Campanhas de Destaque", "—"]],
      [["Constrangimentos Identificados", "—"]],
      [["Prioridades e Metas para o Próximo Período", "—"]],
    ],
    y
  );

  y = assinaturasMarketing(doc, y + 4, ["Assistente de Marketing", "Coordenação UN-03 / Comercial", "Aprovação da Gerência"]);
  finalizarMarketing(doc, org || {});
  doc.save(`${nomeFicheiro(titulo || "Relatorio_Marketing")}.pdf`);
}
