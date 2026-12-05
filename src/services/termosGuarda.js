import api from "./api";

export async function listar(params = {}) {
  const { data } = await api.get("/termos-guarda", { params });
  return Array.isArray(data) ? data : data?.data || [];
}

export async function criar(dados) {
  const { data } = await api.post("/termos-guarda", dados);
  return data;
}

export async function devolver(id, dados) {
  const { data } = await api.post(`/termos-guarda/${id}/devolver`, dados);
  return data;
}
