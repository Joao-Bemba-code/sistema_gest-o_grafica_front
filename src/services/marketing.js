import api from "./api";

/* ── Leads & Triagem ─────────────────────────────────────────────── */

export async function listarLeads(params) {
  const { data } = await api.get("/marketing/leads", { params });
  return data;
}

export async function criarLead(dados) {
  const { data } = await api.post("/marketing/leads", dados);
  return data;
}

export async function atualizarLead(id, dados) {
  const { data } = await api.put(`/marketing/leads/${id}`, dados);
  return data;
}

export async function anularLead(id, motivo) {
  const { data } = await api.post(`/marketing/leads/${id}/anular`, { motivo });
  return data;
}

/* ── Campanhas & Divulgação ──────────────────────────────────────── */

export async function listarCampanhas(params) {
  const { data } = await api.get("/marketing/campanhas", { params });
  return data;
}

export async function criarCampanha(dados) {
  const { data } = await api.post("/marketing/campanhas", dados);
  return data;
}

export async function atualizarCampanha(id, dados) {
  const { data } = await api.put(`/marketing/campanhas/${id}`, dados);
  return data;
}

export async function anularCampanha(id, motivo) {
  const { data } = await api.post(`/marketing/campanhas/${id}/anular`, { motivo });
  return data;
}

/* ── Catálogos & Portefólio B2 ───────────────────────────────────── */

export async function listarCatalogos(params) {
  const { data } = await api.get("/marketing/catalogos", { params });
  return data;
}

export async function criarCatalogo(dados) {
  const { data } = await api.post("/marketing/catalogos", dados);
  return data;
}

export async function atualizarCatalogo(id, dados) {
  const { data } = await api.put(`/marketing/catalogos/${id}`, dados);
  return data;
}

export async function anularCatalogo(id, motivo) {
  const { data } = await api.post(`/marketing/catalogos/${id}/anular`, { motivo });
  return data;
}

/* ── Redes Sociais ───────────────────────────────────────────────── */

export async function listarPublicacoes(params) {
  const { data } = await api.get("/marketing/publicacoes", { params });
  return data;
}

export async function criarPublicacao(dados) {
  const { data } = await api.post("/marketing/publicacoes", dados);
  return data;
}

export async function atualizarPublicacao(id, dados) {
  const { data } = await api.put(`/marketing/publicacoes/${id}`, dados);
  return data;
}

export async function anularPublicacao(id, motivo) {
  const { data } = await api.post(`/marketing/publicacoes/${id}/anular`, { motivo });
  return data;
}

export async function sincronizarEstatisticas(id, link) {
  const { data } = await api.post(`/marketing/publicacoes/${id}/estatisticas`, link ? { link } : {});
  return data;
}

/* ── Chaves de acesso às redes sociais ───────────────────────────── */

export async function buscarConfiguracaoMarketing() {
  const { data } = await api.get("/marketing/configuracoes");
  return data;
}

export async function guardarConfiguracaoMarketing(dados) {
  const { data } = await api.put("/marketing/configuracoes", dados);
  return data;
}