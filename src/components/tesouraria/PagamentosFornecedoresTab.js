"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import { CardSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { StatusBadge } from "@/components/ui/Ledger";
import PedidoPagarModal from "@/components/estoque/PedidoPagarModal";
import { inputCls, toNum } from "@/lib/estoque";
import { podeAtual } from "@/lib/permissoes";
import {
  listar as listarPedidos,
  pagar as pagarPedido,
  estornarPagamento,
} from "@/services/pedidos";

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

function kz(v) {
  return toNum(v).toLocaleString("pt-AO", { maximumFractionDigits: 2 });
}

const FILTROS = [
  { id: "por_pagar", label: "Por pagar" },
  { id: "pagas", label: "Pagas" },
  { id: "todas", label: "Todas" },
];

// Pagamentos a fornecedores (encomendas de Compras). O pagamento é registado
// aqui, no Financeiro: cria a saída na Tesouraria, baixa o saldo do banco e
// liberta a receção/entrada no Stock em Compras.
export default function PagamentosFornecedoresTab() {
  const { addToast } = useToast();
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState("por_pagar");
  const [busca, setBusca] = useState("");
  const [pagar, setPagar] = useState({ open: false, pedido: null, sessao: 0 });
  const [estornar, setEstornar] = useState({ open: false, pedido: null });
  const [estornando, setEstornando] = useState(false);

  const podePagar = podeAtual("tesouraria", "criar") || podeAtual("tesouraria", "editar") || podeAtual("tesouraria", "aprovar")
    || podeAtual("financeiro", "criar") || podeAtual("financeiro", "editar");

  const carregar = useCallback(async () => {
    try {
      const lista = await listarPedidos();
      setPedidos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao carregar as encomendas", "error");
    } finally {
      setCarregando(false);
    }
  }, [addToast]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // Encomendas com valor: aprovadas, enviadas ou recebidas (não canceladas/rejeitadas).
  const encomendas = useMemo(
    () =>
      pedidos
        .filter((p) => !p.importacao && toNum(p.total) > 0 && ["aprovado", "enviado", "recebido"].includes(p.estado))
        .sort((a, b) => Number(a.pago) - Number(b.pago)),
    [pedidos]
  );

  const kpis = useMemo(() => {
    const porPagar = encomendas.filter((p) => !p.pago);
    const pagas = encomendas.filter((p) => p.pago);
    const totalPorPagar = porPagar.reduce((s, p) => s + toNum(p.saldo), 0);
    const totalPago = pagas.reduce((s, p) => s + toNum(p.valor_pago), 0);
    return { qtdPorPagar: porPagar.length, totalPorPagar, totalPago };
  }, [encomendas]);

  const termo = busca.trim().toLowerCase();
  const lista = useMemo(() => {
    let res = encomendas;
    if (filtro === "por_pagar") res = res.filter((p) => !p.pago);
    if (filtro === "pagas") res = res.filter((p) => p.pago);
    if (termo) {
      res = res.filter((p) => `${p.numero} ${p.fornecedor_nome || ""} ${p.solicitado_por || ""}`.toLowerCase().includes(termo));
    }
    return res;
  }, [encomendas, filtro, termo]);

  const confirmarPagamento = useCallback(
    async (dados) => {
      const pedido = pagar.pedido;
      if (!pedido) return false;
      try {
        const r = await pagarPedido(pedido.id, dados);
        await carregar();
        const banco = r?.conta?.banco_nome || r?.pedido?.conta_bancaria_nome || "";
        addToast(`Pagamento da encomenda ${pedido.numero} registado${banco ? ` · saída na conta ${banco}` : ""}`, "success");
        return true;
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao registar o pagamento", "error");
        return false;
      }
    },
    [pagar.pedido, carregar, addToast]
  );

  const confirmarEstorno = useCallback(async () => {
    if (!estornar.pedido) return;
    setEstornando(true);
    try {
      await estornarPagamento(estornar.pedido.id, { motivo: "Estorno do pagamento da encomenda" });
      await carregar();
      addToast(`Pagamento da encomenda ${estornar.pedido.numero} estornado — Tesouraria e saldo do banco revertidos`, "success");
      setEstornar({ open: false, pedido: null });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao estornar o pagamento", "error");
    } finally {
      setEstornando(false);
    }
  }, [estornar.pedido, carregar, addToast]);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Resumo de pagamentos a fornecedores">
        <div className="flex items-center gap-3.5 rounded-[14px] border border-warning/30 bg-warning/10 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-xl text-warning-ink">
            <Icon name="payments" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium leading-tight text-muted-foreground">Total por pagar</p>
            <p className="text-xl font-semibold leading-tight tabular-nums text-warning-ink">
              {kz(kpis.totalPorPagar)} <span className="text-xs font-medium">Kz</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-[14px] border border-border bg-card p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted/50 text-xl text-muted-foreground">
            <Icon name="receipt_long" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium leading-tight text-muted-foreground">Encomendas por pagar</p>
            <p className="text-xl font-semibold leading-tight tabular-nums text-foreground">{kpis.qtdPorPagar}</p>
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-[14px] border border-border bg-card p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-success/15 text-xl text-success-ink">
            <Icon name="check_circle" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium leading-tight text-muted-foreground">Total já pago</p>
            <p className="text-xl font-semibold leading-tight tabular-nums text-success-ink">
              {kz(kpis.totalPago)} <span className="text-xs font-medium">Kz</span>
            </p>
          </div>
        </div>
      </section>

      <div className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
        <div className="flex flex-col gap-3 px-4 py-3 border-b border-border/60 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Pagamentos a fornecedores</h2>
            <p className="text-xs text-muted-foreground">
              Encomendas de Compras. O pagamento dá saída na Tesouraria e liberta a entrada no Stock.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5" role="group" aria-label="Filtrar pagamentos">
              {FILTROS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltro(f.id)}
                  aria-pressed={filtro === f.id}
                  className={`h-7 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                    filtro === f.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className={`${inputCls} h-8 pl-8 text-sm`}
                placeholder="Pesquisar nº ou fornecedor..."
              />
              <Icon name="search" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-base pointer-events-none" />
            </div>
          </div>
        </div>

        {carregando ? (
          <div className="p-4"><CardSkeleton lines={6} /></div>
        ) : lista.length === 0 ? (
          <div className="px-4 py-10 text-center space-y-1">
            <Icon name="payments" className="text-3xl text-muted-foreground block mx-auto" />
            <p className="text-sm font-semibold text-foreground">
              {filtro === "por_pagar" ? "Não há encomendas por pagar" : "Nenhuma encomenda encontrada"}
            </p>
            <p className="text-xs text-muted-foreground">
              {termo ? "Ajuste a pesquisa." : "As encomendas aprovadas em Compras aparecem aqui para o Financeiro pagar."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">Encomenda</th>
                  <th className="px-3 py-2.5">Fornecedor</th>
                  <th className="px-3 py-2.5 text-right">Total (Kz)</th>
                  <th className="px-3 py-2.5 text-right">Em falta (Kz)</th>
                  <th className="px-3 py-2.5 text-center">Estado</th>
                  <th className="px-3 py-2.5">Banco</th>
                  <th className="px-4 py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((p) => {
                  const estado = p.pago ? "pago" : p.valor_pago > 0 ? "parcial" : "por_pagar";
                  return (
                    <tr key={p.id} className="border-b border-border/40 last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-bold text-foreground">{p.numero}</p>
                        <p className="text-[11px] text-muted-foreground">{dataStr(p.data_pedido)}{p.solicitado_por ? ` · ${p.solicitado_por}` : ""}</p>
                      </td>
                      <td className="px-3 py-3 max-w-48">
                        <span className="block truncate text-foreground">{p.fornecedor_nome || "—"}</span>
                        <span className="text-[11px] text-muted-foreground">
                          {p.estado === "recebido" ? "Recebida" : p.estado === "enviado" ? "Enviada ao fornecedor" : "Aprovada (OC)"}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{kz(p.total)}</td>
                      <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap font-semibold">
                        {p.pago ? <span className="text-success-ink">0</span> : <span className="text-warning-ink">{kz(p.saldo)}</span>}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <StatusBadge tom={estado === "pago" ? "success" : estado === "parcial" ? "info" : "warning"}>
                          {estado === "pago" ? "Pago" : estado === "parcial" ? "Parcial" : "Por pagar"}
                        </StatusBadge>
                        {p.data_pagamento && (
                          <p className="mt-0.5 text-[10px] text-muted-foreground">{dataStr(p.data_pagamento)}</p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {p.valor_pago > 0 ? (p.conta_bancaria_nome || "—") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          {!p.pago && podePagar && (
                            <button
                              type="button"
                              onClick={() => setPagar((s) => ({ open: true, pedido: p, sessao: s.sessao + 1 }))}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                            >
                              <Icon name="payments" className="text-base" /> Pagar
                            </button>
                          )}
                          {p.valor_pago > 0 && podePagar && (
                            <button
                              type="button"
                              onClick={() => setEstornar({ open: true, pedido: p })}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-error/30 bg-error/10 px-3 text-xs font-semibold text-error-ink transition-colors hover:bg-error hover:text-white"
                            >
                              <Icon name="replay" className="text-base" /> Estornar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {!podePagar && (
        <p className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          O seu perfil não tem permissão para registar ou estornar pagamentos (Tesouraria ou Financeiro).
        </p>
      )}

      <PedidoPagarModal
        key={`pagar-${pagar.sessao}`}
        open={pagar.open}
        pedido={pagar.pedido}
        onClose={() => setPagar((s) => ({ ...s, open: false }))}
        onConfirm={confirmarPagamento}
      />

      <ConfirmDialog
        open={estornar.open}
        onClose={() => setEstornar({ open: false, pedido: null })}
        onConfirm={confirmarEstorno}
        loading={estornando}
        title="Estornar pagamento"
        confirmLabel="Estornar"
        cancelLabel="Voltar"
        icon="replay"
        description={estornar.pedido ? `Tem a certeza que deseja estornar o pagamento de ${kz(estornar.pedido.valor_pago)} Kz da encomenda ${estornar.pedido.numero}? A saída na Tesouraria é anulada e o saldo do banco é reposto.` : ""}
      />
    </div>
  );
}
