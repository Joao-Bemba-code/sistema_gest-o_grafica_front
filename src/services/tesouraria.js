import api from "./api";

export async function listarMovimentos(params = {}) {
  const { data } = await api.get("/tesouraria", { params });
  return data;
}

export async function buscarMovimento(id) {
  const { data } = await api.get(`/tesouraria/${id}`);
  return data;
}

export async function criarMovimento(dados) {
  const { data } = await api.post("/tesouraria", dados);
  return data;
}

export async function atualizarMovimento(id, dados) {
  const { data } = await api.put(`/tesouraria/${id}`, dados);
  return data;
}

export async function removerMovimento(id) {
  const { data } = await api.delete(`/tesouraria/${id}`);
  return data;
}

// Anula um movimento: o registo mantém-se e o saldo da conta é reposto.
export async function anularMovimento(id, motivo) {
  const { data } = await api.post(`/tesouraria/${id}/anular`, { motivo });
  return data;
}

// Conciliação bancária: marca/desmarca movimentos como conferidos com o extrato.
export async function conciliarMovimentos(ids, conciliado = true) {
  const { data } = await api.post("/tesouraria/conciliar", { ids, conciliado });
  return data;
}

export async function resumoTesouraria(params = {}) {
  const { data } = await api.get("/tesouraria/resumo", { params });
  return data;
}

// Alertas de crédito: limites, prazo, juro por atraso e desconto disponível.
export async function alertasDividas() {
  const { data } = await api.get("/tesouraria/alertas-dividas");
  return data;
}

// Administração desbloqueia/bloqueia o crédito de um cliente (sem exigir pagamento).
export async function desbloquearCredito(clienteId) {
  const { data } = await api.put(`/tesouraria/credito/${clienteId}/desbloquear`);
  return data;
}

export async function bloquearCredito(clienteId) {
  const { data } = await api.put(`/tesouraria/credito/${clienteId}/bloquear`);
  return data;
}

export async function exportarTesouraria(params = {}) {
  const { data } = await api.get("/tesouraria/exportar", { params, responseType: "blob" });
  return data;
}

export async function anexarFicheiros(movimentoId, ficheiros) {
  const form = new FormData();
  ficheiros.forEach((f) => form.append("anexos", f));
  const { data } = await api.post(`/tesouraria/${movimentoId}/anexos`, form, { timeout: 60000 });
  return data;
}

export async function removerAnexo(id) {
  const { data } = await api.delete(`/tesouraria/anexos/${id}`);
  return data;
}

// Abre o anexo (PDF/imagem) guardado na base de dados numa nova aba.
// Usa a API autenticada (o ficheiro já não está em /uploads público).
export async function abrirAnexo(id) {
  const janela = window.open("", "_blank");
  try {
    const res = await api.get(`/tesouraria/anexos/${id}`, { responseType: "blob" });
    const blob = res.data;
    const url = URL.createObjectURL(blob);
    if (janela) {
      janela.location.href = url;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    if (janela) janela.close();
    throw err;
  }
}
