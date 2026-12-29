import {
  LuHouse,
  LuMegaphone,
  LuShoppingCart,
  LuCog,
  LuBox,
  LuShoppingBag,
  LuChartColumn,
  LuLandmark,
  LuBuilding,
  LuUsers,
  LuFileText,
  LuSettings,
  LuClipboardList,
  LuUser,
} from "react-icons/lu";

// Submenus por módulo — substituem o menu principal enquanto o módulo está aberto.
export const SUBITENS_COMERCIAL = [
  { nome: "Clientes", tab: "clientes", icone: "groups" },
  { nome: "Propostas", tab: "propostas", icone: "description" },
  { nome: "Orçamentos", tab: "orcamentos", icone: "request_quote" },
  { nome: "Encomendas", tab: "encomendas", icone: "pending_actions" },
  { nome: "Facturação", tab: "vendas", icone: "receipt_long" },
  { nome: "Acompanhamento", tab: "acompanhamento", icone: "monitoring" },
];

// Submenu de Marketing — as abas do módulo na vertical, como no Comercial.
export const SUBITENS_MARKETING = [
  { nome: "Leads & Triagem", tab: "leads", icone: "person_search" },
  { nome: "Campanhas & Divulgação", tab: "campanhas", icone: "rocket_launch" },
  { nome: "Catálogos & Portefólio B2", tab: "catalogos", icone: "category" },
  { nome: "Redes Sociais", tab: "redes-sociais", icone: "share" },
];

// Submenu de Produção — as abas do módulo descem na vertical, como no Comercial.
export const SUBITENS_PRODUCAO = [
  { nome: "Encomendas", tab: "encomendas", icone: "pending_actions" },
  { nome: "Ordens", tab: "ordens", icone: "construction" },
  { nome: "Requisições", tab: "requisicoes", icone: "inventory_2", soProducao: true },
  { nome: "Processos", tab: "processos", icone: "verified" },
  { nome: "Operacional", tab: "operacional", icone: "precision_manufacturing" },
];

// Submenu de Compras — as abas do módulo descem na vertical, como no Comercial.
export const SUBITENS_COMPRAS = [
  { nome: "Encomendas", tab: "encomendas", icone: "shopping_cart" },
  { nome: "Recepções", tab: "recepcoes", icone: "inventory_2" },
  { nome: "Fornecedores", tab: "fornecedores", icone: "local_shipping" },
  { nome: "Importação", tab: "importacao", icone: "flight_land" },
];

// Submenu de Tesouraria — as abas do módulo descem na vertical, como no Comercial.
export const SUBITENS_TESOURARIA = [
  { nome: "Movimentos", tab: "movimentos", icone: "swap_horiz" },
  { nome: "Financeiro", tab: "financeiro", icone: "bar_chart" },
  { nome: "Faturas em análise", tab: "analise", icone: "fact_check" },
  { nome: "Facturas a Receber", tab: "receber", icone: "request_quote" },
  { nome: "Pagamentos a fornecedores", tab: "fornecedores", icone: "payments" },
  { nome: "Contas e Caixa", tab: "contas", icone: "account_balance" },
  { nome: "Reconciliação", tab: "conciliacao", icone: "fact_check" },
  { nome: "Abertura e fecho", tab: "caixa", icone: "lock_open" },
  { nome: "Comprovativos", tab: "comprovativos", icone: "receipt_long" },
  { nome: "Comissões", tab: "comissoes", icone: "percent" },
  { nome: "Dívidas", tab: "dividas", icone: "money_off", perm: ["dividas", "ver"] },
];

// Submenu de Relatórios — as abas da página, agora na vertical.
export const SUBITENS_RELATORIOS = [
  { nome: "Comercial", tab: "comercial", icone: "trending_up" },
  { nome: "Produção", tab: "producao", icone: "precision_manufacturing" },
  { nome: "Stocks", tab: "stocks", icone: "inventory_2" },
  { nome: "Compras", tab: "compras", icone: "add_shopping_cart" },
  { nome: "Financeiro", tab: "financeiro", icone: "account_balance" },
  { nome: "Tesouraria", tab: "tesouraria", icone: "savings" },
  { nome: "Património", tab: "patrimonio", icone: "apartment" },
  { nome: "Recursos Humanos", tab: "rh", icone: "groups" },
  { nome: "Marketing", tab: "marketing", icone: "campaign" },
];

// Submenu de Stocks — as acções do módulo descem na vertical, como no Comercial.
export const SUBITENS_ESTOQUE = [
  { nome: "Materiais", tab: "materiais", icone: "inventory_2" },
  { nome: "Inventário", tab: "inventario", icone: "fact_check" },
  { nome: "Requisições", tab: "requisicoes", icone: "inventory_2" },
  { nome: "Conversor", tab: "conversor", icone: "calculate" },
  { nome: "Movimentações", tab: "movimentacoes", icone: "sync_alt" },
];

// Itens do menu lateral (com permissão associada)
export const ITENS_NAVEGACAO = [
  { icone: LuHouse, nome: "Visão Geral", para: "/painel", perm: ["comercial", "ver"] },
  {
    icone: LuMegaphone,
    nome: "Marketing",
    para: "/marketing",
    perm: ["marketing", "ver"],
    subitens: SUBITENS_MARKETING,
    tabPadrao: "leads",
    relatorio: "marketing",
  },
  {
    icone: LuShoppingCart,
    nome: "Comercial",
    para: "/vendas",
    perm: ["comercial", "ver"],
    subitens: SUBITENS_COMERCIAL,
    tabPadrao: "clientes",
    relatorio: "comercial",
  },
  {
    icone: LuCog,
    nome: "Produção",
    para: "/producao",
    perm: ["producao", "ver"],
    subitens: SUBITENS_PRODUCAO,
    tabPadrao: "encomendas",
    // A rota /producao/ordens abre a aba Ordens do módulo.
    rotas: { "/producao/ordens": "ordens" },
    relatorio: "producao",
  },
  {
    icone: LuBox,
    nome: "Stocks",
    para: "/estoque",
    perm: ["estoque", "ver"],
    subitens: SUBITENS_ESTOQUE,
    tabPadrao: "materiais",
    relatorio: "stocks",
  },
  {
    icone: LuShoppingBag,
    nome: "Compras",
    para: "/compras",
    perm: ["estoque", "ver"],
    permOu: [["compras", "ver"]],
    subitens: SUBITENS_COMPRAS,
    tabPadrao: "encomendas",
    relatorio: "compras",
  },
  // O financeiro passou a fazer parte da tesouraria (aba "Financeiro").
  {
    icone: LuLandmark,
    nome: "Tesouraria",
    para: "/tesouraria",
    perm: ["tesouraria", "ver"],
    permOu: [["financeiro", "ver"], ["faturacao", "ver"]],
    subitens: SUBITENS_TESOURARIA,
    tabPadrao: "movimentos",
    relatorio: "tesouraria",
  },
  {
    icone: LuBuilding,
    nome: "Património",
    para: "/patrimonio",
    perm: ["patrimonio", "ver"],
    subitens: [
      { nome: "Bens", tab: "bens", icone: "category" },
      { nome: "Inventário", tab: "inventario", icone: "inventory" },
      { nome: "Histórico", tab: "historico", icone: "history" },
      { nome: "Depreciação", tab: "depreciacao", icone: "calculate" },
      { nome: "Manutenção", tab: "manutencao", icone: "build" },
    ],
    tabPadrao: "bens",
    relatorio: "patrimonio",
  },
  { icone: LuUsers, nome: "Recursos Humanos", para: "/utilizadores", perm: ["utilizadores", "ver"] },
  {
    icone: LuFileText,
    nome: "Relatórios",
    para: "/relatorios",
    perm: ["relatorios", "ver"],
    subitens: SUBITENS_RELATORIOS,
    tabPadrao: "comercial",
  },
  { icone: LuSettings, nome: "Configurações", para: "/configuracoes", perm: ["configuracao", "ver"] },
];

// Rotas extra para a busca global (páginas fora do menu principal)
export const PAGINAS_BUSCA = [
  ...ITENS_NAVEGACAO.map((i) => ({ icone: i.icone, nome: i.nome, para: i.para, perm: i.perm })),
  { icone: LuChartColumn, nome: "Financeiro", para: "/tesouraria?tab=financeiro", perm: ["faturacao", "ver"], permOu: [["financeiro", "ver"]] },
  { icone: LuClipboardList, nome: "Orçamentos", para: "/orcamentos", perm: ["comercial", "ver"] },
  { icone: LuUser, nome: "Clientes", para: "/clientes", perm: ["comercial", "ver"], permOu: [["compras", "ver"]] },
  { icone: LuBox, nome: "Ordens de Produção", para: "/producao/ordens", perm: ["producao", "ver"] },
  { icone: LuBuilding, nome: "Unidades de Negócio", para: "/unidades-negocio", perm: ["categorias", "ver"], permOu: [["estoque", "ver"], ["utilizadores", "ver"]] },
];

// Melhor correspondência para o caminho atual (breadcrumb / estado ativo do menu)
export function itemAtivo(caminho, itens = ITENS_NAVEGACAO) {
  let melhor = null;
  itens.forEach((it) => {
    const casa = it.para === "/painel" ? caminho === "/painel" : caminho.startsWith(it.para);
    if (casa && (!melhor || it.para.length > melhor.para.length)) melhor = it;
  });
  return melhor;
}
