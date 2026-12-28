export const COR_PRIMARIA = [5, 150, 105];
export const COR_SECUNDARIA = [20, 40, 70];
export const COR_TEXTO = [51, 65, 85];
export const COR_SUAVE = [235, 245, 240];
export const COR_SERVICO = [124, 58, 237];
export const COR_LINHA = [204, 212, 220];
export const COR_FUNDO_ALTERNADO = [247, 250, 249];

// ─────────────────────────────────────────────────────────────
// PALETA DE MARCA — MONOCROMÁTICA (preto e branco)
// Usada nos documentos de faturação e orçamentos.
// ─────────────────────────────────────────────────────────────
export const COR_MARCA_PRINCIPAL = [26, 26, 26];
export const COR_MARCA_SECUNDARIO = [110, 110, 110];
export const COR_MARCA_TEXTO = [46, 46, 46];
export const COR_MARCA_FUNDO = [244, 244, 244];
export const COR_MARCA_CARTAO = [247, 247, 247];
export const COR_MARCA_LINHA = [205, 205, 205];
export const COR_MARCA_CINZA = [125, 125, 125];
export const MARGEM_MARCA = 14;
export const COR_BRANCO = [255, 255, 255];

export function formatKz(v) {
  const numero = Number(v || 0).toLocaleString("pt-AO").replace(/\s/g, "\u00A0");
  return `Kz ${numero}`;
}

export function formatNumero(v) {
  return Number(v || 0).toLocaleString("pt-AO").replace(/\s/g, "\u00A0");
}

export function formatarData(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("pt-AO");
  } catch {
    return String(d);
  }
}

export const TEMA_TABELA = {
  theme: "plain",
  styles: {
    fontSize: 8,
    textColor: COR_TEXTO,
    cellPadding: 2.5,
    valign: "middle",
    overflow: "linebreak",
  },
  headStyles: {
    fillColor: COR_PRIMARIA,
    textColor: [255, 255, 255],
    fontStyle: "bold",
    fontSize: 8,
    halign: "center",
    valign: "middle",
    cellPadding: 3,
  },
  alternateRowStyles: { fillColor: COR_FUNDO_ALTERNADO },
  margin: { left: 14, right: 14 },
};

// Tema de tabela da marca (preenchimento claro, linhas alternadas suaves)
export const TEMA_TABELA_MARCA = {
  theme: "plain",
  styles: {
    fontSize: 7.8,
    textColor: COR_MARCA_TEXTO,
    cellPadding: 2.2,
    valign: "middle",
    overflow: "linebreak",
  },
  headStyles: {
    fillColor: COR_MARCA_FUNDO,
    textColor: COR_MARCA_PRINCIPAL,
    fontStyle: "bold",
    fontSize: 7.8,
    halign: "center",
    valign: "middle",
    cellPadding: 2.5,
  },
  alternateRowStyles: { fillColor: [250, 250, 250] },
  margin: { left: 14, right: 14, top: 8, bottom: 8 },
  didDrawPage: (data) => {
    const d = data.doc;
    const pw = d.internal.pageSize.getWidth();
    if (data.pageNumber > 1) {
      d.setFillColor(...COR_MARCA_FUNDO);
      d.rect(0, 0, pw, 12, "F");
      if (d.marcaNome) {
        d.setTextColor(...COR_MARCA_PRINCIPAL);
        d.setFont("helvetica", "bold");
        d.setFontSize(8.5);
        d.text(d.splitTextToSize(String(d.marcaNome), 150)[0], 14, 9);
      }
    }
    d.setFont("helvetica", "normal");
    d.setFontSize(6.8);
    d.setTextColor(...COR_MARCA_CINZA);
    d.text(`Página ${data.pageNumber}`, pw - 14, d.internal.pageSize.getHeight() - 8, { align: "right" });
  },
};

export function cabecalhoPagina(doc, titulo, empresa = {}, direitos = []) {
  const pw = doc.internal.pageSize.getWidth();
  doc.setFillColor(...COR_PRIMARIA);
  doc.rect(0, 0, pw, 40, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(17);
  doc.setFont("helvetica", "bold");
  doc.text(empresa.nome || "KAMGEST", 14, 16);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  const contacto = [
    empresa.endereco || "",
    `NIF: ${empresa.nif || "—"}  |  Tel: ${empresa.telefone || "—"}  |  Email: ${empresa.email || "—"}`,
  ].filter(Boolean);
  contacto.forEach((linha, i) => doc.text(linha, 14, 23 + i * 5));

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(titulo, pw - 14, 16, { align: "right" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  direitos.forEach((linha, i) => doc.text(linha, pw - 14, 24 + i * 6, { align: "right" }));
}

export function rodape(doc, texto = "Documento gerado por KAMGEST") {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(160, 170, 180);
  doc.text(`Página ${doc.internal.getNumberOfPages()}`, pw - 14, ph - 8, { align: "right" });
  doc.text(texto, 14, ph - 8);
}

// Rodapé monocromático de marca (usado nos relatórios)
export function rodapeMarca(doc, texto = "Documento gerado por KAMGEST") {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...COR_MARCA_CINZA);
  doc.text(`Página ${doc.internal.getNumberOfPages()}`, pw - MARGEM_MARCA, ph - 8, { align: "right" });
  doc.text(texto, MARGEM_MARCA, ph - 8);
}

// ─────────────────────────────────────────────────────────────
// LOGO
// ─────────────────────────────────────────────────────────────
function origemApi() {
  return (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").replace(/\/api$/, "");
}

export async function carregarLogo(org) {
  if (!org?.logo_url) return null;
  try {
    const resp = await fetch(`${origemApi()}${org.logo_url}`);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    if (!blob.type.startsWith("image")) return null;
    const data = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (!data) return null;
    const formato = data.startsWith("data:image/jpeg") ? "JPEG" : "PNG";
    const dims = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.width, h: img.height });
      img.onerror = () => resolve(null);
      img.src = data;
    });
    if (!dims?.w || !dims?.h) return null;
    return { data, formato, w: dims.w, h: dims.h };
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// CABEÇALHO DE MARCA (claro/preto: logotipo + título)
// ─────────────────────────────────────────────────────────────
export async function desenharCabecalhoMarca(doc, { titulo = "", empresa = {}, direitos = [], avatar = null }) {
  const pw = doc.internal.pageSize.getWidth();

  let logo = null;
  try {
    logo = await carregarLogo(empresa);
  } catch {
    logo = null;
  }

  // Logo à esquerda (com fallback: inicial em caixa com contorno)
  const box = 20;
  const boxX = MARGEM_MARCA;
  const boxY = 10;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(boxX, boxY, box, box, 2.5, 2.5, "F");
  if (logo && logo.data) {
    const escala = Math.min((box - 4) / logo.w, (box - 4) / logo.h);
    const lw = logo.w * escala;
    const lh = logo.h * escala;
    doc.addImage(logo.data, logo.formato, boxX + (box - lw) / 2, boxY + (box - lh) / 2, lw, lh);
  } else {
    doc.setTextColor(...COR_MARCA_PRINCIPAL);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.text((empresa.nome || "C").trim().charAt(0).toUpperCase(), boxX + box / 2, boxY + box / 2 + 5, { align: "center" });
  }

  // Nome e contactos da empresa. A coluna esquerda é limitada pela largura do
  // título, para nunca invadir o título nem os metadados do lado direito
  // (evita letras sobrepostas com nomes de empresa longos).
  const textoX = boxX + box + 8;
  doc.marcaNome = empresa.nome || "KAMGEST";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  const larguraTitulo = doc.getTextWidth(String(titulo || "").toUpperCase());
  const reservaAvatar = avatar && avatar.data ? 16 : 0;
  const larguraColunaEsquerda = Math.max(40, pw - MARGEM_MARCA - larguraTitulo - textoX - 12 - reservaAvatar);

  doc.setTextColor(...COR_MARCA_PRINCIPAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  const linhasNome = doc.splitTextToSize(empresa.nome || "KAMGEST", larguraColunaEsquerda).slice(0, 2);
  doc.text(linhasNome[0], textoX, 17.5);
  if (linhasNome[1]) doc.text(linhasNome[1], textoX, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...COR_MARCA_TEXTO);
  let ty = 25.5 + (linhasNome.length > 1 ? 4.3 : 0);
  const info = [
    empresa.endereco,
    `NIF: ${empresa.nif || "—"}   ·   Tel: ${empresa.telefone || "—"}   ·   Email: ${empresa.email || "—"}`,
  ].filter(Boolean);
  for (const l in info) {
    const partes = doc.splitTextToSize(info[l], larguraColunaEsquerda + 16);
    for (const p of partes.slice(0, 2)) {
      if (ty > 39.5) break;
      doc.text(p, textoX, ty);
      ty += 4.3;
    }
  }

  // Título do documento + metadados à direita
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  doc.setTextColor(...COR_MARCA_PRINCIPAL);
  doc.text(titulo.toUpperCase(), pw - MARGEM_MARCA, 18, { align: "right" });

  // Avatar (ex.: logo do cliente) à esquerda do título, circular e sem borda:
  // a imagem é recortada pelo círculo, cobrindo-o por inteiro.
  if (avatar && avatar.data) {
    const aBox = 12;
    const cx = pw - MARGEM_MARCA - larguraTitulo - aBox / 2 - 4;
    const cy = 12 + aBox / 2;
    const raio = aBox / 2;
    try {
      const w = Number(avatar.w) || aBox;
      const h = Number(avatar.h) || aBox;
      const escala = Math.max(aBox / w, aBox / h); // preenche todo o círculo (cover)
      const lw = w * escala;
      const lh = h * escala;
      doc.saveGraphicsState();
      doc.circle(cx, cy, raio, "D");
      doc.clip();
      doc.discardPath();
      doc.addImage(avatar.data, avatar.formato || "JPEG", cx - lw / 2, cy - lh / 2, lw, lh);
      doc.restoreGraphicsState();
    } catch {
      // imagem inválida: não desenha o avatar
    }
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.6);
  doc.setTextColor(...COR_MARCA_TEXTO);
  const larguraDireita = Math.max(40, pw - MARGEM_MARCA - (textoX + larguraColunaEsquerda + 16) - 6);
  let ry = 26;
  (direitos || []).slice(0, 3).forEach((l) => {
    const partes = doc.splitTextToSize(String(l ?? ""), larguraDireita).slice(0, 1);
    if (partes[0]) doc.text(partes[0], pw - MARGEM_MARCA, ry, { align: "right" });
    ry += 5.4;
  });

  return { yInicio: 50, logo };
}

// Marca de água suave com o logotipo
export function desenharMarcaDeAgua(doc, logo) {
  if (!logo || !logo.data) return;
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const alvo = 80;
  const escala = alvo / Math.max(logo.w, logo.h);
  const lw = logo.w * escala;
  const lh = logo.h * escala;
  const x = (pw - lw) / 2;
  const y = ph / 2 - lh / 2 - 8;
  doc.setGState(new doc.GState({ opacity: 0.07 }));
  doc.addImage(logo.data, logo.formato, x, y, lw, lh, undefined, "FAST");
  doc.setGState(new doc.GState({ opacity: 1 }));
}

// Título de secção (marcador de contorno + texto)
export function tituloSecaoMarca(doc, texto, x, y) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  doc.setTextColor(...COR_MARCA_PRINCIPAL);
  doc.text(texto.toUpperCase(), x + 7.5, y, { charSpace: 0.25 });
  return y + 3.5;
}

// Caixa de totais (cartão com destaque no total)
export function caixaTotaisMarca(doc, x, y, w, { linhas = [], rotulo = "RESUMO", totalLabel = "TOTAL:", total = "" }) {
  const h = 8 + linhas.length * 6 + 14;
  doc.setFillColor(...COR_MARCA_CARTAO);
  doc.roundedRect(x, y, w, h, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.4);
  doc.setTextColor(...COR_MARCA_SECUNDARIO);
  doc.text(rotulo.toUpperCase(), x + 6, y + 5.5);
  let ty = y + 11.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.3);
  doc.setTextColor(...COR_MARCA_TEXTO);
  for (const r of linhas) {
    doc.setFont(r.bold ? "helvetica" : "helvetica", r.bold ? "bold" : "normal");
    doc.text(r.label, x + 6, ty);
    doc.setFont("helvetica", "bold");
    doc.text(r.value, x + w - 6, ty, { align: "right" });
    ty += 6;
  }
  const linhaTotal = y + h - 11;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x + 3, linhaTotal, w - 6, 10, 2, 2, "F");
  doc.setTextColor(...COR_MARCA_PRINCIPAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(totalLabel, x + 6, linhaTotal + 7);
  doc.text(total, x + w - 6, linhaTotal + 7, { align: "right" });
  return h;
}

// Caixa de dados do cliente
export function caixaClienteMarca(doc, x, y, w, cli) {
  const dados = cli || {};
  const nome = String(dados.nome || dados.razao_social || "").trim() || "—";
  const empresa = String(dados.empresa || dados.nome_comercial || "").trim();
  const temEmpresa = Boolean(empresa) && empresa.toLowerCase() !== nome.toLowerCase();
  // Número principal do cliente: telefone, senão WhatsApp, senão o contacto
  // directo. Sem isto, clientes cujo número está noutro campo saíam sem
  // contacto nos documentos.
  const telefone = String(dados.telefone || dados.whatsapp || dados.pessoa_telefone || "").trim();

  // Nome e empresa em linhas separadas: nomes compridos deixavam de mostrar
  // a empresa porque só a primeira linha do texto era impressa.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  const nomeLinhas = doc.splitTextToSize(nome, w - 20).slice(0, 2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const empresaLinhas = temEmpresa ? doc.splitTextToSize(empresa, w - 20).slice(0, 2) : [];

  const info = [
    dados.nif && `NIF: ${dados.nif}`,
    telefone && `Tel: ${telefone}`,
    dados.email && `Email: ${dados.email}`,
  ].filter(Boolean);
  doc.setFontSize(8.2);
  const infoLinha = info.length ? doc.splitTextToSize(info.join("   ·   "), w - 20)[0] : "";
  const enderecoLinha = dados.endereco ? doc.splitTextToSize(String(dados.endereco), w - 20)[0] : "";

  const h = 14 + nomeLinhas.length * 5.2 + empresaLinhas.length * 4.8 +
    (infoLinha ? 5 : 0) + (enderecoLinha ? 4.6 : 0) + 2;

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x, y, w, h, 2.5, 2.5, "F");
  doc.setFillColor(...COR_MARCA_FUNDO);
  doc.roundedRect(x, y, 2.4, h, 1, 1, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...COR_MARCA_SECUNDARIO);
  doc.text("DADOS DO CLIENTE", x + 9, y + 6.5);

  let cy = y + 11.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...COR_MARCA_TEXTO);
  for (const linha of nomeLinhas) {
    cy += 5.2;
    doc.text(linha, x + 9, cy);
  }
  if (empresaLinhas.length) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...COR_MARCA_SECUNDARIO);
    for (const linha of empresaLinhas) {
      cy += 4.8;
      doc.text(linha, x + 9, cy);
    }
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(...COR_MARCA_TEXTO);
  if (infoLinha) {
    cy += 5;
    doc.text(infoLinha, x + 9, cy);
  }
  if (enderecoLinha) {
    cy += 4.6;
    doc.text(enderecoLinha, x + 9, cy);
  }
  return h;
}

// Caixa de dados bancários
export function caixaBancariaMarca(doc, x, y, w, empresa) {
  const h = 26;
  doc.setFillColor(...COR_MARCA_FUNDO);
  doc.roundedRect(x, y, w, h, 2.5, 2.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...COR_MARCA_PRINCIPAL);
  doc.text("DADOS PARA PAGAMENTO", x + 6, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.3);
  doc.setTextColor(...COR_MARCA_TEXTO);
  const linhas = [];
  if (empresa.banco_nome) linhas.push(`Banco: ${empresa.banco_nome}`);
  if (empresa.banco_conta) linhas.push(`Conta: ${empresa.banco_conta}`);
  if (empresa.banco_iban) linhas.push(`IBAN: ${empresa.banco_iban}`);
  doc.text(linhas.length ? linhas.join("   ·   ") : "Dados bancários disponíveis mediante solicitação.", x + 6, y + 13.5);
  doc.text("Transferência BIM, Multicaixa ou outro meio de pagamento.", x + 6, y + 20);
  return h;
}

// Linhas de assinatura (responsável + cliente)
export function assinaturaMarca(doc, y, rotulos = ["Assinatura do Responsável", "Assinatura do Cliente"]) {
  const pw = doc.internal.pageSize.getWidth();
  const meio = pw / 2;
  doc.setDrawColor(...COR_MARCA_LINHA);
  doc.line(MARGEM_MARCA, y, meio - 15, y);
  doc.line(meio + 15, y, pw - MARGEM_MARCA, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...COR_MARCA_CINZA);
  const esquerda = MARGEM_MARCA + (meio - 15 - MARGEM_MARCA) / 2;
  const direita = meio + 15 + (pw - MARGEM_MARCA - (meio + 15)) / 2;
  doc.text(rotulos[0] || "", esquerda, y + 4.5, { align: "center" });
  doc.text(rotulos[1] || "", direita, y + 4.5, { align: "center" });
}

// ─────────────────────────────────────────────────────────────
// HELPERS DE MARCA PARTILHADOS (relatórios e acompanhamento)
// ─────────────────────────────────────────────────────────────
const LARGURA_A4 = 210;
export const LARGURA_UTIL_MARCA = LARGURA_A4 - MARGEM_MARCA * 2;

// Distribui larguras proporcionalmente garantindo soma exacta = largura útil
export function colunasProporcionaisMarca(pesos, opcoes = {}) {
  if (!Array.isArray(pesos) || pesos.length === 0) return {};
  const totalPeso = pesos.reduce((s, p) => s + Math.max(0, Number(p) || 0), 0) || 1;
  const estilos = {};
  let acumulado = 0;
  pesos.forEach((peso, i) => {
    let largura;
    if (i === pesos.length - 1) {
      largura = +(LARGURA_UTIL_MARCA - acumulado).toFixed(2);
    } else {
      largura = +((LARGURA_UTIL_MARCA * peso) / totalPeso).toFixed(2);
      acumulado += largura;
    }
    const extra = opcoes[i] || {};
    estilos[i] = { cellWidth: largura, ...extra };
  });
  return estilos;
}

// Cartões de indicadores (KPI) no estilo de marca
export function desenharKpisMarca(doc, y, kpis) {
  const totalW = LARGURA_UTIL_MARCA;
  const gap = 6;
  const lista = Array.isArray(kpis) && kpis.length > 0 ? kpis : [{ label: "—", value: "—" }];
  const n = lista.length;
  const cardW = (totalW - gap * (n - 1)) / n;
  const cardH = 15.5;

  lista.forEach((k, i) => {
    const x = MARGEM_MARCA + i * (cardW + gap);
    doc.setFillColor(...COR_MARCA_CARTAO);
    doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.4);
    doc.setTextColor(...COR_MARCA_SECUNDARIO);
    doc.text(String(k.label || "").toUpperCase(), x + 5, y + 5, { maxWidth: cardW - 10 });
    doc.setFontSize(10.5);
    doc.setTextColor(...COR_MARCA_PRINCIPAL);
    doc.text(String(k.value), x + 5, y + 11.5, { maxWidth: cardW - 10 });
  });
  return y + cardH + 5;
}

// Banda de identificação da organização (logotipo + nome) no topo das fichas
// em papel (PAT-FIC, PAT-INV, PAT-TER, PAT-MAN...). Devolve o Y onde começa o
// cabeçalho do modelo.
export async function desenharBandaOrganizacao(doc, org = {}, margem = 12) {
  const pw = doc.internal.pageSize.getWidth();
  const y = 8;
  const box = 12;
  let logo = null;
  try {
    logo = await carregarLogo(org);
  } catch {
    logo = null;
  }
  doc.setTextColor(17, 17, 17);
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.25);
  if (logo && logo.data) {
    const escala = Math.min(box / logo.w, box / logo.h);
    const lw = logo.w * escala;
    const lh = logo.h * escala;
    doc.addImage(logo.data, logo.formato, margem + (box - lw) / 2, y + (box - lh) / 2, lw, lh);
  } else {
    doc.rect(margem, y, box, box);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(String(org.nome || "K").trim().charAt(0).toUpperCase(), margem + box / 2, y + 8.2, { align: "center" });
  }
  const textoX = margem + box + 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  const linhas = doc.splitTextToSize(String(org.nome || "KAMGEST"), pw - margem - textoX).slice(0, 2);
  doc.text(linhas[0], textoX, y + 5);
  if (linhas[1]) doc.text(linhas[1], textoX, y + 9.5);
  doc.line(margem, y + box + 2.5, pw - margem, y + box + 2.5);
  return y + box + 6;
}

// Rodapé de marca desenhado em todas as páginas
export function finalizarComRodapeMarca(doc) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const total = doc.internal.getNumberOfPages();
  const data = formatarData(new Date());
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) {
      doc.setFillColor(...COR_MARCA_FUNDO);
      doc.rect(0, 0, pw, 12, "F");
      doc.setTextColor(...COR_MARCA_PRINCIPAL);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text(doc.splitTextToSize(String(doc.marcaNome || ""), 150)[0], MARGEM_MARCA, 9);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.8);
    doc.setTextColor(...COR_MARCA_CINZA);
    doc.text(`Página ${p}`, pw - MARGEM_MARCA, ph - 8, { align: "right" });
    doc.setFontSize(7);
    doc.text(`Documento gerado por KAMGEST em ${data}`, pw / 2, ph - 9, { align: "center" });
  }
}