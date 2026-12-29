"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import RowMenu from "@/components/ui/RowMenu";
import Paginacao, { usePaginacao } from "@/components/ui/Paginacao";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CardSkeleton } from "@/components/Skeleton";
import {
  Ledger,
  LedgerHeader,
  FilterRow,
  LedgerTable,
  LedgerTh,
  LedgerTr,
  LedgerTd,
  IdCell,
  StatusBadge,
  LedgerEmpty,
} from "@/components/ui/Ledger";
import useEstoque from "@/hooks/useEstoque";
import { useToast } from "@/components/Toast";
import PedidoFormModal from "@/components/estoque/PedidoFormModal";
import FichaControloOCModal from "@/components/estoque/FichaControloOCModal";
import PedidoReceberModal from "@/components/estoque/PedidoReceberModal";
import CadastrosTab from "@/components/vendas/CadastrosTab";
import ImportacaoTab from "@/components/compras/ImportacaoTab";
import SelecionarPedidoRececaoModal from "@/components/compras/SelecionarPedidoRececaoModal";
import {
  listar as listarPedidos,
  criar as criarPedido,
  receber as receberPedido,
  cancelar as cancelarPedido,
  aprovar as aprovarPedido,
  rejeitar as rejeitarPedido,
  enviar as enviarPedido,
  obterParametros,
} from "@/services/pedidos";
import { gerarPedidoPDF, gerarOrdemCompraPDF } from "@/lib/estoquePdf";
import { formatHora, formatKz, toNum } from "@/lib/estoque";
import { podeAtual } from "@/lib/permissoes";

const TABS = [
  { id: "fornecedores", label: "F01 Fornecedores", icon: "groups" },
  { id: "encomendas", label: "F02/F04 Compras (RC/OC)", icon: "shopping_cart" },
  { id: "recepcoes", label: "Recepções", icon: "inventory_2" },
  { id: "importacao", label: "F06 Importação", icon: "flight_land" },
];

/* Paleta do módulo compras (referência KAMGEST) */
const ESTADO_PEDIDO = {
  pendente: { label: "Requisição (aguarda aprovação)", badge: "border-transparent bg-warning/15 text-warning-ink" },
  aprovado: { label: "Aprovada", badge: "border-transparent bg-success/15 text-success-ink" },
  enviado: { label: "OC enviada ao fornecedor", badge: "border-transparent bg-info/15 text-info-ink" },
  recebido: { label: "Recebida", badge: "border-transparent bg-success/15 text-success-ink" },
  rejeitado: { label: "Rejeitada", badge: "border-transparent bg-error/15 text-error-ink" },
  cancelado: { label: "Cancelada", badge: "border-transparent bg-muted text-muted-foreground" },
};

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

function estadoPedido(p) {
  return ESTADO_PEDIDO[p.estado] || ESTADO_PEDIDO.pendente;
}

export default function ComprasPage() {
  return (
    <Suspense fallback={null}>
      <ConteudoCompras />
    </Suspense>
  );
}

function ConteudoCompras() {
  const { addToast } = useToast();
  const { materiais, fornecedores, org, nomeUsuario } = useEstoque();
  const router = useRouter();

  // A aba vem do URL (?tab=…): o submenu vertical de Compras no menu lateral e
  // a página navegam em sintonia, e o separador sobrevive ao recarregar.
  const abaUrl = useSearchParams().get("tab");
  const aba = TABS.some((t) => t.id === abaUrl) ? abaUrl : "encomendas";

  const tabBase = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors";
  const tabAtiva = "bg-accent text-foreground";
  const tabInativa = "text-muted-foreground hover:bg-accent/60 hover:text-foreground";
  const [pedidos, setPedidos] = useState([]);
  const [parametros, setParametros] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState({ termo: "" });

  const [novoPedido, setNovoPedido] = useState({ open: false, sessao: 0 });
  const [fichaControlo, setFichaControlo] = useState({ open: false, sessao: 0 });
  const [receber, setReceber] = useState({ open: false, pedido: null, sessao: 0 });
  const [novaRececao, setNovaRececao] = useState(false);
  const [cancelar, setCancelar] = useState({ open: false, pedido: null });
  const [cancelando, setCancelando] = useState(false);

  const recarregar = useCallback(async () => {
    const [p] = await Promise.allSettled([listarPedidos()]);
    setPedidos(p.status === "fulfilled" && Array.isArray(p.value) ? p.value : []);
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => {
      await recarregar();
      if (activo) setCarregando(false);
    })();
    return () => { activo = false; };
  }, [recarregar]);

  useEffect(() => {
    let activo = true;
    obterParametros()
      .then((p) => { if (activo) setParametros(p); })
      .catch(() => {});
    return () => { activo = false; };
  }, []);

  const abrirAba = useCallback((id) => {
    router.replace(`/compras?tab=${id}`, { scroll: false });
  }, [router]);

  const podeCriarImportacao = podeAtual("compras", "criar");
  const novaImportacaoRef = useRef(null);

  const podeEditar = podeAtual("estoque", "editar");
  const podeCriarEncomenda = podeAtual("estoque", "criar") || podeAtual("compras", "criar");
  const podeAprovar = podeAtual("estoque", "aprovar") || podeAtual("compras", "aprovar");
  const podeRejeitar = podeAtual("estoque", "rejeitar") || podeAtual("compras", "rejeitar");
  const podeCancelar = podeAtual("estoque", "cancelar") || podeAtual("compras", "cancelar")
    || podeAtual("compras", "criar") || podeAtual("compras", "editar");
  const limiteDirecao = Number(parametros?.limiteDirecao) || 200000;
  const cotacoesAcima = Number(parametros?.cotacoesAcima) || 0;
  const minCotacoes = Number(parametros?.minCotacoes) || 0;

  const recebidos = useMemo(() => pedidos.filter((p) => p.estado === "recebido"), [pedidos]);

  const termo = filtro.termo.trim().toLowerCase();
  const listaAtual = useMemo(() => {
    if (aba === "encomendas") {
      return pedidos.filter((p) => !termo || `${p.numero} ${p.fornecedor_nome}`.toLowerCase().includes(termo));
    }
    return recebidos.filter((p) => !termo || `${p.numero} ${p.fornecedor_nome}`.toLowerCase().includes(termo));
  }, [aba, pedidos, recebidos, termo]);

  const { visiveis, ...pag } = usePaginacao({ items: listaAtual });

  const abrirNovoPedido = useCallback(() => setNovoPedido((s) => ({ open: true, sessao: s.sessao + 1 })), []);
  const abrirReceber = useCallback((pedido) => setReceber((s) => ({ open: true, pedido, sessao: s.sessao + 1 })), []);

  const pedidoPdf = useCallback((pedido) => gerarPedidoPDF(pedido, org), [org]);
  const ordemCompraPdf = useCallback((pedido) => gerarOrdemCompraPDF(pedido, org), [org]);

  const confirmarNovaEncomenda = useCallback(
    async (dados) => {
      try {
        const criada = await criarPedido(dados);
        await recarregar();
        if (criada?.fracionamento_suspeito) {
          addToast(
            `Soma mensal ao fornecedor (${toNum(criada.soma_mes_fornecedor).toLocaleString("pt-AO")} Kz) ultrapassa a alçada — aprovação da Direção obrigatória`,
            "warning"
          );
        } else if (criada?.estado === "pendente") {
          addToast(
            criada.exige_direcao
              ? "Encomenda registada — aguarda aprovação da Direção"
              : "Encomenda registada — aguarda aprovação",
            "success"
          );
        } else {
          addToast("Requisição de compra registada (aguarda aprovação)", "success");
        }
        return true;
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao criar compra", "error");
        return false;
      }
    },
    [recarregar, addToast]
  );

  const confirmarRecebimento = useCallback(
    async (itens) => {
      const pedido = receber.pedido;
      if (!pedido) return false;
      try {
        await receberPedido(pedido.id, itens);
        await recarregar();
        addToast("Entrada registada — stock atualizado", "success");
        return true;
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao registar entrada", "error");
        return false;
      }
    },
    [receber.pedido, recarregar, addToast]
  );

  const aprovarEncomenda = useCallback(
    async (pedido) => {
      try {
        await aprovarPedido(pedido.id);
        await recarregar();
        addToast(`Compra ${pedido.numero} aprovada`, "success");
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao aprovar compra", "error");
      }
    },
    [recarregar, addToast]
  );

  const rejeitarEncomenda = useCallback(
    async (pedido) => {
      const motivo = window.prompt(`Motivo da rejeição da encomenda ${pedido.numero}:`);
      if (!motivo) return;
      try {
        await rejeitarPedido(pedido.id, motivo);
        await recarregar();
        addToast(`Compra ${pedido.numero} rejeitada`, "success");
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao rejeitar compra", "error");
      }
    },
    [recarregar, addToast]
  );

  const enviarEncomenda = useCallback(
    async (pedido) => {
      try {
        await enviarPedido(pedido.id);
        await recarregar();
        addToast(`OC ${pedido.numero} enviada ao fornecedor — baixe a "Ordem de Compra" (PDF) para enviar ao fornecedor`, "success"); ordemCompraPdf(pedido);
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao enviar compra", "error");
      }
    },
    [recarregar, addToast]
  );

  const confirmarCancelamento = useCallback(async () => {
    if (!cancelar.pedido) return;
    setCancelando(true);
    try {
      await cancelarPedido(cancelar.pedido.id);
      await recarregar();
      addToast("Compra anulada", "success");
      setCancelar({ open: false, pedido: null });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao anular compra", "error");
    } finally {
      setCancelando(false);
    }
  }, [cancelar.pedido, recarregar, addToast]);

  const carregandoInicial = carregando && pedidos.length === 0;
  const vazio = !carregandoInicial && visiveis.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Gestão de Compras</h1>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            Fornecedores, requisições, ordens de compra e receções.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {aba === "importacao" && podeCriarImportacao && (
            <button
              type="button"
              onClick={() => novaImportacaoRef.current?.abrirNovo()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Icon name="add" className="text-base" /> Nova Importação
            </button>
          )}
          {["encomendas", "recepcoes"].includes(aba) && (
            <button
              type="button"
              onClick={() => setFichaControlo((s) => ({ open: true, sessao: s.sessao + 1 }))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent"
            >
              <Icon name="list" className="text-base" /> Ficha de Controlo (OC)
            </button>
          )}
          {aba === "recepcoes" && podeEditar && (
            <button
              type="button"
              onClick={() => setNovaRececao(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Icon name="download" className="text-base" /> Nova Receção
            </button>
          )}
          {aba === "encomendas" && podeCriarEncomenda && (
            <button
              type="button"
              onClick={abrirNovoPedido}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Icon name="add" className="text-base" /> Nova Compra (RC)
            </button>
          )}
        </div>
      </div>

      {["encomendas", "recepcoes", "fornecedores"].includes(aba) && (() => {
        const agora = new Date();
        const noMes = (v) => {
          const d = new Date(v);
          return !isNaN(d.getTime()) && d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
        };
        const kz = (v) => `${toNum(v).toLocaleString("pt-AO", { maximumFractionDigits: 2 })} Kz`;
        const prontasReceber = pedidos.filter(
          (x) => x.pago && ["aprovado", "enviado"].includes(x.estado)
            && (x.itens || []).some((i) => toNum(i.quantidade_recebida) < toNum(i.quantidade))
        ).length;

        let resumo = [];
        if (aba === "encomendas") {
          const pendentes = pedidos.filter((x) => x.estado === "pendente").length;
          const emCurso = pedidos.filter((x) => ["aprovado", "enviado"].includes(x.estado)).length;
          const porPagar = pedidos
            .filter((x) => !x.importacao && toNum(x.total) > 0 && !x.pago && ["aprovado", "enviado", "recebido"].includes(x.estado))
            .reduce((soma, x) => soma + toNum(x.saldo), 0);
          resumo = [
            { icone: "pending_actions", label: "Requisições pendentes", valor: pendentes, nota: "À espera de aprovação" },
            { icone: "local_shipping", label: "Em curso", valor: emCurso, nota: "Aprovadas ou enviadas" },
            { icone: "payments", label: "Por pagar (Financeiro)", valor: kz(porPagar), nota: "Tesouraria › Pagamentos" },
            { icone: "inventory_2", label: "Prontas a receber", valor: prontasReceber, nota: "Pagas, falta dar entrada" },
          ];
        } else if (aba === "recepcoes") {
          const recebidas = pedidos.filter((x) => x.estado === "recebido");
          const hoje = recebidas.filter((x) => x.data_recebimento && new Date(x.data_recebimento).toDateString() === agora.toDateString()).length;
          const noMesQtd = recebidas.filter((x) => noMes(x.data_recebimento)).length;
          const valorMes = recebidas.filter((x) => noMes(x.data_recebimento)).reduce((soma, x) => soma + toNum(x.total), 0);
          resumo = [
            { icone: "today", label: "Receções hoje", valor: hoje, nota: "Entradas dadas hoje" },
            { icone: "event_available", label: "Receções no mês", valor: noMesQtd, nota: `${agora.toLocaleDateString("pt-AO", { month: "long" })} · ${kz(valorMes)}` },
            { icone: "inventory", label: "Total recebido", valor: recebidas.length, nota: "Encomendas com entrada no Stock" },
            { icone: "hourglass_top", label: "Prontas a receber", valor: prontasReceber, nota: "Pagas, falta dar entrada" },
          ];
        } else {
          const lista = fornecedores || [];
          const inactivos = lista.filter((f) => f.ativo === false || f.ativo === 0 || Boolean(f.anulado)).length;
          const activos = lista.length - inactivos;
          const comObras = new Set(
            pedidos
              .filter((x) => ["pendente", "aprovado", "enviado"].includes(x.estado))
              .map((x) => String(x.fornecedor_nome || "").trim().toLowerCase())
              .filter(Boolean)
          ).size;
          resumo = [
            { icone: "groups", label: "Fornecedores", valor: lista.length, nota: "Registados no sistema" },
            { icone: "verified_user", label: "Activos", valor: activos, nota: "Disponíveis para compras" },
            { icone: "block", label: "Inactivos / anulados", valor: inactivos, nota: "Bloqueados em novas compras" },
            { icone: "shopping_cart", label: "Com compras em aberto", valor: comObras, nota: "Requisições e encomendas em curso" },
          ];
        }
        return (
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo de compras">
            {resumo.map((c) => (
              <div key={c.label} className="flex items-center gap-3 rounded-[14px] border border-border bg-card px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted/50 text-muted-foreground">
                  <Icon name={c.icone} className="text-xl" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-muted-foreground">{c.label}</p>
                  <p className="text-lg font-semibold leading-tight tabular-nums text-foreground">{c.valor}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{c.nota}</p>
                </div>
              </div>
            ))}
          </section>
        );
      })()}

      {["encomendas", "recepcoes"].includes(aba)
        && cotacoesAcima > 0 && minCotacoes > 0 && (
        <div className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Regra de compras: acima de {cotacoesAcima.toLocaleString("pt-AO")} Kz exige pelo menos {minCotacoes} cotações no quadro comparativo. Acima de {limiteDirecao.toLocaleString("pt-AO")} Kz exige aprovação da Direção.
        </div>
      )}

      {["encomendas", "recepcoes"].includes(aba)
        && pedidos.some((p) => !p.pago && !p.importacao && toNum(p.total) > 0 && ["aprovado", "enviado"].includes(p.estado)) && (
        <div className="rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-sm text-info-ink">
          O pagamento das compras é registado pelo Financeiro em <strong>Tesouraria › Pagamentos a fornecedores</strong>. A entrada no Stock só fica disponível depois do pagamento.
        </div>
      )}

      {aba === "encomendas" && pedidos.some((p) => p.estado === "pendente") && !podeAprovar && (
        <div className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-ink">
          Existem requisições de compra pendentes. O seu perfil não tem permissão para aprovar/rejeitar — a requisição só avança (OC/envio/receção/pagamento) após aprovação por Administração/Gestão.
        </div>
      )}

      {aba === "fornecedores" ? (
        <CadastrosTab apenas="fornecedor" />
      ) : aba === "importacao" ? (
        <ImportacaoTab ref={novaImportacaoRef} pedidos={pedidos} fornecedores={fornecedores} />
      ) : (
      <>
      <Ledger rotulo="Compras ledger">
        <LedgerHeader
          titulo="Compras"
          subtitulo={`${visiveis.length} de ${listaAtual.length} registos`}
        />
        <FilterRow
          campo=""
          setCampo={() => {}}
          campos={[]}
          operador="contem"
          setOperador={() => {}}
          operadores={[]}
          termo={filtro.termo}
          setTermo={(v) => setFiltro((f) => ({ ...f, termo: v }))}
          aoLimpar={() => setFiltro({ termo: "" })}
          placeholder="Pesquisar por número, fornecedor ou destino..."
        />

        {carregandoInicial ? (
          <div className="p-4">
            <CardSkeleton lines={6} />
          </div>
        ) : (
          <>
            <LedgerTable>
              {aba === "encomendas" && (
                <>
                  <thead>
                    <tr className="border-b border-border">
                      <LedgerTh>Nº</LedgerTh>
                      <LedgerTh>Data</LedgerTh>
                      <LedgerTh>Fornecedor</LedgerTh>
                      <LedgerTh>Valor (Kz)</LedgerTh>
                      <LedgerTh className="text-center">Estado</LedgerTh>
                      <LedgerTh className="text-center">Pagamento</LedgerTh>
                      <LedgerTh className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {visiveis.map((p) => {
                      const st = estadoPedido(p);
                      const itens = [];
                      itens.push({ icone: "description", rotulo: "Requisição de Compra (PDF)", onClick: () => pedidoPdf(p) });
                      itens.push({ icone: "picture_as_pdf", rotulo: "Ordem de Compra — enviar ao fornecedor (PDF)", onClick: () => ordemCompraPdf(p) });
                      if (p.estado === "pendente" && podeAprovar) {
                        itens.push({ icone: "check_circle", rotulo: p.exige_direcao ? "Aprovar (Direção)" : "Aprovar", onClick: () => aprovarEncomenda(p) });
                      }
                      if (p.estado === "pendente" && podeRejeitar) {
                        itens.push({ icone: "cancel", rotulo: "Rejeitar", danger: true, onClick: () => rejeitarEncomenda(p) });
                      }
                      if (p.estado === "aprovado" && podeEditar) {
                        itens.push({ icone: "send", rotulo: "Enviar ao fornecedor", onClick: () => enviarEncomenda(p) });
                      }
                      // A receção/entrada no Stock faz-se apenas na aba Recepções.
                      if (["pendente", "aprovado", "enviado"].includes(p.estado) && podeCancelar) {
                        itens.push({ icone: "block", rotulo: "Anular", danger: true, onClick: () => setCancelar({ open: true, pedido: p }) });
                      }
                      return (
                        <LedgerTr key={p.id}>
                          <LedgerTd>
                            <IdCell id={p.numero} meta={p.solicitado_por || "—"} />
                          </LedgerTd>
                          <LedgerTd className="whitespace-nowrap text-muted-foreground">{dataStr(p.data_pedido)}</LedgerTd>
                          <LedgerTd className="max-w-40">
                            <span className="block truncate">{p.fornecedor_nome}</span>
                            {p.importacao && (
                              <StatusBadge tom="info" className="mt-1">Importação</StatusBadge>
                            )}
                          </LedgerTd>
                          <LedgerTd className="tabular-nums whitespace-nowrap">
                            {p.importacao && !toNum(p.total)
                              ? <span className="text-xs font-medium text-muted-foreground">Na importação</span>
                              : toNum(p.total).toLocaleString("pt-AO")}
                          </LedgerTd>
                          <LedgerTd className="text-center">
                            <div className="flex flex-col items-center gap-1">
                              <StatusBadge tom="neutral" className={st.badge}>{st.label}</StatusBadge>
                              {p.fracionamento_suspeito && (
                                <span title="Soma mensal ao mesmo fornecedor ultrapassa a alçada">
                                  <StatusBadge tom="warning">Fracionamento</StatusBadge>
                                </span>
                              )}
                              {p.estado === "pendente" && p.exige_direcao && !p.fracionamento_suspeito && (
                                <span className="text-[10px] font-medium text-warning-ink">Direção</span>
                              )}
                              {p.prioridade && p.prioridade !== "normal" && (
                                <StatusBadge tom={p.prioridade === "urgente" ? "danger" : "warning"}>
                                  {p.prioridade === "urgente" ? "Urgente" : "Reposição stock"}
                                </StatusBadge>
                              )}
                            </div>
                          </LedgerTd>
                          <LedgerTd className="text-center">
                            {p.importacao && !p.pago ? (
                              <StatusBadge tom="info">Via importação</StatusBadge>
                            ) : (
                              <div className="flex flex-col items-center gap-0.5">
                                <StatusBadge tom={p.pago ? "success" : p.valor_pago > 0 ? "info" : "warning"}>
                                  {p.pago
                                    ? "Pago"
                                    : p.valor_pago > 0
                                      ? `Parcial — falta ${toNum(p.saldo).toLocaleString("pt-AO")} Kz`
                                      : `${toNum(p.saldo).toLocaleString("pt-AO")} Kz por pagar`}
                                </StatusBadge>
                                {p.valor_pago > 0 && p.conta_bancaria_nome && (
                                  <span className="text-[10px] font-medium text-muted-foreground">{p.conta_bancaria_nome}</span>
                                )}
                              </div>
                            )}
                          </LedgerTd>
                          <LedgerTd><RowMenu ariaLabel="Ações da compra" itens={itens} /></LedgerTd>
                        </LedgerTr>
                      );
                    })}
                  </tbody>
                </>
              )}

              {aba === "recepcoes" && (
                <>
                  <thead>
                    <tr className="border-b border-border">
                      <LedgerTh>Nº</LedgerTh>
                      <LedgerTh>Data recepção</LedgerTh>
                      <LedgerTh>Fornecedor</LedgerTh>
                      <LedgerTh>Valor (Kz)</LedgerTh>
                      <LedgerTh className="text-center">Estado</LedgerTh>
                      <LedgerTh className="text-center">Pagamento</LedgerTh>
                      <LedgerTh className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {visiveis.map((p) => {
                      const acoes = [
        { icone: "description", rotulo: "Requisição de Compra (PDF)", onClick: () => pedidoPdf(p) },
        { icone: "picture_as_pdf", rotulo: "Ordem de Compra — enviar ao fornecedor (PDF)", onClick: () => ordemCompraPdf(p) },
      ];
                      return (
                      <LedgerTr key={p.id}>
                        <LedgerTd>
                          <IdCell id={p.numero} meta={formatHora(p.data_recebimento)} />
                        </LedgerTd>
                        <LedgerTd className="whitespace-nowrap text-muted-foreground">{dataStr(p.data_recebimento)}</LedgerTd>
                        <LedgerTd className="max-w-40">
                          <span className="block truncate">{p.fornecedor_nome}</span>
                          {p.importacao && (
                            <StatusBadge tom="info" className="mt-1">Importação</StatusBadge>
                          )}
                        </LedgerTd>
                        <LedgerTd className="tabular-nums whitespace-nowrap">
                          {p.importacao && !toNum(p.total)
                            ? <span className="text-xs font-medium text-muted-foreground">Na importação</span>
                            : toNum(p.total).toLocaleString("pt-AO")}
                        </LedgerTd>
                        <LedgerTd className="text-center">
                          <div className="flex flex-col items-center gap-1">
                            <StatusBadge tom="success">Recebida</StatusBadge>
                            {p.importacao && (
                              <span className="text-[10px] font-medium text-muted-foreground">Via importação</span>
                            )}
                          </div>
                        </LedgerTd>
                        <LedgerTd className="text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            <StatusBadge tom={p.pago ? "success" : p.valor_pago > 0 ? "info" : "warning"}>
                              {p.pago
                                ? "Pago"
                                : p.valor_pago > 0
                                  ? `Parcial — falta ${toNum(p.saldo).toLocaleString("pt-AO")} Kz`
                                  : `${toNum(p.saldo).toLocaleString("pt-AO")} Kz por pagar`}
                            </StatusBadge>
                            {p.valor_pago > 0 && p.conta_bancaria_nome && (
                              <span className="text-[10px] font-medium text-muted-foreground">{p.conta_bancaria_nome}</span>
                            )}
                          </div>
                        </LedgerTd>
                        <LedgerTd>
                          <RowMenu ariaLabel="Ações da recepção" itens={acoes} />
                        </LedgerTd>
                      </LedgerTr>
                      );
                    })}
                  </tbody>
                </>
              )}
            </LedgerTable>
            {vazio && (
              <LedgerEmpty icone="shopping_cart">
                {termo
                  ? "Nenhum registo corresponde à pesquisa"
                  : aba === "recepcoes"
                    ? "Nenhuma recepção registada"
                    : "Nenhuma compra registada"}
              </LedgerEmpty>
            )}
            <Paginacao {...pag} label="registos" />
          </>
        )}
      </Ledger>
      </>
      )}

      <PedidoFormModal
        key={`novo-${novoPedido.sessao}`}
        open={novoPedido.open}
        onClose={() => setNovoPedido((s) => ({ ...s, open: false }))}
        fornecedores={fornecedores}
        materiais={materiais}
        materialInicial={novoPedido.inicial || null}
        nomeUsuario={nomeUsuario}
        onConfirm={confirmarNovaEncomenda}
      />

      <FichaControloOCModal
        key={`controlo-${fichaControlo.sessao}`}
        open={fichaControlo.open}
        onClose={() => setFichaControlo((s) => ({ ...s, open: false }))}
        pedidos={pedidos}
        org={org}
      />

      <SelecionarPedidoRececaoModal
        open={novaRececao}
        onClose={() => setNovaRececao(false)}
        pedidos={pedidos}
        onEscolher={(pedido) => {
          setNovaRececao(false);
          abrirReceber(pedido);
        }}
      />

      <PedidoReceberModal
        key={`receber-${receber.sessao}`}
        open={receber.open}
        pedido={receber.pedido}
        onClose={() => setReceber((s) => ({ ...s, open: false }))}
        onConfirm={confirmarRecebimento}
      />

      <ConfirmDialog
        open={cancelar.open}
        onClose={() => setCancelar({ open: false, pedido: null })}
        onConfirm={confirmarCancelamento}
        loading={cancelando}
        title="Anular compra"
        confirmLabel="Anular"
        cancelLabel="Voltar"
        icon="block"
        description={cancelar.pedido ? `Tem a certeza que deseja anular a compra ${cancelar.pedido.numero}? A compra fica no registo como anulada.` : ""}
      />
    </div>
  );
}
