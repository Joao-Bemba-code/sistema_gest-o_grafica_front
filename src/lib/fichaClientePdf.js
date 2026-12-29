import {
  MARGEM,
  PRETO,
  BRANCO,
  CINZA_TEXTO,
  TEXTO,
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
  dataPT,
  kz,
} from "@/lib/fichaModeloComercialPdf";

// Modelo oficial UN03-COM-F01/2026 — Ficha de Cadastro e Qualificação de
// Entidade Cliente (Módulo Comercial). Reproduz a página 1 do modelo
// "Fichas_6_Submenus_Modulo_Comercial".

function estadoDoCliente(cliente) {
  if (cliente.anulado) return "ANULADO";
  return cliente.ativo === false ? "INACTIVO" : "ACTIVO";
}

function moradaDoCliente(cliente) {
  if (cliente.endereco) return cliente.endereco;
  const partes = [
    cliente.rua,
    cliente.numero_porta ? `N.º ${cliente.numero_porta}` : null,
    cliente.bairro,
    cliente.municipio,
    cliente.provincia,
  ].filter(Boolean);
  return partes.length ? partes.join(", ") : "—";
}

export default async function gerarFichaClientePdf(cliente, empresa = {}, documentos = []) {
  const doc = criarDocModelo();
  const codigo = cliente.codigo || (cliente.id ? `CLI-${cliente.id}` : "—");
  const estado = estadoDoCliente(cliente);
  const modelo = "UN03-COM-F01/2026";
  const org = await prepararEmpresa(empresa);

  let y = cabecalhoModelo(doc, org, {
    submenu: "01/06: Cliente",
    modelo,
    registo: codigo,
    estado,
    titulo: "Ficha de Cadastro e Qualificação de Entidade Cliente",
    descricao:
      "Registo institucional, enquadramento orçamental SIGFE, plafond de crédito e pontos focais autorizados.",
  });

  // 1. Identificação institucional da entidade
  y = bandaSecao(doc, 1, "Identificação Institucional da Entidade", y);
  y = grelhaCampos(
    doc,
    y,
    [
      [
        campoRotulo("Código Cliente:"),
        codigo,
        campoRotulo("Tipo de Entidade:"),
        celulaPreta(String(cliente.tipo_cliente || "—").toUpperCase()),
      ],
      [campoRotulo("Designação Oficial:"), { content: cliente.nome || cliente.empresa || "—", colSpan: 3 }],
      [
        campoRotulo("NIF Institucional:"),
        cliente.nif || "—",
        campoRotulo("Unidade Orçamental (UO):"),
        cliente.unidade_orcamental || "—",
      ],
      [
        campoRotulo("Órgão Tutelar:"),
        cliente.orgao_tutelar || "—",
        campoRotulo("Província / Município:"),
        [cliente.provincia, cliente.municipio].filter(Boolean).join(" / ") || "—",
      ],
      [campoRotulo("Endereço Sede:"), { content: moradaDoCliente(cliente), colSpan: 3 }],
    ],
    { 0: { cellWidth: 30 }, 1: { cellWidth: 62 }, 2: { cellWidth: 30 }, 3: { cellWidth: "auto" } }
  );
  y += 1;

  // 2. Pontos focais e contactos institucionais
  y = bandaSecao(doc, 2, "Pontos Focais e Contactos Institucionais", y);
  const focais = [];
  if (cliente.pessoa_contacto) {
    focais.push([
      cliente.pessoa_contacto,
      cliente.pessoa_funcao || "—",
      cliente.pessoa_telefone || cliente.whatsapp || "—",
      cliente.pessoa_email || cliente.email || "—",
      cliente.poder_assinatura || "—",
    ]);
  } else if (cliente.whatsapp || cliente.email || cliente.telefone) {
    focais.push([
      cliente.nome || "—",
      "Contacto geral",
      cliente.whatsapp || cliente.telefone || "—",
      cliente.email || "—",
      "—",
    ]);
  }
  y = tabelaPreta(
    doc,
    y,
    ["Nome do Ponto Focal", "Cargo / Departamento", "Telefone / WhatsApp", "E-mail Institucional", "Poder de Assinatura"],
    focais,
    {
      0: { cellWidth: 40, fontStyle: "bold" },
      1: { cellWidth: 46 },
      2: { cellWidth: 29, halign: "center" },
      3: { cellWidth: 38 },
      4: { cellWidth: "auto" },
    }
  );
  y += 1;

  // 3. Parâmetros financeiros, crédito e conformidade
  y = bandaSecao(doc, 3, "Parâmetros Financeiros, Crédito e Conformidade", y);
  const limite = Number(cliente.limite_credito) > 0 ? kz(cliente.limite_credito) : "—";
  const estadoCredito = estado === "ACTIVO" ? "ATIVO / SEM BLOQUEIO" : estado;
  const ultimaAtualizacao = dataPT(
    cliente.updatedAt || cliente.updateAt || cliente.data_cadastro || cliente.createdAt
  );
  const linhaCredito = 1;
  y = grelhaCampos(
    doc,
    y,
    [
      [
        campoRotulo("Plafond Aprovado:"),
        limite,
        campoRotulo("Prazo Médio Liquidação:"),
        cliente.prazo_pagamento || cliente.condicoes_pagamento || "—",
      ],
      [
        campoRotulo("Estado de Crédito:"),
        { content: estadoCredito, styles: { fontStyle: "bold" } },
        campoRotulo("Gestor Comercial:"),
        cliente.responsavel_comercial || "—",
      ],
      [
        campoRotulo("Exigência Sinal:"),
        cliente.exigencia_sinal || "—",
        campoRotulo("Última Actualização:"),
        ultimaAtualizacao,
      ],
    ],
    { 0: { cellWidth: 30 }, 1: { cellWidth: 62 }, 2: { cellWidth: 38 }, 3: { cellWidth: "auto" } },
    (data) => {
      // Caixa contornada à volta do estado de crédito, como no modelo.
      if (data.section !== "body" || data.row.index !== linhaCredito || data.column.index !== 1) return;
      const texto = String(data.cell.raw?.content ?? data.cell.raw ?? "");
      doc.setDrawColor(...PRETO);
      doc.setLineWidth(0.3);
      doc.rect(
        data.cell.x + 2,
        data.cell.y + 1.2,
        doc.getTextWidth(texto) + 3,
        data.cell.height - 2.4
      );
    }
  );
  if (cliente.observacoes) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(...TEXTO);
    const textoObs = `Observações: ${cliente.observacoes}`;
    const linhasObs = doc.splitTextToSize(textoObs, doc.internal.pageSize.getWidth() - MARGEM * 2);
    doc.text(linhasObs, MARGEM, y + 2);
    y += linhasObs.length * 3.4 + 3;
  }
  y += 1;

  // 4. Checklist documental do dossiê do cliente
  y = bandaSecao(doc, 4, "Checklist Documental do Dossiê do Cliente", y);
  const docs = Array.isArray(documentos) ? documentos : [];
  const linhasDocs = docs.length
    ? docs.map((d) => [
        d.nome_original || "—",
        d.anulado ? "Anulado" : "Anexado (PDF)",
        dataPT(d.createdAt || d.created_at || d.data),
        d.referencia || "—",
      ])
    : [["Nenhum documento anexado ao dossiê.", "—", "—", "—"]];
  y = tabelaPreta(
    doc,
    y,
    ["Documento Exigido", "Estado no KAMGEST 1.0", "Data Validação", "Observações de Controlo"],
    linhasDocs,
    {
      0: { cellWidth: 55, fontStyle: "bold" },
      1: { cellWidth: 42 },
      2: { cellWidth: 30, halign: "center" },
      3: { cellWidth: "auto" },
    }
  );

  y = blocoAssinaturas(doc, y, [
    { nome: cliente.responsavel_comercial || "—", papel: "Gestor Comercial" },
    { nome: "Serviços Centrais (KSCP)", papel: "Controlo Financeiro" },
    { nome: "Gabriel Mbangui", papel: "Homologação Gerência" },
  ]);
  void y;

  finalizarModelo(doc, org, { submenu: "01/06: Cliente", modelo, registo: codigo, estado });
  doc.save(`Ficha_Cliente_${codigo.replace(/[^\w-]+/g, "_")}.pdf`);
}
