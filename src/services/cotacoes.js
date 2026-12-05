import api from "./api";

export async function listar(params) {
  const { data } = await api.get("/cotacoes", { params });
  return data;
}

export async function criar(dados) {
  const { data } = await api.post("/cotacoes", dados);
  return data;
}

export async function atualizar(id, dados) {
  const { data } = await api.patch(`/cotacoes/${id}`, dados);
  return data;
}

export async function atualizarEstado(id, estado) {
  const { data } = await api.patch(`/cotacoes/${id}/estado`, { estado });
  return data;
}

export async function remover(id) {
  const { data } = await api.delete(`/cotacoes/${id}`);
  return data;
}

export async function anexarFicheiros(cotacaoId, ficheiros) {
  const form = new FormData();
  Array.from(ficheiros || []).forEach((f) => form.append("anexos", f));
  const { data } = await api.post(`/cotacoes/${cotacaoId}/anexos`, form, { timeout: 60000 });
  return data;
}

export async function removerAnexo(anexoId) {
  const { data } = await api.delete(`/cotacoes/anexos/${anexoId}`);
  return data;
}

export async function abrirAnexo(anexoId) {
  const res = await api.get(`/cotacoes/anexos/${anexoId}`, { responseType: "blob" });
  const tipo = res.headers?.["content-type"] || res.data?.type || "application/octet-stream";
  const blob = new Blob([res.data], { type: tipo });
  const url = window.URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => window.URL.revokeObjectURL(url), 60000);
}
