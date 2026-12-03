import { getUsuario } from "@/services/auth";

export const MODULOS = [
  { valor: "visao_geral", label: "Visão Geral" },
  { valor: "marketing", label: "Marketing" },
  { valor: "comercial", label: "Área Comercial" },
  { valor: "faturacao", label: "Facturação" },
  { valor: "tesouraria", label: "Tesouraria" },
  { valor: "dividas", label: "Dívidas" },
  { valor: "producao", label: "Produção" },
  { valor: "estoque", label: "Stock" },
  { valor: "compras", label: "Compras" },
  { valor: "financeiro", label: "Financeiro" },
  { valor: "maquinas", label: "Maquinária" },
  { valor: "patrimonio", label: "Património" },
  { valor: "categorias", label: "Recursos" },
  { valor: "relatorios", label: "Relatórios" },
  { valor: "configuracao", label: "Configurações" },
  { valor: "utilizadores", label: "Utilizadores" },
];

export const ACOES = [
  { valor: "ver", label: "Ver" },
  { valor: "criar", label: "Criar" },
  { valor: "editar", label: "Editar" },
  { valor: "eliminar", label: "Eliminar" },
  { valor: "aprovar", label: "Aprovar" },
];

export const PERFIS = [
  { valor: "admin", label: "Administrador" },
  { valor: "gestao", label: "Gestão" },
  { valor: "producao", label: "Produção" },
  { valor: "leitura", label: "Consulta" },
];

function perfilAdminPerm() {
  const obj = {};
  MODULOS.forEach((m) => { obj[m.valor] = {}; ACOES.forEach((a) => { obj[m.valor][a.valor] = true; }); });
  return obj;
}

const PERMISSOES_PADRAO = {
  admin: perfilAdminPerm(),
  gestao: {
    visao_geral: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    marketing: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    comercial: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    faturacao: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    tesouraria: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    dividas: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    estoque: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    compras: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    financeiro: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    maquinas: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    patrimonio: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    categorias: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true },
    producao: { ver: true, criar: false, editar: true, eliminar: false, aprovar: true },
    relatorios: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    configuracao: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    utilizadores: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
  },
  producao: {
    visao_geral: { ver: true, criar: true, editar: true, eliminar: false, aprovar: false },
    marketing: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    producao: { ver: true, criar: true, editar: true, eliminar: false, aprovar: false },
    comercial: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    maquinas: { ver: false, criar: false, editar: true, eliminar: false, aprovar: false },
    patrimonio: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    faturacao: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    tesouraria: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    dividas: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    estoque: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    compras: { ver: true, criar: true, editar: false, eliminar: false, aprovar: false },
    financeiro: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    categorias: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    relatorios: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    configuracao: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
    utilizadores: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false },
  },
  leitura: {
    visao_geral: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    marketing: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    comercial: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    faturacao: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    tesouraria: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    dividas: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    producao: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    estoque: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    compras: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    financeiro: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    maquinas: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    patrimonio: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    categorias: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    relatorios: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    configuracao: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
    utilizadores: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false },
  },
};

export function permissoesDoUsuario(usuario) {
  if (!usuario) return {};
  if (usuario.perfil === "admin") return PERMISSOES_PADRAO.admin;
  const perfil = PERMISSOES_PADRAO[usuario.perfil] || PERMISSOES_PADRAO.producao;
  if (!usuario.permissoes) return perfil;
  // Normaliza as permissões personalizadas: preenche módulos/ações em falta
  // (dados antigos ou gravados incompletos) com os valores do perfil, para que
  // uma permissão parcial não bloqueie silenciosamente outros módulos.
  const efetivas = {};
  let algumModuloVisivel = false;
  MODULOS.forEach((m) => {
    const mod = m.valor;
    efetivas[mod] = {};
    ACOES.forEach((a) => {
      const acao = a.valor;
      const valor = usuario.permissoes?.[mod]?.[acao];
      efetivas[mod][acao] = typeof valor === "boolean" ? valor : !!perfil[mod]?.[acao];
    });
    if (efetivas[mod].ver) algumModuloVisivel = true;
  });
  // Permissões personalizadas que não dão acesso a nenhum módulo (objeto vazio
  // ou dados antigos gravados todos a false) são ignoradas: volta ao perfil.
  return algumModuloVisivel ? efetivas : perfil;
}

// Verifica se o utilizador tem permissão para acao no modulo.
export function pode(usuario, modulo, acao) {
  if (!usuario) return false;
  if (usuario.perfil === "admin") return true;
  const p = permissoesDoUsuario(usuario);
  return !!(p && p[modulo] && p[modulo][acao]);
}

// Verifica a permissão para o utilizador atualmente autenticado.
export function podeAtual(modulo, acao) {
  return pode(getUsuario(), modulo, acao);
}

// Verifica o acesso a um item de navegação que pode ter permissões
// alternativas (ex.: "Compras" acessível com estoque OU compras).
export function podeAcederItem(item) {
  if (podeAtual(...item.perm)) return true;
  return !!(item.permOu && item.permOu.some(([m, a]) => podeAtual(m, a)));
}

export const perfilLabel = (perfil) => {
  const p = PERFIS.find((x) => x.valor === perfil);
  return p ? p.label : perfil || "—";
};
