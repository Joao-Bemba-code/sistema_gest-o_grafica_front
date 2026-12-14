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

export async function listarDocumentos(importacaoId) {
  const { data } = await api.get(`/importacoes/${importacaoId}/documentos`);
  return data;
}

export async function anexarDocumento(importacaoId, tipo, ficheiro) {
  const form = new FormData();
  form.append("tipo", tipo);
  form.append("anexos", ficheiro);
  const { data } = await api.post(`/importacoes/${importacaoId}/documentos`, form, { timeout: 60000 });
  return data;
}

export async function removerDocumento(docId) {
  const { data } = await api.delete(`/importacoes/documentos/${docId}`);
  return data;
}

// Abre o documento guardado na base de dados numa nova aba.
export async function abrirDocumento(docId) {
  const janela = window.open("", "_blank");
  try {
    const res = await api.get(`/importacoes/documentos/${docId}`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    if (janela) {
      janela.location.href = url;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    if (janela) janela.close();
    throw err;
  }
}
