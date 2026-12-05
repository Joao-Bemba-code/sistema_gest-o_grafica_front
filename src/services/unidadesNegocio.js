import { api } from "./api";

export async function listarUnidadesNegocio() {
  const { data } = await api.get("/unidades-negocio");
  return Array.isArray(data) ? data : data?.data ?? [];
}

export async function criarUnidadeNegocio(dados) {
  const { data } = await api.post("/unidades-negocio", dados);
  return data;
}

export async function atualizarUnidadeNegocio(id, dados) {
  const { data } = await api.put(`/unidades-negocio/${id}`, dados);
  return data;
}

export async function removerUnidadeNegocio(id) {
  const { data } = await api.delete(`/unidades-negocio/${id}`);
  return data;
}