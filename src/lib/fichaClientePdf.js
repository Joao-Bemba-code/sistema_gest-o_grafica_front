import {
  criarDocFicha,
  cabecalhoFicha,
  secaoFicha,
  campos2Ficha,
  campoLinhaFicha,
  tabelaFicha,
  caixaTextoFicha,
  assinaturasFicha,
  finalizarFicha,
  dataFicha,
  kzFicha,
} from "@/lib/fichaComercialPdf";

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
  const doc = criarDocFicha();
  const codigo = cliente.codigo || (cliente.id ? `CLI-${cliente.id}` : "—");
  const estado = estadoDoCliente(cliente);

  let y = cabecalhoFicha(doc, empresa, {
    submenu: "01: Cliente",
    modelo: "UN03-COM-F01",
    titulo: "Ficha de Cadastro e Qualificação de Cliente (Entidade)",
    meta: [
      `Código de Registo: ${codigo}`,
      `Data de Abertura: ${dataFicha(cliente.createdAt || cliente.created_at || cliente.data_abertura)}`,
      `Gestor de Conta: ${cliente.responsavel_comercial || "—"}`,
    ],
    estado,
  });

  // 1. Identificação jurídica e institucional
  y = secaoFicha(doc, 1, "Identificação Jurídica e Institucional", y);
  y = campos2Ficha(
    doc,
    [
      [["Denominação Oficial / Razão Social", cliente.nome || cliente.empresa], ["NIF / Identificação Fiscal", cliente.nif]],
      [
        ["Natureza Jurídica e Sector", [cliente.tipo_cliente, cliente.setor_atividade].filter(Boolean).join(" — ")],
        ["Nome Comercial", cliente.nome_comercial || cliente.empresa],
      ],
    ],
    y
  );
  y = campoLinhaFicha(doc, "Endereço Sede / Local de Entrega", moradaDoCliente(cliente), y);
  y = campos2Ficha(
    doc,
    [
      [
        ["Telefone / E-mail Institucional", [cliente.telefone || cliente.whatsapp, cliente.email].filter(Boolean).join(" | ")],
        ["Província / Município", [cliente.provincia, cliente.municipio].filter(Boolean).join(" / ")],
      ],
    ],
    y
  );
  y += 1;

  // 2. Pontos focais e interlocutores autorizados
  y = secaoFicha(doc, 2, "Pontos Focais e Interlocutores Autorizados", y);
  const focais = [];
  if (cliente.pessoa_contacto) {
    focais.push([
      cliente.pessoa_contacto,
      cliente.pessoa_funcao || "—",
      cliente.pessoa_telefone || "—",
      cliente.pessoa_email || "—",
    ]);
  }
  if (cliente.whatsapp && cliente.whatsapp !== cliente.pessoa_telefone && !cliente.pessoa_contacto) {
    focais.push([cliente.nome || "—", "Contacto geral", cliente.whatsapp, cliente.email || "—"]);
  }
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Nome Completo", "Cargo / Departamento", "Telefone / WhatsApp", "E-mail Directo"],
    body: focais,
    columnStyles: {
      0: { fontStyle: "bold" },
      2: { halign: "center" },
    },
  });

  // 3. Parâmetros comerciais, crédito e histórico consolidado
  y = secaoFicha(doc, 3, "Parâmetros Comerciais, Crédito e Histórico Consolidado", y);
  const limite = Number(cliente.limite_credito) > 0 ? kzFicha(cliente.limite_credito) : "—";
  y = campos2Ficha(
    doc,
    [
      [["Plafond de Crédito Aprovado", limite], ["Categoria & Regime de Crédito", cliente.categoria]],
      [
        ["Unidade de Negócio", cliente.unidade_negocio],
        ["Estado do Cadastro", estado === "ACTIVO" ? "Activo / Homologado" : estado],
      ],
      [
        ["Prazo Médio de Liquidação", cliente.prazo_pagamento || cliente.condicoes_pagamento],
        ["Responsável Comercial", cliente.responsavel_comercial],
      ],
    ],
    y
  );
  y += 1;
  if (cliente.observacoes) {
    y = caixaTextoFicha(doc, cliente.observacoes, y);
  }

  // 4. Documentação de conformidade arquivada no sistema
  y = secaoFicha(doc, 4, "Documentação de Conformidade Arquivada no Sistema", y);
  const docs = Array.isArray(documentos) ? documentos : [];
  const linhasDocs = docs.length
    ? docs.map((d) => [
        d.nome_original || "—",
        d.referencia || `DOC-CLI-${d.id || "—"}`,
        dataFicha(d.createdAt || d.created_at || d.data),
        d.anulado ? "Anulado" : "Validado e anexado (PDF)",
      ])
    : [["Nenhum documento associado.", "—", "—", "—"]];
  y = tabelaFicha(doc, {
    startY: y,
    head: ["Documento / Comprovativo", "Referência", "Data", "Estado no KAMGEST 1.0"],
    body: linhasDocs,
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { cellWidth: 32 },
      2: { cellWidth: 22, halign: "center" },
      3: { cellWidth: 48 },
    },
  });

  y += 2;
  assinaturasFicha(doc, y, [
    { nome: cliente.responsavel_comercial || "Área Comercial", papel: "Técnica Comercial" },
    { nome: cliente.pessoa_contacto || "—", papel: "Validação do Cliente" },
  ]);

  finalizarFicha(doc, empresa, { submenu: "Cliente" });
  doc.save(`Ficha_Cliente_${codigo.replace(/[^\w-]+/g, "_")}.pdf`);
}
