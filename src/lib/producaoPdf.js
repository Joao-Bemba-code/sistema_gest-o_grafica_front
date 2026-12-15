import {
  criarDocFicha,
  cabecalhoProducao,
  secaoProducao,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarProducao,
  dataFicha,
} from "@/lib/fichaProducaoPdf";

const ESTADO_LABEL = {
  aguardando: "EM PREPARAÇÃO",
  em_producao: "EM PRODUÇÃO",
  finalizado: "FINALIZADO",
  entregue: "ENTREGUE",
};

function texto(v) {
  if (v && typeof v === "object") {
    return String(v.nome || v.razao_social || v.descricao || "").trim() || "—";
  }
  const t = String(v ?? "").trim();
  return t || "—";
}

function formatNumero(v) {
  return Number(v || 0).toLocaleString("pt-PT");
}

// Materiais apenas para produtos/serviços compostos com material de stock.
function materiaisDaOrdem(op, matPorId = {}) {
  const itens = Array.isArray(op?.orcamentoDados?.orcamento_items) ? op.orcamentoDados.orcamento_items : [];
  const linhas = [];
  itens.forEach((it) => {
    const fator = Number(it.quantidade) || 1;
    const nomeItem = it.descricao || "—";
    (it.materiais || [])
      .filter((m) => m.material_id)
      .forEach((m) => {
        linhas.push([
          nomeItem,
          [m.codigo, m.descricao || `Material #${m.material_id}`].filter(Boolean).join(" — "),
          `${formatNumero(Number((m.quantidade || 0) * fator).toFixed(2))} ${m.unidade || "un"}`,
        ]);
      });
  });
  if (linhas.length) return linhas;

  const reservas = Array.isArray(op?.reserva_estoques) ? op.reserva_estoques : [];
  return reservas.map((r) => {
    const m = matPorId?.[r.material_id] || {};
    const nome = [m.codigo, m.nome].filter(Boolean).join(" — ") || `Material #${r.material_id}`;
    return [
      "—",
      nome,
      `${formatNumero(Number(r.quantidade_reservada || 0))} ${m.unidade || "un"}${r.lote ? ` · Lote ${r.lote}` : ""}`,
    ];
  });
}

// 01. Ordem de Produção (OP) — documento mestre de oficina.
export default async function gerarOrdemProducaoPdf(op, org = {}, matPorId = {}) {
  const doc = criarDocFicha();
  const ano = new Date().getFullYear();
  const numero = op?.numero || (op?.id ? `OP-${op.id}` : "OP");
  const estado = ESTADO_LABEL[op?.estado || op?.status] || texto(op?.estado || op?.status).toUpperCase();
  const clienteDados = op?.clienteDados || (op?.cliente && typeof op.cliente === "object" ? op.cliente : null);
  const nomeCliente = (clienteDados?.nome || clienteDados?.empresa || texto(op?.cliente) || "—").trim() || "—";

  let y = cabecalhoProducao(doc, org, {
    submenu: "01/06",
    codigo: `UN01-PRD-F01/${ano}`,
    titulo: "01. Ordem de Produção (OP) — Documento Mestre de Oficina",
    subtitulo: "Disparo automático pós-cabimentação (Módulo Comercial)  |  Arquivo Físico: Gaveta 02 — Pasta G2-01",
  });

  // 1. Identificação da ordem e vínculo comercial
  y = secaoProducao(doc, 1, "Identificação da Ordem e Vínculo Comercial", y);
  const itens = Array.isArray(op?.orcamentoDados?.orcamento_items) ? op.orcamentoDados.orcamento_items : [];
  const produto = itens.length
    ? itens.map((it) => it.descricao).filter(Boolean).join("; ")
    : op?.produto || op?.orcamentoDados?.especificacao?.produto || "—";
  y = campos2Ficha(
    doc,
    [
      [["N.º Ordem de Produção", numero], ["Encomenda / Orçamento", op?.orcamentoDados?.numero || op?.orcamento_numero || "—"]],
      [["Cliente / Entidade", nomeCliente], ["Estado da Ordem", estado]],
      [["Tiragem Aprovada", op?.quantidade != null && op?.quantidade !== "" ? `${formatNumero(op.quantidade)} Unidades` : "—"], ["Data de Abertura", dataFicha(op?.data_entrada || op?.dataEntrada || op?.createdAt)]],
      [["Prazo de Entrega (SLA)", dataFicha(op?.data_entrega || op?.dataEntrega)], ["Responsável / Operador", op?.operador || op?.responsavel || "—"]],
    ],
    y
  );
  y = campoLinhaFicha(doc, "Produto / Trabalho", produto, y);
  y += 1;

  // 2. Especificações técnicas, produtos, serviços e materiais
  y = secaoProducao(doc, 2, "Especificações Técnicas de Impressão e Imposição", y);
  const specs = op?.orcamentoDados?.especificacao || op?.especificacao || {};
  const entradas = Object.entries(specs).filter(([k, v]) => k && v && k !== "produto");
  if (entradas.length) {
    const pares = [];
    for (let i = 0; i < entradas.length; i += 2) {
      const a = [entradas[i][0], String(entradas[i][1])];
      const b = entradas[i + 1] ? [entradas[i + 1][0], String(entradas[i + 1][1])] : null;
      pares.push(b ? [a, b] : [a]);
    }
    y = campos2Ficha(doc, pares, y);
  } else {
    y = caixaTextoFicha(doc, "Sem especificação técnica registada no orçamento vinculado.", y);
  }

  const produtos = itens.length
    ? itens
    : op?.produto
      ? [{ descricao: op.produto, quantidade: op.quantidade }]
      : [];
  if (produtos.length) {
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Produto / Trabalho", "Qtd"],
      body: produtos.map((it) => [it.descricao || "—", formatNumero(it.quantidade)]),
      columnStyles: { 0: { fontStyle: "bold" }, 1: { halign: "center", cellWidth: 28 } },
    });
  }

  const servicos = Array.isArray(op?.orcamentoDados?.servicos) ? op.orcamentoDados.servicos : [];
  if (servicos.length) {
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Serviço", "Trabalhadores", "Prazo", "Duração"],
      body: servicos.map((sv) => {
        const prazoExecucao = sv.prazoExecucao ?? sv.prazo_execucao ?? 1;
        const unidade = sv.prazoUnidade || sv.prazo_unidade || "dias";
        const duracaoHoras = sv.duracaoHoras ?? sv.duracao_horas ?? 0;
        const prazoLabel = unidade === "horas" ? "hora" : unidade === "minutos" ? "minuto" : "dia";
        const plural = Number(prazoExecucao) !== 1;
        return [
          sv.descricao || "—",
          sv.mob != null && sv.mob !== "" ? String(sv.mob) : "—",
          `${prazoExecucao} ${prazoLabel}${plural ? "s" : ""}`,
          duracaoHoras ? `${duracaoHoras}h` : "—",
        ];
      }),
      columnStyles: { 0: { fontStyle: "bold" }, 1: { halign: "center", cellWidth: 24 }, 2: { halign: "center", cellWidth: 24 }, 3: { halign: "center", cellWidth: 22 } },
    });
  }

  const materiais = materiaisDaOrdem(op, matPorId);
  if (materiais.length) {
    y = tabelaFicha(doc, {
      startY: y,
      head: ["Serviço / Produto", "Material", "Qtd"],
      body: materiais,
      columnStyles: { 0: { fontStyle: "bold" }, 2: { halign: "center", cellWidth: 40 } },
    });
  }

  // 3. Instruções e notas
  y = secaoProducao(doc, 3, "Instruções de Execução e Notas de Oficina", y);
  y = caixaTextoFicha(doc, op?.observacoes || op?.notas || "—", y);

  y = assinaturasFicha(doc, y + 2, [
    { nome: "Lucas Chiwale Rodrigues", papel: "Coordenação UN-01" },
    { nome: op?.operador || "Planeamento & Controlo", papel: "Operador Responsável" },
    { nome: "Gabriel Mbangui (Gerente Geral)", papel: "Homologação • Gerência" },
  ]);

  finalizarProducao(doc, org);
  doc.save(`${String(numero).replace(/[^\w-]+/g, "_")}_ordem_producao.pdf`);
}
