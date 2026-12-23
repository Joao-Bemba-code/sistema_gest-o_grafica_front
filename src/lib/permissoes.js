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
  { valor: "rejeitar", label: "Rejeitar" },
  { valor: "cancelar", label: "Cancelar" },
];

export const PERFIS = [
  { valor: "admin", label: "Administrador" },
  { valor: "gestao", label: "Gestão" },
  { valor: "producao", label: "Produção" },
  { valor: "marketing", label: "Técnico de Marketing" },
  { valor: "financeiro", label: "Financeiro" },
  { valor: "leitura", label: "Consulta" },
];

function perfilAdminPerm() {
  const obj = {};
  MODULOS.forEach((m) => { obj[m.valor] = {}; ACOES.forEach((a) => { obj[m.valor][a.valor] = true; }); });
  return obj;
}

// Constrói as permissões de um perfil: todos os módulos começam negados e
// depois aplicam-se os acessos indicados no mapa.
function perfilCom(acessos) {
  const obj = {};
  MODULOS.forEach((m) => {
    obj[m.valor] = {};
    ACOES.forEach((a) => { obj[m.valor][a.valor] = false; });
  });
  Object.entries(acessos).forEach(([modulo, acoes]) => {
    if (!obj[modulo]) return;
    ACOES.forEach((a) => { obj[modulo][a.valor] = acoes.includes(a.valor); });
  });
  return obj;
}

const PERMISSOES_PADRAO = {
  admin: perfilAdminPerm(),
  gestao: {
    visao_geral: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    marketing: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    comercial: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    faturacao: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    tesouraria: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    dividas: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    estoque: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    compras: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    financeiro: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    maquinas: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    patrimonio: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    categorias: { ver: true, criar: true, editar: true, eliminar: true, aprovar: true, rejeitar: true, cancelar: true },
    producao: { ver: true, criar: false, editar: true, eliminar: false, aprovar: true, rejeitar: true, cancelar: true },
    relatorios: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    configuracao: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    utilizadores: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
  },
  producao: perfilCom({
    visao_geral: ["ver", "criar", "editar"],
    marketing: ["ver"],
    producao: ["ver", "criar", "editar"],
    comercial: ["ver"],
    estoque: ["ver"],
    compras: ["ver", "criar"],
    patrimonio: ["ver"],
    maquinas: ["ver", "editar"],
  }),
  marketing: perfilCom({
    visao_geral: ["ver"],
    marketing: ["ver", "criar", "editar", "eliminar"],
    comercial: ["ver"],
    relatorios: ["ver"],
  }),
  financeiro: perfilCom({
    visao_geral: ["ver"],
    comercial: ["ver"],
    faturacao: ["ver", "criar", "editar", "aprovar", "cancelar"],
    tesouraria: ["ver", "criar", "editar", "aprovar", "cancelar"],
    dividas: ["ver", "criar", "editar"],
    financeiro: ["ver", "criar", "editar", "aprovar"],
    relatorios: ["ver"],
  }),
  leitura: perfilCom({
    visao_geral: ["ver"],
    marketing: ["ver"],
    comercial: ["ver"],
    faturacao: ["ver"],
    tesouraria: ["ver"],
    dividas: ["ver"],
    producao: ["ver"],
    estoque: ["ver"],
    compras: ["ver"],
    financeiro: ["ver"],
    maquinas: ["ver"],
    patrimonio: ["ver"],
    categorias: ["ver"],
    relatorios: ["ver"],
    configuracao: ["ver"],
    utilizadores: ["ver"],
  }),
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

// Verifica se o plano da organização permite o módulo.
// `modulos_plano` null/undefined = plano sem restrição de módulos.
export function planoPermiteModulo(usuario, modulo) {
  if (!usuario) return false;
  const modulos = usuario.modulos_plano;
  if (!Array.isArray(modulos)) return true;
  return modulos.includes(modulo);
}

export function modulosDoPlano(usuario) {
  const modulos = usuario?.modulos_plano;
  return Array.isArray(modulos) ? modulos : null;
}

// Verifica se o utilizador tem permissão para acao no modulo.
export function pode(usuario, modulo, acao) {
  if (!usuario) return false;
  if (!planoPermiteModulo(usuario, modulo)) return false;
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
