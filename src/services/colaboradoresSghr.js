import api from "./api";

// Colaboradores do SGHR (Recursos Humanos). O pedido vai para o nosso backend
// (/api/integracoes/sghr/...), que guarda a chave da API do RH no servidor e
// mantém uma cópia local para pesquisa rápida.
// O tempo limite é maior porque a primeira consulta pode sincronizar o RH.

export async function listarColaboradoresSghr({ busca, estado, pagina, limite, signal } = {}) {
  const params = {};
  if (busca && String(busca).trim()) params.busca = String(busca).trim();
  if (estado) params.estado = estado;
  if (pagina) params.pagina = pagina;
  if (limite) params.limite = limite;
  const { data } = await api.get("/integracoes/sghr/colaboradores", {
    params,
    timeout: 120000,
    signal,
  });
  return {
    dados: Array.isArray(data?.dados) ? data.dados : [],
    paginacao: data?.paginacao || { pagina: 1, limite: 50, total: 0, total_paginas: 0 },
    integracao: data?.integracao || {},
  };
}

export async function obterEstadoSghr() {
  const { data } = await api.get("/integracoes/sghr/estado", { timeout: 30000 });
  return data;
}

export async function obterColaboradorSghr(id) {
  const { data } = await api.get(`/integracoes/sghr/colaboradores/${encodeURIComponent(id)}`, {
    timeout: 30000,
  });
  return data?.dados || null;
}

export async function sincronizarSghr(completa = false) {
  const { data } = await api.post(
    "/integracoes/sghr/sincronizar",
    { completa: !!completa },
    { timeout: 300000 }
  );
  return data;
}

// Dados do colaborador do RH no formato usado pelos campos do sistema.
export function colaboradorParaVinculo(c) {
  if (!c || !c.id) return null;
  return {
    sghr_id: c.id,
    nome_completo: c.nome_completo || "",
    numero_colaborador: c.numero_colaborador || "",
    funcao: c.funcao || c.cargo?.nome || "",
    cargo: c.funcao || c.cargo?.nome || "",
    departamento: c.departamento?.nome || c.unidade?.nome || "",
    email_institucional: c.email_institucional || "",
  };
}
