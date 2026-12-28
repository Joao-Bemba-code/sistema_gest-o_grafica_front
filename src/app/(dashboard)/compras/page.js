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
import * as servicoCotacoes from "@/services/cotacoes";
import CotacaoFormModal from "@/components/estoque/CotacaoFormModal";
import CotacaoAnexosModal from "@/components/estoque/CotacaoAnexosModal";
import { useToast } from "@/components/Toast";
import PedidoFormModal from "@/components/estoque/PedidoFormModal";
import FichaControloOCModal from "@/components/estoque/FichaControloOCModal";
import PedidoReceberModal from "@/components/estoque/PedidoReceberModal";
import PedidoPagarModal from "@/components/estoque/PedidoPagarModal";
import CadastrosTab from "@/components/vendas/CadastrosTab";
import ImportacaoTab from "@/components/compras/ImportacaoTab";
import {
  listar as listarPedidos,
  criar as criarPedido,
  receber as receberPedido,
  cancelar as cancelarPedido,
  aprovar as aprovarPedido,
  rejeitar as rejeitarPedido,
  enviar as enviarPedido,
  pagar as pagarPedido,
} from "@/services/pedidos";
import { gerarPedidoPDF } from "@/lib/estoquePdf";
import { formatHora, formatKz, toNum } from "@/lib/estoque";
import { podeAtual } from "@/lib/permissoes";

const TABS = [
  { id: "fornecedores", label: "F01 Fornecedores", icon: "groups" },
  { id: "cotacoes", label: "F03 Cotações / RFQ", icon: "request_quote" },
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
  const [cotacoesLista, setCotacoesLista] = useState([]);
  const [carregandoCotacoes, setCarregandoCotacoes] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState({ termo: "" });
  const [modalCotacao, setModalCotacao] = useState({ open: false, sessao: 0 });
  const [cotacaoAnexos, setCotacaoAnexos] = useState(null);

  const [novoPedido, setNovoPedido] = useState({ open: false, sessao: 0 });
  const [fichaControlo, setFichaControlo] = useState({ open: false, sessao: 0 });
  const [receber, setReceber] = useState({ open: false, pedido: null, sessao: 0 });
  const [pagar, setPagar] = useState({ open: false, pedido: null, sessao: 0 });
  const [cancelar, setCancelar] = useState({ open: false, pedido: null });
  const [cancelando, setCancelando] = useState(false);

  const recarregar = useCallback(async () => {
    const [p] = await Promise.allSettled([listarPedidos()]);
    setPedidos(p.status === "fulfilled" && Array.isArray(p.value) ? p.value : []);
  }, []);

  const carregarCotacoes = useCallback(async () => {
    setCarregandoCotacoes(true);
    try {
      const r = await servicoCotacoes.listar();
      const lista = Array.isArray(r) ? r : (r?.data || []);
      setCotacoesLista(lista);
      return lista;
    } catch {
      setCotacoesLista([]);
      return [];
    } finally {
      setCarregandoCotacoes(false);
    }
  }, []);

    useEffect(() => {
    let activo = true;
    (async () => {
      await recarregar();
      if (activo) setCarregando(false);
    })();
    return () => { activo = false; };
  }, [recarregar]);

  const abrirAba = useCallback((id) => {
    router.replace(`/compras?tab=${id}`, { scroll: false });
  }, [router]);

  useEffect(() => {
    if (aba === "cotacoes") void carregarCotacoes();
  }, [aba, carregarCotacoes]);

  const podeCriarImportacao = podeAtual("compras", "criar");
  const novaImportacaoRef = useRef(null);

  const podeEditar = podeAtual("estoque", "editar");
  const podeCriarEncomenda = podeAtual("estoque", "criar") || podeAtual("compras", "criar");
  const podeAprovar = podeAtual("estoque", "aprovar") || podeAtual("compras", "aprovar");
  const podeRejeitar = podeAtual("estoque", "rejeitar") || podeAtual("compras", "rejeitar");
  const podeCancelar = podeAtual("estoque", "cancelar") || podeAtual("compras", "cancelar")
    || podeAtual("compras", "criar") || podeAtual("compras", "editar");

  const recebidos = useMemo(() => pedidos.filter((p) => p.estado === "recebido"), [pedidos]);

  const termo = filtro.termo.trim().toLowerCase();
  const listaAtual = useMemo(() => {
    if (aba === "cotacoes") {
      return cotacoesLista.filter((c) => !termo || `${c.numero} ${c.fornecedor_nome} ${c.descricao || ""}`.toLowerCase().includes(termo));
    }
    if (aba === "encomendas") {
      return pedidos.filter((p) => !termo || `${p.numero} ${p.fornecedor_nome}`.toLowerCase().includes(termo));
    }
    return recebidos.filter((p) => !termo || `${p.numero} ${p.fornecedor_nome}`.toLowerCase().includes(termo));
  }, [aba, pedidos, recebidos, cotacoesLista, termo]);

  const { visiveis, ...pag } = usePaginacao({ items: listaAtual });

  const abrirNovoPedido = useCallback(() => setNovoPedido((s) => ({ open: true, sessao: s.sessao + 1 })), []);
  const abrirReceber = useCallback((pedido) => setReceber((s) => ({ open: true, pedido, sessao: s.sessao + 1 })), []);
  const abrirPagar = useCallback((pedido) => setPagar((s) => ({ open: true, pedido, sessao: s.sessao + 1 })), []);

  const criarCompraDeCotacao = useCallback((cotacao) => {
    if (!cotacao) return;
    const mat = (materiais || []).find((m) => m.id === cotacao.material_id) || null;
    setNovoPedido({
      open: true,
      sessao: Date.now(),
      inicial: {
        fornecedor_id: cotacao.fornecedor_id || "",
        fornecedor: cotacao.fornecedor_nome || "",
        compra_direta: !cotacao.material_id,
        cotacao_id: cotacao.id,
        observacoes: `Gerada a partir da cotação ${cotacao.numero || ""}`.trim(),
        itens: [{
          material_id: cotacao.material_id ? String(cotacao.material_id) : "",
          descricao: cotacao.material_nome || cotacao.descricao || "",
          quantidade: cotacao.quantidade ? String(cotacao.quantidade) : "1",
          preco_unit: cotacao.preco_unit != null ? String(cotacao.preco_unit) : (cotacao.valor_total != null ? String(cotacao.valor_total) : ""),
          unidade: cotacao.unidade || (mat?.unidade || "un"),
        }],
      },
    });
  }, [materiais]);

  const pedidoPdf = useCallback((pedido) => gerarPedidoPDF(pedido, org), [org]);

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

  const confirmarPagamento = useCallback(
    async (dados) => {
      const pedido = pagar.pedido;
      if (!pedido) return false;
      try {
        await pagarPedido(pedido.id, dados);
        await recarregar();
        addToast(`Pagamento da compra ${pedido.numero} registado`, "success");
        return true;
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao registar o pagamento", "error");
        return false;
      }
    },
    [pagar.pedido, recarregar, addToast]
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
        addToast(`Compra ${pedido.numero} enviada ao fornecedor`, "success");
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
            Fornecedores, requisições, cotações, ordens de compra e receções.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {aba === "cotacoes" && podeCriarEncomenda && (
            <button
              type="button"
              onClick={() => setModalCotacao((st) => ({ open: true, sessao: st.sessao + 1 }))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
            >
              <Icon name="add" className="text-base" /> Nova Cotação
            </button>
          )}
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
          {["encomendas", "recepcoes"].includes(aba) && podeCriarEncomenda && (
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
              {aba === "cotacoes" && (
                <>
                  <thead>
                    <tr className="border-b border-border">
                      <LedgerTh>Nº</LedgerTh>
                      <LedgerTh>Data</LedgerTh>
                      <LedgerTh>Fornecedor</LedgerTh>
                      <LedgerTh>Valor (Kz)</LedgerTh>
                      <LedgerTh className="text-center">Estado</LedgerTh>
                      <LedgerTh className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {visiveis.map((c) => {
                      const acoes = [];
                      const valorCot = toNum(c.valor_total);
                      const exigeAprovacaoDirecao = valorCot > 200000;
                      acoes.push({ icone: "attach_file", rotulo: "Ver/Anexar ficheiros", onClick: () => setCotacaoAnexos(c) });
                      if (podeCriarEncomenda && c.estado !== "comprada") {
                        acoes.push({
                          icone: "shopping_cart_checkout",
                          rotulo: exigeAprovacaoDirecao && !podeAprovar
                            ? "Criar compra (exige aprovação da Direção)"
                            : "Criar compra a partir desta cotação",
                          onClick: () => {
                            if (exigeAprovacaoDirecao && !podeAprovar) {
                              addToast("Cotação acima de 200.000 Kz: só um utilizador com permissão de aprovação (Direção/Responsável) pode converter em compra direta. A requisição seguirá para aprovação.", "warning");
                            }
                            criarCompraDeCotacao(c);
                          },
                        });
                      }
                      if (c.estado !== "selecionada") {
                        acoes.push({ icone: "check_circle", rotulo: "Marcar como selecionada", onClick: async () => {
                          try { await servicoCotacoes.atualizarEstado(c.id, "selecionada"); addToast("Cotação selecionada", "success"); await carregarCotacoes(); }
                          catch (e) { addToast(e?.message || "Erro ao atualizar", "error"); }
                        } });
                      }
                      if (c.estado !== "rejeitada") {
                        acoes.push({ icone: "cancel", rotulo: "Marcar como rejeitada", danger: true, onClick: async () => {
                          try { await servicoCotacoes.atualizarEstado(c.id, "rejeitada"); addToast("Cotação rejeitada", "success"); await carregarCotacoes(); }
                          catch (e) { addToast(e?.message || "Erro ao atualizar", "error"); }
                        } });
                      }
                      if (c.estado === "selecionada") {
                        acoes.push({ icone: "shopping_cart", rotulo: "Marcar como comprada", onClick: async () => {
                          try { await servicoCotacoes.atualizarEstado(c.id, "comprada"); addToast("Cotação marcada como comprada", "success"); await carregarCotacoes(); }
                          catch (e) { addToast(e?.message || "Erro ao atualizar", "error"); }
                        } });
                      }
                      const estadoCfg = {
                        pendente: { tom: "warning", label: "Pendente" },
                        selecionada: { tom: "info", label: "Selecionada" },
                        comprada: { tom: "success", label: "Comprada" },
                        rejeitada: { tom: "danger", label: "Rejeitada" },
                      };
                      const ec = estadoCfg[c.estado] || { tom: "neutral", label: c.estado || "Pendente" };
                      const refItem = c.material_nome || c.descricao || "Item cotado";
                      return (
                        <LedgerTr key={c.id}>
                          <LedgerTd>
                            <p className="font-bold text-foreground">{c.numero || "-"}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">Ref.: <span className="font-medium text-foreground/80">{refItem}</span></p>
                          </LedgerTd>
                          <LedgerTd>{c.data_cotacao ? new Date(c.data_cotacao).toLocaleDateString("pt-AO") : "-"}</LedgerTd>
                          <LedgerTd>
                            <p className="font-medium text-foreground">{c.fornecedor_nome || "-"}</p>
                            {c.material_nome && c.descricao && c.descricao !== c.material_nome && (
                              <p className="mt-0.5 text-xs text-muted-foreground truncate max-w-[220px]">{c.descricao}</p>
                            )}
                          </LedgerTd>
                          <LedgerTd className="font-semibold text-brand-ink">
                            {toNum(c.valor_total).toLocaleString("pt-AO")}
                            {exigeAprovacaoDirecao && <p className="mt-0.5 text-[10px] font-medium text-warning-ink">Exige aprovação Direção</p>}
                          </LedgerTd>
                          <LedgerTd className="text-center"><StatusBadge tom={ec.tom}>{ec.label}</StatusBadge></LedgerTd>
                          <LedgerTd><RowMenu ariaLabel="Ações da cotação" itens={acoes} /></LedgerTd>
                        </LedgerTr>
                      );
                    })}
                  </tbody>
                </>
              )}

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
                      itens.push({ icone: "print", rotulo: "Imprimir (PDF)", onClick: () => pedidoPdf(p) });
                      if (p.estado === "pendente" && podeAprovar) {
                        itens.push({ icone: "check_circle", rotulo: p.exige_direcao ? "Aprovar (Direção)" : "Aprovar", onClick: () => aprovarEncomenda(p) });
                      }
                      if (p.estado === "pendente" && podeRejeitar) {
                        itens.push({ icone: "cancel", rotulo: "Rejeitar", danger: true, onClick: () => rejeitarEncomenda(p) });
                      }
                      if (p.estado === "aprovado" && podeEditar) {
                        itens.push({ icone: "send", rotulo: "Enviar ao fornecedor", onClick: () => enviarEncomenda(p) });
                      }
                      if (p.estado === "enviado" && podeEditar) {
                        itens.push({ icone: "download", rotulo: p.compra_direta ? "Registar receção (sem stock)" : "Registar receção/entrada", onClick: () => abrirReceber(p) });
                      }
                      // Encomenda de importação: o pagamento é tratado no processo de importação.
                      if (!p.pago && !p.importacao && !["cancelado", "pendente", "rejeitado"].includes(p.estado) && podeEditar) {
                        itens.push({ icone: "payments", rotulo: "Registar pagamento", onClick: () => abrirPagar(p) });
                      }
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
                              <StatusBadge tom={p.pago ? "success" : "warning"}>
                                {p.pago ? "Pago" : `${toNum(p.saldo).toLocaleString("pt-AO")} Kz por pagar`}
                              </StatusBadge>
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
                      const acoes = [{ icone: "print", rotulo: "Imprimir (PDF)", onClick: () => pedidoPdf(p) }];
                      if (!p.pago && !p.importacao && podeEditar) {
                        acoes.push({ icone: "payments", rotulo: "Registar pagamento", onClick: () => abrirPagar(p) });
                      }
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
                          <StatusBadge tom={p.pago ? "success" : "warning"}>
                            {p.pago ? "Pago" : `${toNum(p.saldo).toLocaleString("pt-AO")} Kz por pagar`}
                          </StatusBadge>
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
              <LedgerEmpty icone={aba === "cotacoes" ? "request_quote" : "shopping_cart"}>
                {termo
                  ? "Nenhum registo corresponde à pesquisa"
                  : aba === "cotacoes"
                    ? "Nenhuma cotação registada"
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

      <PedidoReceberModal
        key={`receber-${receber.sessao}`}
        open={receber.open}
        pedido={receber.pedido}
        onClose={() => setReceber((s) => ({ ...s, open: false }))}
        onConfirm={confirmarRecebimento}
      />

      <PedidoPagarModal
        key={`pagar-${pagar.sessao}`}
        open={pagar.open}
        pedido={pagar.pedido}
        onClose={() => setPagar((s) => ({ ...s, open: false }))}
        onConfirm={confirmarPagamento}
      />

      <CotacaoFormModal
        key={`cotacao-${modalCotacao.sessao}`}
        open={modalCotacao.open}
        onClose={() => setModalCotacao((st) => ({ ...st, open: false }))}
        fornecedores={fornecedores}
        materiais={materiais}
        onConfirm={async (dados, ficheiros) => {
          try {
            const criada = await servicoCotacoes.criar(dados);
            if (ficheiros && ficheiros.length) {
              await servicoCotacoes.anexarFicheiros(criada.id, ficheiros);
            }
            addToast("Cotação registada", "success");
            await carregarCotacoes();
            return true;
          } catch (e) {
            addToast(e?.response?.data?.erro || e?.message || "Erro ao guardar cotação", "error");
            return false;
          }
        }}
      />

      <CotacaoAnexosModal
        cotacao={cotacaoAnexos}
        open={!!cotacaoAnexos}
        onClose={() => setCotacaoAnexos(null)}
        onMudou={async () => {
          const lista = await carregarCotacoes();
          setCotacaoAnexos((atual) => (atual ? (lista || []).find((x) => x.id === atual.id) || atual : null));
        }}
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
