import {
  criarDocFicha,
  cabecalhoFicha,
  secaoFicha,
  campos2Ficha,
  tabelaFicha,
  assinaturasFicha,
  finalizarFicha,
  dataFicha,
  kzFicha,
  somarDias,
} from "@/lib/fichaComercialPdf";

const ESTADO_FATURA = {
  em_analise: "Em análise",
  emitida: "Emitida",
  paga: "Paga",
  parcial: "Parcial",
  vencida: "Vencida",
  cancelada: "Anulada",
};

function diasEntre(inicio, fim) {
  if (!inicio || !fim) return null;
  const a = new Date(inicio);
  const b = new Date(fim);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
  return Math.max(0, Math.round((b - a) / 86400000));
}

// Ficha de acompanhamento pós-venda e cobrança (120 dias) de uma fatura.
export default async function gerarAcompanhamentoPdf(fatura, empresa = {}) {
  const doc = criarDocFicha();
  const cli = fatura.cliente && typeof fatura.cliente === "object" ? fatura.cliente : { nome: fatura.cliente || "" };
  const total = Number(fatura.total || fatura.valor) || 0;
  const pago = Number(fatura.valor_pago) || 0;
  const saldo = Math.max(0, total - pago);
  const protocolo = fatura.data_protocolo || fatura.data_emissao || fatura.data || fatura.createdAt;
  const vencimento = fatura.data_vencimento || somarDias(protocolo, 120);
  const diasDecorridos = diasEntre(protocolo, new Date());
  const dossier = fatura.dossier || `ACP-${fatura.numero || fatura.id || "—"}`;

  let y = cabecalhoFicha(doc, empresa, {
    submenu: "06: Acompanhamento",
    modelo: "UN03-COM-F06",
    titulo: "Ficha de Acompanhamento Pós-Venda e Cobrança (120 Dias)",
    meta: [
      `Dossier: ${dossier}`,
      `Fatura: ${fatura.numero || "—"}`,
      `Cliente: ${cli.nome || cli.empresa || "—"}`,
    ],
    estado: fatura.estado === "paga" ? "Liquidada" : `Em monitorização${diasDecorridos !== null ? ` (Dia ${Math.min(diasDecorridos, 120)}/120)` : ""}`,
  });

  // 1. Régua de monitorização financeira
  y = secaoFicha(doc, 1, "Régua de Monitorização Financeira (Ciclo Médio Público: 4 Meses)", y);
  const regua = [
    ["Dia 0", dataFicha(protocolo), "Fatura protocolada / emitida. Início da contagem oficial."],
    ["Dia 60", dataFicha(somarDias(protocolo, 60)), "1.º contacto de confirmação de entrada na Direção Financeira."],
    ["Dia 90", dataFicha(somarDias(protocolo, 90)), "Verificação da Ordem de Saque / liquidação."],
    ["Dia 120", dataFicha(vencimento), "Prazo limite esperado. Alerta de cobrança formal se pendente."],
  ];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Marco", "Data", "Diligência Prevista"],
    body: regua,
    columnStyles: {
      0: { cellWidth: 20, halign: "center", fontStyle: "bold" },
      1: { cellWidth: 26, halign: "center" },
      2: {},
    },
  });

  // 2. Histórico de diligências comerciais, pós-venda e cobrança
  y = secaoFicha(doc, 2, "Histórico de Diligências Comerciais, Pós-Venda e Cobrança", y);
  const historico = Array.isArray(fatura.historico) && fatura.historico.length
    ? fatura.historico.map((h) => [
        dataFicha(h.data),
        h.tipo || "—",
        h.descricao || "—",
        h.responsavel || "—",
      ])
    : [];
  if (fatura.data_pagamento || pago > 0) {
    historico.push([
      dataFicha(fatura.data_pagamento),
      "Pagamento",
      `Recebido ${kzFicha(pago)}${saldo > 0 ? `. Saldo em aberto: ${kzFicha(saldo)}.` : ". Fatura liquidada."}`,
      "Tesouraria • KSCP",
    ]);
  }
  if (fatura.data_emissao) {
    historico.unshift([
      dataFicha(fatura.data_emissao),
      "Protocolo Fatura",
      `Emissão da fatura ${fatura.numero || ""} para ${cli.nome || cli.empresa || "o cliente"}.`,
      "Administração",
    ]);
  }
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Data", "Tipo de Ação", "Descrição da Diligência", "Responsável"],
    body: historico.length ? historico : [["—", "—", "Sem diligências registadas.", "—"]],
    columnStyles: {
      0: { cellWidth: 24, halign: "center" },
      1: { cellWidth: 32, fontStyle: "bold" },
      2: {},
      3: { cellWidth: 40 },
    },
  });

  // 3. Indicadores de desempenho e venda cruzada
  y = secaoFicha(doc, 3, "Indicadores de Desempenho e Acompanhamento de Crédito", y);
  y = campos2Ficha(
    doc,
    [
      [
        ["Valor Total da Fatura", kzFicha(total)],
        ["Valor Liquidado", kzFicha(pago)],
      ],
      [
        ["Saldo em Aberto", kzFicha(saldo)],
        ["Prazo Limite de Liquidação", dataFicha(vencimento)],
      ],
      [
        ["Dias Decorridos", diasDecorridos !== null ? `${Math.min(diasDecorridos, 120)} de 120 Dias` : "—"],
        ["Estado de Crédito", saldo <= 0.005 ? "Liquidado (Sem Bloqueio)" : "Regular (Sem Bloqueio)"],
      ],
      [
        ["Estado da Fatura", ESTADO_FATURA[fatura.estado] || fatura.estado || "—"],
        ["Gestor de Conta / Responsável", fatura.responsavel || "—"],
      ],
    ],
    y
  );

  y = assinaturasFicha(doc, y + 4, [
    { nome: fatura.responsavel || "Área Comercial", papel: "Gestor de Conta • Comercial" },
    { nome: "Administração", papel: "Controlo de Cobrança • KSCP" },
    { nome: "Gerência Geral", papel: "Supervisão" },
  ]);

  finalizarFicha(doc, empresa, { submenu: "Acompanhamento" });
  doc.save(`Ficha_Acompanhamento_${String(fatura.numero || fatura.id || "documento").replace(/[^\w-]+/g, "_")}.pdf`);
}
