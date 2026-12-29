"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import FloatButton from "@/components/ui/FloatButton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CardSkeleton } from "@/components/Skeleton";
import RowMenu from "@/components/ui/RowMenu";
import Paginacao, { usePaginacao } from "@/components/ui/Paginacao";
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
import useMovimentacoes from "@/hooks/useMovimentacoes";
import { avisarNotificacoes } from "@/hooks/useNotificacoes";
import KpiGrid from "@/components/estoque/KpiGrid";
import MovimentacaoModal from "@/components/estoque/MovimentacaoModal";
import MovimentacoesModal from "@/components/estoque/MovimentacoesModal";
import ConversorModal from "@/components/estoque/ConversorModal";
import InventarioModal from "@/components/estoque/InventarioModal";
import ReservasModal from "@/components/estoque/ReservasModal";
import EditMaterialModal from "@/components/estoque/EditMaterialModal";
import TransferModal from "@/components/estoque/TransferModal";
import PerdasDesperdicioModal from "@/components/estoque/PerdasDesperdicioModal";
import EmptyState from "@/components/estoque/EmptyState";
import PedidoFormModal from "@/components/estoque/PedidoFormModal";
import PedidosModal from "@/components/estoque/PedidosModal";
import PedidoReceberModal from "@/components/estoque/PedidoReceberModal";
import MapaStockMinimoModal from "@/components/estoque/MapaStockMinimoModal";
import RequisicoesMaterialModal from "@/components/estoque/RequisicoesMaterialModal";
import { listar as listarRequisicoes, aprovar as aprovarRequisicao, rejeitar as rejeitarRequisicao } from "@/services/requisicoesMaterial";
import { familias, normalizarFamilia, normalizarTipoItem, toNum, especificacoesObjeto, tipoChaveDe } from "@/lib/estoque";
import { gerarFichaMaterialPDF, gerarPedidoPDF, gerarOrdemCompraPDF } from "@/lib/estoquePdf";
import {
  criar as criarPedido,
  listar as listarPedidos,
  enviar as enviarPedido,
  cancelar as cancelarPedido,
  receber as receberPedido,
} from "@/services/pedidos";
import { remover as removerMaterial } from "@/services/materiais";
import { podeAtual } from "@/lib/permissoes";
import { useToast } from "@/components/Toast";

/* Paleta do módulo stocks (referência KAMGEST) */
const STATUS_META = {
  ok: { label: "Normal", badge: "border-transparent bg-success/15 text-success-ink" },
  repor: { label: "Atenção", badge: "border-transparent bg-warning/15 text-warning-ink" },
  esgotado: { label: "Crítico", badge: "border-transparent bg-error/15 text-error-ink" },
};

// Categoria/grupo/família podem vir da categoria ligada ou dos campos digitados à mão.
const espDe = (i) => especificacoesObjeto(i.especificacoes);
const nomeCategoriaDe = (i) => (i.categoria && i.categoria.nome) || espDe(i).categoria || "";
const familiaDe = (i) => (i.categoria && i.categoria.familia) || espDe(i).familia || "";

const CAMPOS = [
  { value: "geral", label: "Todos os campos", obter: (i) => [i.nome, i.codigo, i.fornecedor, nomeCategoriaDe(i), familiaDe(i), espDe(i).grupo, espDe(i).subfamilia].join(" ") },
  { value: "nome", label: "Nome", obter: (i) => i.nome || "" },
  { value: "codigo", label: "Código / SKU", obter: (i) => i.codigo || "" },
  { value: "fornecedor", label: "Fornecedor", obter: (i) => i.fornecedor || "" },
  { value: "categoria", label: "Categoria", obter: (i) => nomeCategoriaDe(i) },
  { value: "familia", label: "Família", obter: (i) => familiaDe(i) },
];

const pillBase = "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors";
const pillAtiva = "bg-accent text-foreground";
const pillInativa = "text-muted-foreground hover:bg-accent/60 hover:text-foreground";

export default function EstoquePage() {
  return (
    <Suspense fallback={<CardSkeleton lines={8} />}>
      <ConteudoEstoque />
    </Suspense>
  );
}

function ConteudoEstoque() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addToast } = useToast();
  const {
    materiais, categorias, fornecedores, clientes, org, formatos,
    carregando, erro, carregar, nomeUsuario, totais, alertas,
    salvarMaterial, registrarMovimentacao, registrarTransferencia, converterFormatos, ajustarInventario,
    carregarReservas, cancelarReservaDe, reservarMaterial,
  } = useEstoque();
  const movs = useMovimentacoes({ org });

  const [requisicoes, setRequisicoes] = useState([]);
  const [reqCarregando, setReqCarregando] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  // Índice de materiais por id para o modal das requisições. Memoizado: sem
  // isto, cada render criava um objeto novo e a lista inteira re-renderizava.
  const materiaisPorId = useMemo(
    () => Object.fromEntries(materiais.map((x) => [x.id, x])),
    [materiais]
  );
  const [novoPedido, setNovoPedido] = useState({ open: false, materialInicial: null, sessao: 0 });
  const [mapaStock, setMapaStock] = useState({ open: false, sessao: 0 });
  const [pedidosCompra, setPedidosCompra] = useState([]);
  const [pedidosOpen, setPedidosOpen] = useState(false);
  const [pedidosCarregando, setPedidosCarregando] = useState(false);
  const [ocupadoPedidoId, setOcupadoPedidoId] = useState(null);
  const [pedidoReceber, setPedidoReceber] = useState({ open: false, pedido: null, sessao: 0 });
  const [cancelarPedidoAlvo, setCancelarPedidoAlvo] = useState(null);
  const [cancelandoPedido, setCancelandoPedido] = useState(false);

  const [filtro, setFiltro] = useState({ campo: "geral", operador: "contem", termo: "" });
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [ordem, setOrdem] = useState({ chave: "", dir: 1 });
  const [filtrosAbertos, setFiltrosAbertos] = useState(true);
  const [mov, setMov] = useState({ open: false, item: null, tipo: "entrada" });
  const [movSessao, setMovSessao] = useState(0);
  const [edit, setEdit] = useState({ open: false, item: null });
  const [editSessao, setEditSessao] = useState(0);
  const [convOpen, setConvOpen] = useState(false);

  // Quando o menu lateral pede "Movimentações", carregar os dados (uma vez por abertura).
  const tabAtual = searchParams.get("tab");
  const movAbertoRef = useRef(false);
  const reqAbertoRef = useRef(false);
  useEffect(() => {
    if (tabAtual === "movimentacoes" && !movAbertoRef.current) {
      movAbertoRef.current = true;
      movs.abrir();
    }
    if (tabAtual !== "movimentacoes") movAbertoRef.current = false;
  }, [tabAtual, movs.abrir]); // eslint-disable-line react-hooks/exhaustive-deps
  const [convSessao, setConvSessao] = useState(0);
  const [invOpen, setInvOpen] = useState(false);
  const [res, setRes] = useState({ open: false, item: null, reservas: [], carregando: false });
  const [eliminar, setEliminar] = useState(null);
  const [deletando, setDeletando] = useState(false);
  const [transfer, setTransfer] = useState({ open: false, item: null });
  const [pdModal, setPdModal] = useState({ open: false, item: null, tipo: "perda" });

  const filtrados = useMemo(() => {
    const termo = filtro.termo.trim().toLowerCase();
    let res = [...materiais];
    if (categoriaFiltro) {
      res = res.filter((i) => nomeCategoriaDe(i).toLowerCase() === categoriaFiltro.toLowerCase());
    }
    if (termo) {
      const cfg = CAMPOS.find((c) => c.value === filtro.campo) || CAMPOS[0];
      res = res.filter((i) => {
        const alvo = String(cfg.obter(i) || "").toLowerCase();
        if (filtro.operador === "igual") return alvo === termo;
        if (filtro.operador === "comeca") return alvo.startsWith(termo);
        return alvo.includes(termo);
      });
    }
    if (ordem.chave === "nome") res.sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt") * ordem.dir);
    if (ordem.chave === "codigo") res.sort((a, b) => String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt") * ordem.dir);
    if (ordem.chave === "stock") res.sort((a, b) => (toNum(a.estoque_disponivel) - toNum(b.estoque_disponivel)) * ordem.dir);
    return res;
  }, [materiais, filtro, ordem, categoriaFiltro]);

  const visiveis = filtrados;

  const { visiveis: paginaVisiveis, ...pag } = usePaginacao({ items: visiveis });

  const abrirEntrada = useCallback((item) => {
    setMovSessao((s) => s + 1);
    setMov({ open: true, item, tipo: "entrada" });
  }, []);
  const abrirSaida = useCallback((item) => {
    setMovSessao((s) => s + 1);
    setMov({ open: true, item, tipo: "saida" });
  }, []);
  const fecharMov = useCallback(() => setMov({ open: false, item: null, tipo: "entrada" }), []);

  const registrarMov = useCallback(
    (form) => registrarMovimentacao({ item: mov.item, tipo: mov.tipo, dados: form }),
    [mov.item, mov.tipo, registrarMovimentacao]
  );

  const abrirEdicao = useCallback((item) => {
    setEditSessao((s) => s + 1);
    setEdit({ open: true, item });
  }, []);
  const fecharEdicao = useCallback(() => setEdit({ open: false, item: null }), []);
  const salvarEdicao = useCallback((form, id) => salvarMaterial(form, id), [salvarMaterial]);

  const abrirConversor = useCallback(() => {
    setConvSessao((s) => s + 1);
    setConvOpen(true);
  }, []);

  const abrirReservas = useCallback(
    async (item) => {
      setRes({ open: true, item, reservas: [], carregando: true });
      const r = await carregarReservas(item.id);
      setRes({ open: true, item, reservas: r, carregando: false });
    },
    [carregarReservas]
  );
  const fecharReservas = useCallback(() => setRes({ open: false, item: null, reservas: [], carregando: false }), []);
  const cancelarReservaAtiva = useCallback(
    async (reserva) => {
      setRes((prev) =>
        prev.item
          ? { ...prev, reservas: prev.reservas.map((r) => (r.id === reserva.id ? { ...r, estado: "cancelada" } : r)) }
          : prev
      );
      return cancelarReservaDe(reserva);
    },
    [cancelarReservaDe]
  );

  const confirmarReserva = useCallback(async (dados) => {
    const ok = await reservarMaterial(dados);
    if (ok) {
      const r = await carregarReservas(dados.material_id);
      setRes((prev) => ({ ...prev, reservas: r }));
    }
    return ok;
  }, [reservarMaterial, carregarReservas]);

  const fichaPdf = useCallback((item) => gerarFichaMaterialPDF(item, org), [org]);

  const abrirTransferencia = useCallback((item) => setTransfer({ open: true, item }), []);
  const fecharTransferencia = useCallback(() => setTransfer({ open: false, item: null }), []);
  const confirmarTransferencia = useCallback((dados) => registrarTransferencia(dados).then((ok) => { if (ok) fecharTransferencia(); return ok; }), [registrarTransferencia, fecharTransferencia]);

  const abrirPerda = useCallback((item) => setPdModal({ open: true, item, tipo: "perda" }), []);
  const abrirDesperdicio = useCallback((item) => setPdModal({ open: true, item, tipo: "desperdicio" }), []);
  const fecharPdModal = useCallback(() => setPdModal({ open: false, item: null, tipo: "perda" }), []);
  const confirmarPdModal = useCallback(async (dados) => {
    if (!pdModal.item) return false;
    const ok = await registrarMovimentacao({ item: pdModal.item, tipo: dados.tipo, dados });
    if (ok) { setPdModal({ open: false, item: null, tipo: "perda" }); }
    return ok;
  }, [pdModal.item, registrarMovimentacao]);

  const eliminarMaterial = useCallback(async () => {
    if (!eliminar) return;
    setDeletando(true);
    try {
      await removerMaterial(eliminar.id);
      await carregar();
      addToast("Material removido com sucesso", "success");
      setEliminar(null);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao remover material", "error");
    } finally {
      setDeletando(false);
    }
  }, [eliminar, carregar, addToast]);

  // Busca TODAS as requisições da organização (pendentes, aprovadas,
  // rejeitadas, canceladas e concluídas) — o backend não aplica filtro por
  // estado quando nenhum é enviado. Qualquer falha é mostrada ao utilizador
  // em vez de deixar o painel vazio sem explicação.
  const recarregarRequisicoes = useCallback(async () => {
    try {
      const data = await listarRequisicoes();
      setRequisicoes(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao carregar as requisições", "error");
    }
  }, [addToast]);

  const abrirRequisicoes = useCallback(async () => {
    setReqOpen(true);
    setReqCarregando(true);
    try {
      const data = await listarRequisicoes();
      setRequisicoes(Array.isArray(data) ? data : []);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao carregar as requisições", "error");
    } finally {
      setReqCarregando(false);
    }
  }, [addToast]);

  // O link da notificação chega como /estoque?requisicoes=1: abre o painel,
  // senão o utilizador não encontra o pedido que a campainha anunciou. Lê-se
  // pelo useSearchParams (e não do window.location) para funcionar também
  // quando o clique acontece já com a página de estoque aberta.
  const querRequisicoes = searchParams.get("requisicoes") === "1";
  useEffect(() => {
    if (!querRequisicoes) return;
    const timer = setTimeout(() => {
      abrirRequisicoes();
      const p = new URLSearchParams(window.location.search);
      p.delete("requisicoes");
      const q = p.toString();
      router.replace(`/estoque${q ? `?${q}` : ""}`, { scroll: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [querRequisicoes, abrirRequisicoes, router]);

  // Quando o menu lateral pede "Requisições", abrir o painel e carregar a
  // lista. Sem isto o modal abria vazio: a lista só era carregada pelo link
  // da notificação (?requisicoes=1) ou pelo botão antigo da página.
  useEffect(() => {
    if (tabAtual === "requisicoes" && !reqAbertoRef.current) {
      reqAbertoRef.current = true;
      abrirRequisicoes();
    }
    if (tabAtual !== "requisicoes") reqAbertoRef.current = false;
  }, [tabAtual, abrirRequisicoes]);

  const confirmarAprovacaoRequisicao = useCallback(
    async (requisicao, dados) => {
      try {
        await aprovarRequisicao(requisicao.id, dados);
        await Promise.all([recarregarRequisicoes(), carregar()]);
        avisarNotificacoes();
        addToast(
          `Requisição ${requisicao.numero} aprovada — saída registada: preparou ${dados?.preparado_por || "?"}, entregou ${dados?.entregue_por || "?"}, recebeu ${dados?.recebido_por || "?"}`,
          "success"
        );
        return true;
      } catch (err) {
        const proibido = err.response?.status === 403;
        addToast(
          proibido
            ? "Não tem permissão para aprovar requisições de material"
            : err.response?.data?.erro || "Erro ao aprovar a requisição",
          "error"
        );
        return false;
      }
    },
    [recarregarRequisicoes, carregar, addToast]
  );

  const confirmarRejeicaoRequisicao = useCallback(
    async (requisicao, motivo) => {
      try {
        await rejeitarRequisicao(requisicao.id, motivo);
        await recarregarRequisicoes();
        avisarNotificacoes();
        addToast(`Requisição ${requisicao.numero} rejeitada`, "success");
        return true;
      } catch (err) {
        const proibido = err.response?.status === 403;
        addToast(
          proibido
            ? "Não tem permissão para rejeitar requisições de material"
            : err.response?.data?.erro || "Erro ao rejeitar a requisição",
          "error"
        );
        return false;
      }
    },
    [recarregarRequisicoes, addToast]
  );

  const abrirNovoPedido = useCallback((item = null) => {
    setNovoPedido((s) => ({ open: true, materialInicial: item, sessao: s.sessao + 1 }));
  }, []);
  const fecharNovoPedido = useCallback(() => setNovoPedido((s) => ({ ...s, open: false })), []);

  const recarregarPedidos = useCallback(async () => {
    setPedidosCarregando(true);
    try {
      const lista = await listarPedidos();
      setPedidosCompra(Array.isArray(lista) ? lista : []);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao carregar os pedidos de compra", "error");
    } finally {
      setPedidosCarregando(false);
    }
  }, [addToast]);

  const abrirPedidos = useCallback(() => {
    setPedidosOpen(true);
    recarregarPedidos();
  }, [recarregarPedidos]);

  const confirmarCriacao = useCallback(async (dados) => {
    try {
      await criarPedido(dados);
      addToast("Pedido de compra criado", "success");
      await recarregarPedidos();
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao criar pedido", "error");
      return false;
    }
  }, [addToast, recarregarPedidos]);

  const enviarPedidoAcao = useCallback(async (p) => {
    setOcupadoPedidoId(p.id);
    try {
      await enviarPedido(p.id);
      await recarregarPedidos();
      addToast(`OC ${p.numero} enviada ao fornecedor — use "Ordem de Compra (fornecedor)" para enviar o PDF`, "success");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao enviar ao fornecedor", "error");
    } finally {
      setOcupadoPedidoId(null);
    }
  }, [recarregarPedidos, addToast]);

  const abrirReceberPedido = useCallback((p) => {
    setPedidoReceber((s) => ({ open: true, pedido: p, sessao: s.sessao + 1 }));
  }, []);

  const confirmarReceberPedido = useCallback(async (itens) => {
    const p = pedidoReceber.pedido;
    if (!p) return false;
    try {
      await receberPedido(p.id, itens);
      await Promise.all([carregar(), recarregarPedidos()]);
      addToast(`Entrada da encomenda ${p.numero} registada — stock actualizado`, "success");
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao registar entrada no stock", "error");
      return false;
    }
  }, [pedidoReceber.pedido, carregar, recarregarPedidos, addToast]);

  const confirmarCancelarPedido = useCallback(async () => {
    if (!cancelarPedidoAlvo) return;
    setCancelandoPedido(true);
    try {
      await cancelarPedido(cancelarPedidoAlvo.id);
      await recarregarPedidos();
      addToast(`Pedido ${cancelarPedidoAlvo.numero} anulado`, "success");
      setCancelarPedidoAlvo(null);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao anular o pedido", "error");
    } finally {
      setCancelandoPedido(false);
    }
  }, [cancelarPedidoAlvo, recarregarPedidos, addToast]);

  if (erro && materiais.length === 0) {
    return (
      <div role="alert" className="rounded-[14px] border border-destructive/30 bg-destructive/10 p-8 text-center">
        <Icon name="error" className="text-4xl text-destructive mb-2 block mx-auto" />
        <p className="font-semibold text-destructive">Erro ao carregar estoque</p>
        <p className="text-xs text-muted-foreground mt-1">{typeof erro === "string" ? erro : "Não foi possível obter os materiais do servidor. Verifica a ligação à internet e tenta de novo."}</p>
        <Button className="mt-4" variant="outline" onClick={() => carregar()} loading={carregando}>
          <Icon name="refresh" className="text-sm" />
          Tentar novamente
        </Button>
      </div>
    );
  }

  const carregandoInicial = carregando && materiais.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Gestão de Stocks</h1>
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            Materiais, consumíveis e produtos acabados · {materiais.length} {materiais.length === 1 ? "artigo" : "artigos"}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={abrirPedidos}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Icon name="shopping_cart" className="text-base" /> Pedidos de Compra
          </button>
          <button
            type="button"
            onClick={() => setMapaStock((s) => ({ open: true, sessao: s.sessao + 1 }))}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Icon name="list" className="text-base" /> Mapa de Stock Mínimo
          </button>
          <button
            type="button"
            onClick={() => router.push("/estoque/novo")}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Icon name="add" className="text-base" /> Novo Artigo
          </button>
        </div>
      </div>

      <KpiGrid totais={totais} alertas={alertas} materiais={materiais} />

      {alertas.length > 0 && (
        <div className="rounded-[14px] border border-error/25 bg-error/10 p-4 flex items-start gap-3">
          <span className="w-10 h-10 shrink-0 rounded-lg bg-error/15 flex items-center justify-center border border-error/25">
            <Icon name="warning" className="text-xl text-error-ink" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-error-ink">Materiais abaixo do ponto de pedido</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {alertas.map((a) => (
                <span key={a.id} className="inline-flex items-center gap-1.5 rounded-md border border-error/25 bg-error/15 px-[5px] py-0.5 text-xs font-medium text-error-ink">
                  <span className="font-mono">{a.nome}: {a.estoque_disponivel}/{a.ponto_ressuprimento || a.estoque_min} {a.unidade}</span>
                  <button
                    onClick={() => abrirNovoPedido(a)}
                    className="inline-flex items-center gap-1 rounded border border-error/25 px-1.5 py-0.5 text-[11px] transition-colors hover:bg-error hover:text-error-foreground"
                    title={`Criar pedido de compra para ${a.nome}`}
                  >
                    <Icon name="add_shopping_cart" className="text-[12px]" /> Pedir
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <Ledger rotulo="Materiais ledger">
        <LedgerHeader
          titulo="Materiais"
          subtitulo={`${visiveis.length} de ${materiais.length} materiais`}
          onToggleFiltros={() => setFiltrosAbertos((v) => !v)}
          filtrosAbertos={filtrosAbertos}
        />
        {filtrosAbertos && (
          <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5">
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              aria-label="Filtrar por categoria"
              className="h-8 rounded-lg border border-border bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
            >
              <option value="">Todas as categorias</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.nome}>{String(c.nome || "").trim()}</option>
              ))}
            </select>
            <FilterRow
              termo={filtro.termo}
              setTermo={(v) => setFiltro((f) => ({ ...f, termo: v }))}
              aoLimpar={() => setFiltro((f) => ({ ...f, termo: "" }))}
              placeholder="Pesquisar materiais por nome, código, fornecedor..."
            />
          </div>
        )}
        {carregandoInicial ? (
          <div className="p-4"><CardSkeleton lines={6} /></div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh onSort={() => setOrdem((p) => (p.chave === "codigo" ? { chave: "codigo", dir: -p.dir } : { chave: "codigo", dir: 1 }))} ativo={ordem.chave === "codigo"}>Código</LedgerTh>
                  <LedgerTh onSort={() => setOrdem((p) => (p.chave === "nome" ? { chave: "nome", dir: -p.dir } : { chave: "nome", dir: 1 }))} ativo={ordem.chave === "nome"}>Artigo</LedgerTh>
                  <LedgerTh>Unidade</LedgerTh>
                  <LedgerTh onSort={() => setOrdem((p) => (p.chave === "stock" ? { chave: "stock", dir: -p.dir } : { chave: "stock", dir: 1 }))} ativo={ordem.chave === "stock"}>Stock</LedgerTh>
                  <LedgerTh>Stock Mínimo</LedgerTh>
                  <LedgerTh>Situação</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {paginaVisiveis.map((item) => {
                  const mover = item.mover_estoque !== false;
                  const st = STATUS_META[item.status] || STATUS_META.ok;
                  const famTexto = familiaDe(item);
                  const familiaCfg = familias[normalizarFamilia(famTexto)] || { label: famTexto || "—" };
                  const unidade = item.unidade?.toUpperCase() || "UN";
                  return (
                    <LedgerTr key={item.id}>
                      <LedgerTd className="whitespace-nowrap">
                        <span className="block font-mono text-xs tabular-nums">{item.codigo || "—"}</span>
                      </LedgerTd>
                      <LedgerTd className="max-w-56">
                        <IdCell id={item.nome || "Item sem nome"} meta={familiaCfg.label} />
                      </LedgerTd>
                      <LedgerTd className="whitespace-nowrap text-muted-foreground">{unidade}</LedgerTd>
                      <LedgerTd>
                        {mover ? (
                          <span className="tabular-nums">{toNum(item.estoque_disponivel).toLocaleString("pt-AO")}</span>
                        ) : (
                          <span className="text-muted-foreground">Não controlado</span>
                        )}
                      </LedgerTd>
                      <LedgerTd className="tabular-nums whitespace-nowrap">
                        {mover ? toNum(item.estoque_min).toLocaleString("pt-AO") : "—"}
                      </LedgerTd>
                      <LedgerTd>
                        <StatusBadge tom="neutral" className={st.badge}>{st.label}</StatusBadge>
                      </LedgerTd>
                      <LedgerTd>
                        <RowMenu
                          ariaLabel="Ações do material"
                          itens={[
                            { icone: "add", rotulo: "Entrada", onClick: () => abrirEntrada(item) },
                            { icone: "remove", rotulo: "Saída", onClick: () => abrirSaida(item) },
                            { icone: "description", rotulo: "Ficha do material (PDF)", onClick: () => fichaPdf(item) },
                            { icone: "add_shopping_cart", rotulo: "Pedido de compra", onClick: () => abrirNovoPedido(item) },
                            ...(mover ? [
                              { icone: "swap_horiz", rotulo: "Transferência", onClick: () => abrirTransferencia(item) },
                              { icone: "warning", rotulo: "Registar perda", onClick: () => abrirPerda(item) },
                              { icone: "delete_sweep", rotulo: "Registar desperdício", onClick: () => abrirDesperdicio(item) },
                              { icone: "lock", rotulo: "Reservas", onClick: () => abrirReservas(item) },
                            ] : []),
                            { icone: "edit", rotulo: "Editar", onClick: () => abrirEdicao(item) },
                            { icone: "delete", rotulo: "Remover", danger: true, onClick: () => setEliminar(item) },
                          ]}
                        />
                      </LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {pag.total === 0 && (
              materiais.length === 0
                ? <LedgerEmpty icone="inventory_2">Nenhum material registado</LedgerEmpty>
                : <LedgerEmpty icone="search_off">Nenhum material corresponde ao filtro</LedgerEmpty>
            )}
            <Paginacao {...pag} label="materiais" />
          </>
        )}
      </Ledger>

      {!carregandoInicial && materiais.length === 0 && (
        <EmptyState categorias={categorias} fornecedores={fornecedores} />
      )}

      <MovimentacaoModal
        key={`mov-${movSessao}`}
        open={mov.open}
        item={mov.item}
        tipo={mov.tipo}
        onClose={fecharMov}
        onConfirm={registrarMov}
        clientes={clientes}
        fornecedores={fornecedores}
        nomeUsuario={nomeUsuario}
      />

      <MovimentacoesModal
        open={movs.open || tabAtual === "movimentacoes"}
        onClose={() => {
          movs.fechar();
          router.replace("/estoque?tab=materiais");
        }}
        movimentos={movs.movimentos}
        filtrados={movs.filtrados}
        visiveis={movs.visiveis}
        temMais={movs.temMais}
        carregarMais={movs.carregarMais}
        carregando={movs.carregando}
        filtro={movs.filtro}
        setFiltro={movs.setFiltro}
        busca={movs.busca}
        setBusca={movs.setBusca}
        gerarPDF={movs.gerarPDF}
        pdfId={movs.pdfId}
      />

      <PedidoFormModal
        key={`novo-${novoPedido.sessao}`}
        open={novoPedido.open}
        onClose={fecharNovoPedido}
        fornecedores={fornecedores}
        materiais={materiais}
        materialInicial={novoPedido.materialInicial}
        nomeUsuario={nomeUsuario}
        onConfirm={confirmarCriacao}
      />

      <PedidosModal
        open={pedidosOpen}
        onClose={() => setPedidosOpen(false)}
        pedidos={pedidosCompra}
        carregando={pedidosCarregando}
        podeEditar={podeAtual("estoque", "editar") || podeAtual("compras", "editar")}
        ocupadoId={ocupadoPedidoId}
        onNovo={() => { setPedidosOpen(false); abrirNovoPedido(null); }}
        onPdfFornecedor={(p) => gerarOrdemCompraPDF(p, org)}
        onPdfRequisicao={(p) => gerarPedidoPDF(p, org)}
        onEnviar={enviarPedidoAcao}
        onReceber={abrirReceberPedido}
        onCancelar={(p) => setCancelarPedidoAlvo(p)}
      />

      <PedidoReceberModal
        key={`receber-${pedidoReceber.sessao}`}
        open={pedidoReceber.open}
        pedido={pedidoReceber.pedido}
        onClose={() => setPedidoReceber((s) => ({ ...s, open: false }))}
        onConfirm={confirmarReceberPedido}
      />

      <ConfirmDialog
        open={Boolean(cancelarPedidoAlvo)}
        onClose={() => setCancelarPedidoAlvo(null)}
        onConfirm={confirmarCancelarPedido}
        loading={cancelandoPedido}
        title="Anular pedido de compra"
        confirmLabel="Anular"
        cancelLabel="Voltar"
        icon="block"
        description={cancelarPedidoAlvo ? `Tem a certeza que deseja anular o pedido ${cancelarPedidoAlvo.numero}?` : ""}
      />

      <MapaStockMinimoModal
        key={`mapa-${mapaStock.sessao}`}
        open={mapaStock.open}
        onClose={() => setMapaStock((s) => ({ ...s, open: false }))}
        materiais={materiais}
        org={org}
      />

      <RequisicoesMaterialModal
        open={reqOpen || tabAtual === "requisicoes"}
        onClose={() => {
          setReqOpen(false);
          router.replace("/estoque?tab=materiais");
        }}
        requisicoes={requisicoes}
        carregando={reqCarregando}
        materiaisPorId={materiaisPorId}
        org={org}
        nomeUsuario={nomeUsuario}
        podeAprovar={podeAtual("estoque", "editar")}
        onAprovar={confirmarAprovacaoRequisicao}
        onRejeitar={confirmarRejeicaoRequisicao}
      />

      <InventarioModal
        open={invOpen || tabAtual === "inventario"}
        onClose={() => {
          setInvOpen(false);
          router.replace("/estoque?tab=materiais");
        }}
        materiais={materiais}
        categorias={categorias}
        org={org}
        onGuardar={ajustarInventario}
      />

      <ConversorModal
        key={`conv-${convSessao}`}
        open={convOpen || tabAtual === "conversor"}
        onClose={() => {
          setConvOpen(false);
          router.replace("/estoque?tab=materiais");
        }}
        formatos={formatos}
        onCalcular={converterFormatos}
      />

      <ReservasModal
        open={res.open}
        onClose={fecharReservas}
        item={res.item}
        reservas={res.reservas}
        carregando={res.carregando}
        onCancelarReserva={cancelarReservaAtiva}
        onNovaReserva={confirmarReserva}
      />

      <EditMaterialModal
        key={`edit-${editSessao}`}
        open={edit.open}
        item={edit.item}
        categorias={categorias}
        fornecedores={fornecedores}
        formatos={formatos}
        materiais={materiais}
        onClose={fecharEdicao}
        onSave={salvarEdicao}
      />

      <TransferModal
        open={transfer.open}
        item={transfer.item}
        onClose={fecharTransferencia}
        onConfirm={confirmarTransferencia}
      />

      <PerdasDesperdicioModal
        open={pdModal.open}
        item={pdModal.item}
        tipo={pdModal.tipo}
        onClose={fecharPdModal}
        onConfirm={confirmarPdModal}
      />

      <ConfirmDialog
        open={Boolean(eliminar)}
        onClose={() => setEliminar(null)}
        onConfirm={eliminarMaterial}
        loading={deletando}
        title="Remover material"
        description={eliminar ? `Tem a certeza que deseja remover o material "${eliminar.nome}"? Esta ação não pode ser desfeita.` : ""}
      />

      <FloatButton href="/estoque/novo" label="Novo" icon="inventory_2" />
    </div>
  );
}
