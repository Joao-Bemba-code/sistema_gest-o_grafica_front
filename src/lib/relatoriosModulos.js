import { pode } from "./permissoes";

// Cada módulo com relatórios próprios. `perm` (e `permOu`, quando há mais do
// que um módulo que dá acesso) diz quem pode ver a aba; `dados` diz que listas
// a página de relatórios precisa de carregar para esse módulo — as restantes
// nem chegam a ser pedidas, porque a API as recusaria com 403.
export const MODULOS_RELATORIO = [
  { value: "comercial", perm: ["comercial", "ver"], dados: ["faturas", "clientes", "propostas"] },
  { value: "producao", perm: ["producao", "ver"], dados: ["ordens"] },
  { value: "stocks", perm: ["estoque", "ver"], dados: ["materiais", "categorias"] },
  { value: "compras", perm: ["compras", "ver"], permOu: [["estoque", "ver"]], dados: ["pedidos"] },
  { value: "financeiro", perm: ["financeiro", "ver"], permOu: [["faturacao", "ver"]], dados: ["faturas", "movimentos"] },
  { value: "tesouraria", perm: ["tesouraria", "ver"], permOu: [["financeiro", "ver"]], dados: ["movimentos"] },
  { value: "patrimonio", perm: ["patrimonio", "ver"], dados: ["bens"] },
  { value: "rh", perm: ["utilizadores", "ver"], dados: ["usuarios"] },
  { value: "marketing", perm: ["marketing", "ver"], dados: ["leads", "campanhas", "catalogos", "publicacoes"] },
];

export function podeVerModuloRelatorio(usuario, modulo) {
  if (pode(usuario, ...modulo.perm)) return true;
  return !!(modulo.permOu || []).some((p) => pode(usuario, ...p));
}

// Abas de relatório a que o utilizador tem direito.
export function modulosRelatorioPermitidos(usuario) {
  return MODULOS_RELATORIO.filter((m) => podeVerModuloRelatorio(usuario, m));
}

// Permissões que abrem a página /relatorios: o módulo de relatórios ou
// qualquer módulo que tenha os seus próprios relatórios.
export const ACESSO_RELATORIOS = {
  perm: ["relatorios", "ver"],
  permOu: MODULOS_RELATORIO.flatMap((m) => [m.perm, ...(m.permOu || [])]),
};
