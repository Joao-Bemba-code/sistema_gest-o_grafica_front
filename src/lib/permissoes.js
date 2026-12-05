import { getUsuario } from "@/services/auth";

export const MODULOS = [
  { valor: "visao_geral", label: "VisÃ£o Geral" },
  { valor: "marketing", label: "Marketing" },
  { valor: "comercial", label: "Ãrea Comercial" },
  { valor: "faturacao", label: "FacturaÃ§Ã£o" },
  { valor: "tesouraria", label: "Tesouraria" },
  { valor: "dividas", label: "DÃ­vidas" },
  { valor: "producao", label: "ProduÃ§Ã£o" },
  { valor: "estoque", label: "Stock" },
  { valor: "compras", label: "Compras" },
  { valor: "financeiro", label: "Financeiro" },
  { valor: "maquinas", label: "MaquinÃ¡ria" },
  { valor: "patrimonio", label: "PatrimÃ³nio" },
  { valor: "categorias", label: "Recursos" },
  { valor: "relatorios", label: "RelatÃ³rios" },
  { valor: "configuracao", label: "ConfiguraÃ§Ãµes" },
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
  { valor: "gestao", label: "GestÃ£o" },
  { valor: "producao", label: "ProduÃ§Ã£o" },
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
  producao: {
    visao_geral: { ver: true, criar: true, editar: true, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    marketing: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    producao: { ver: true, criar: true, editar: true, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    comercial: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    maquinas: { ver: false, criar: false, editar: true, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    patrimonio: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    faturacao: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    tesouraria: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    dividas: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    estoque: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    compras: { ver: true, criar: true, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    financeiro: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    categorias: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    relatorios: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    configuracao: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    utilizadores: { ver: false, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
  },
  leitura: {
    visao_geral: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    marketing: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    comercial: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    faturacao: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    tesouraria: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    dividas: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    producao: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    estoque: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    compras: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    financeiro: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    maquinas: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    patrimonio: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    categorias: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    relatorios: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    configuracao: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
    utilizadores: { ver: true, criar: false, editar: false, eliminar: false, aprovar: false, rejeitar: false, cancelar: false },
  },
};

export function permissoesDoUsuario(usuario) {
  if (!usuario) return {};
  if (usuario.perfil === "admin") return PERMISSOES_PADRAO.admin;
  const perfil = PERMISSOES_PADRAO[usuario.perfil] || PERMISSOES_PADRAO.producao;
  if (!usuario.permissoes) return perfil;
  // Normaliza as permissÃµes personalizadas: preenche mÃ³dulos/aÃ§Ãµes em falta
  // (dados antigos ou gravados incompletos) com os valores do perfil, para que
  // uma permissÃ£o parcial nÃ£o bloqueie silenciosamente outros mÃ³dulos.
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
  // PermissÃµes personalizadas que nÃ£o dÃ£o acesso a nenhum mÃ³dulo (objeto vazio
  // ou dados antigos gravados todos a false) sÃ£o ignoradas: volta ao perfil.
  return algumModuloVisivel ? efetivas : perfil;
}

// Verifica se o utilizador tem permissÃ£o para acao no modulo.
export function pode(usuario, modulo, acao) {
  if (!usuario) return false;
  if (usuario.perfil === "admin") return true;
  const p = permissoesDoUsuario(usuario);
  return !!(p && p[modulo] && p[modulo][acao]);
}

// Verifica a permissÃ£o para o utilizador atualmente autenticado.
export function podeAtual(modulo, acao) {
  return pode(getUsuario(), modulo, acao);
}

// Verifica o acesso a um item de navegaÃ§Ã£o que pode ter permissÃµes
// alternativas (ex.: "Compras" acessÃ­vel com estoque OU compras).
export function podeAcederItem(item) {
  if (podeAtual(...item.perm)) return true;
  return !!(item.permOu && item.permOu.some(([m, a]) => podeAtual(m, a)));
}

export const perfilLabel = (perfil) => {
  const p = PERFIS.find((x) => x.valor === perfil);
  return p ? p.label : perfil || "â€”";
};
