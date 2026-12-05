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

// Itens do menu lateral (com permissão associada)
export const ITENS_NAVEGACAO = [
  { icone: LuHouse, nome: "Visão Geral", para: "/", perm: ["comercial", "ver"] },
  { icone: LuMegaphone, nome: "Marketing", para: "/marketing", perm: ["marketing", "ver"] },
  {
    icone: LuShoppingCart,
    nome: "Comercial",
    para: "/vendas",
    perm: ["comercial", "ver"],
    subitens: SUBITENS_COMERCIAL,
    tabPadrao: "clientes",
  },
  { icone: LuCog, nome: "Produção", para: "/producao", perm: ["producao", "ver"] },
  { icone: LuBox, nome: "Stocks", para: "/estoque", perm: ["estoque", "ver"] },
  { icone: LuShoppingBag, nome: "Compras", para: "/compras", perm: ["estoque", "ver"], permOu: [["compras", "ver"]] },
  // O financeiro passou a fazer parte da tesouraria (aba "Financeiro").
  { icone: LuLandmark, nome: "Tesouraria", para: "/tesouraria", perm: ["tesouraria", "ver"], permOu: [["financeiro", "ver"], ["faturacao", "ver"]] },
  { icone: LuBuilding, nome: "Património", para: "/patrimonio", perm: ["patrimonio", "ver"] },
  { icone: LuUsers, nome: "Recursos Humanos", para: "/utilizadores", perm: ["utilizadores", "ver"] },
  { icone: LuFileText, nome: "Relatórios", para: "/relatorios", perm: ["relatorios", "ver"] },
  { icone: LuSettings, nome: "Configurações", para: "/configuracoes", perm: ["configuracao", "ver"] },
];

// Rotas extra para a busca global (páginas fora do menu principal)
export const PAGINAS_BUSCA = [
  ...ITENS_NAVEGACAO.map((i) => ({ icone: i.icone, nome: i.nome, para: i.para, perm: i.perm })),
  { icone: LuChartColumn, nome: "Financeiro", para: "/tesouraria?tab=financeiro", perm: ["faturacao", "ver"], permOu: [["financeiro", "ver"]] },
  { icone: LuClipboardList, nome: "Orçamentos", para: "/orcamentos", perm: ["comercial", "ver"] },
  { icone: LuUser, nome: "Clientes", para: "/clientes", perm: ["comercial", "ver"], permOu: [["compras", "ver"]] },
  { icone: LuBox, nome: "Ordens de Produção", para: "/producao/ordens", perm: ["producao", "ver"] },
  { icone: LuBuilding, nome: "Unidades de Negócio", para: "/unidades-negocio", perm: ["categorias", "ver"] },
];

// Melhor correspondência para o caminho atual (breadcrumb / estado ativo do menu)
export function itemAtivo(caminho, itens = ITENS_NAVEGACAO) {
  let melhor = null;
  itens.forEach((it) => {
    const casa = it.para === "/" ? caminho === "/" : caminho.startsWith(it.para);
    if (casa && (!melhor || it.para.length > melhor.para.length)) melhor = it;
  });
  return melhor;
}
