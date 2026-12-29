import api from "./api";

export async function listar(params) {
  const { data } = await api.get("/pedidos", { params });
  return data;
}

// Alçada de aprovação e regra de cotações obrigatórias (definidas em Configurações).
export async function obterParametros() {
  const { data } = await api.get("/pedidos/parametros");
  return data;
}

export async function criar(dados) {
  const { data } = await api.post("/pedidos", dados);
  return data;
}

export async function cancelar(id) {
  const { data } = await api.post(`/pedidos/${id}/cancelar`);
  return data;
}

export async function aprovar(id) {
  const { data } = await api.post(`/pedidos/${id}/aprovar`);
  return data;
}

export async function rejeitar(id, motivo) {
  const { data } = await api.post(`/pedidos/${id}/rejeitar`, { motivo });
  return data;
}

export async function enviar(id) {
  const { data } = await api.post(`/pedidos/${id}/enviar`);
  return data;
}

export async function receber(id, itens) {
  const { data } = await api.post(`/pedidos/${id}/receber`, { itens });
  return data;
}

// Pagamento de fornecedor (à vista ou liquidação de crédito). Ação do
// Financeiro: indica o banco/conta de onde sai o dinheiro.
export async function pagar(id, dados) {
  const { data } = await api.post(`/pedidos/${id}/pagar`, dados);
  return data;
}

// Estorno (reversão) do pagamento: anula a saída na Tesouraria e repõe o
// saldo da conta e o valor em falta na encomenda.
export async function estornarPagamento(id, dados = {}) {
  const { data } = await api.post(`/pedidos/${id}/estornar-pagamento`, dados);
  return data;
}
