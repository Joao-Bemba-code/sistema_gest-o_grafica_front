import api from "./api";

export async function listar(params) {
  const { data } = await api.get("/importacoes", { params });
  return data;
}

export async function buscar(id) {
  const { data } = await api.get(`/importacoes/${id}`);
  return data;
}

export async function criar(dados) {
  const { data } = await api.post("/importacoes", dados);
  return data;
}

export async function atualizar(id, dados) {
  const { data } = await api.put(`/importacoes/${id}`, dados);
  return data;
}

export async function remover(id) {
  const { data } = await api.delete(`/importacoes/${id}`);
  return data;
}
