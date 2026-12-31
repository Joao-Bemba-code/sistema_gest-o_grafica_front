import api from "./api";

export async function listarFechos() {
  const { data } = await api.get("/comissoes");
  return data;
}

export async function guardarFecho(dados) {
  const { data } = await api.post("/comissoes", dados);
  return data;
}

export async function removerFecho(id) {
  const { data } = await api.delete(`/comissoes/${id}`);
  return data;
}
