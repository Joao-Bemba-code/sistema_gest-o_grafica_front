"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import DonutGauge from "@/components/ui/DonutGauge";
import { listar as listarFaturas } from "@/services/faturacao";
import { listarOrdens } from "@/services/producao";
import { listar as listarMateriais } from "@/services/materiais";
import { listar as listarPedidos } from "@/services/pedidos";
import { listar as listarMaquinas } from "@/services/maquinas";
import { listarMovimentos } from "@/services/tesouraria";
import { listar as listarPropostas } from "@/services/propostas";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { LuCalendar, LuChevronDown, LuCheck, LuArrowUpRight } from "react-icons/lu";

const DIA_MS = 86400000;

function formatNum(v) { return Number(v || 0).toLocaleString("pt-AO"); }
function compactKz(v) {
  const n = Number(v || 0);
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(".", ",")}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")}M`;
  if (n >= 1e3) return `${Math.round(n / 1e3)}k`;
  return formatNum(n);
}
function textoResumo(valor, fallback) {
  if (valor && typeof valor === "object") return String(valor.empresa || valor.nome || valor.razao_social || fallback);
  return valor === null || valor === undefined || valor === "" ? String(fallback) : String(valor);
}
function iniciais(nome) {
  const parts = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
function dataFatura(f) { const d = new Date(f.data_emissao || f.data || f.createdAt); return isNaN(d.getTime()) ? null : d; }
function dataOrdem(o) { const d = new Date(o.createdAt); return isNaN(d.getTime()) ? null : d; }
function dataPedido(p) { const d = p.data_pedido ? new Date(p.data_pedido) : p.createdAt ? new Date(p.createdAt) : null; return d && !isNaN(d.getTime()) ? d : null; }
function parseDataISO(s) { if (!s) return null; const [y, m, d] = String(s).split("-").map(Number); if (!y || !m) return null; return new Date(y, m - 1, d); }
function parseDataEntrega(o) { if (!o.data_entrega) return null; const [y, m, d] = String(o.data_entrega).split("-").map(Number); if (!y || !m) return null; return new Date(y, m - 1, d); }
function variacao(atual, anterior) { if (!anterior) return null; return Math.round(((atual - anterior) / anterior) * 100); }
function estaAtrasada(o, ref) { if (!o.data_entrega || o.estado === "finalizado" || o.estado === "entregue") return false; const d = parseDataEntrega(o); return d && d < ref; }

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  fontSize: 12,
  color: "var(--popover-foreground)",
  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
};

function CardShell({ title, subtitle, action, children, className, contentClassName }) {
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between space-y-0 gap-3 p-4 pb-0">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold leading-none tracking-tight text-foreground">{title}</h3>
          {subtitle && <p className="mt-1.5 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </CardHeader>
      <CardContent className={cn("pt-4", contentClassName)}>{children}</CardContent>
    </Card>
  );
}

function Delta({ value }) {
  if (value == null) return null;
  const up = value >= 0;
  return (
    <span className={cn("text-xs font-medium tabular-nums", up ? "text-success-ink" : "text-destructive")}>
      {up ? "+" : ""}{value}%
    </span>
  );
}

export default function DashboardPage() {
  const [carregando, setCarregando] = useState(true);
  const [faturas, setFaturas] = useState([]);
  const [ordens, setOrdens] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [movimentos, setMovimentos] = useState([]);
  const [propostas, setPropostas] = useState([]);
  const [periodo, setPeriodo] = useState("mes");
  const [mesRef, setMesRef] = useState(null);
  const [nMeses, setNMeses] = useState(12);
  const [menuMesAberto, setMenuMesAberto] = useState(false);
  const [menuGraficoAberto, setMenuGraficoAberto] = useState(false);
  const menuMesRef = useRef(null);
  const menuGraficoRef = useRef(null);

  const carregar = useCallback(async () => {
    try {
      const [f, o, m, p, ma, mv, pr] = await Promise.all([
        listarFaturas().catch(() => []),
        listarOrdens().catch(() => []),
        listarMateriais().catch(() => []),
        listarPedidos().catch(() => []),
        listarMaquinas().catch(() => []),
        listarMovimentos().catch(() => []),
        listarPropostas().catch(() => []),
      ]);
      setFaturas(Array.isArray(f) ? f : f?.data || []);
      setOrdens(Array.isArray(o) ? o : o?.data || []);
      setMateriais(Array.isArray(m) ? m : m?.data || []);
      setPedidos(Array.isArray(p) ? p : p?.data || []);
      setMaquinas(Array.isArray(ma) ? ma : ma?.data || []);
      setMovimentos(Array.isArray(mv) ? mv : mv?.data || []);
      setPropostas(Array.isArray(pr) ? pr : pr?.data || []);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  useEffect(() => {
    if (!menuMesAberto && !menuGraficoAberto) return undefined;
    const fecharFora = (e) => {
      if (menuMesAberto && menuMesRef.current && !menuMesRef.current.contains(e.target)) setMenuMesAberto(false);
      if (menuGraficoAberto && menuGraficoRef.current && !menuGraficoRef.current.contains(e.target)) setMenuGraficoAberto(false);
    };
    const fecharTecla = (e) => { if (e.key === "Escape") { setMenuMesAberto(false); setMenuGraficoAberto(false); } };
    document.addEventListener("mousedown", fecharFora);
    document.addEventListener("keydown", fecharTecla);
    return () => { document.removeEventListener("mousedown", fecharFora); document.removeEventListener("keydown", fecharTecla); };
  }, [menuMesAberto, menuGraficoAberto]);

  const trocarPeriodo = (v) => { setPeriodo(v); if (v !== "mes") setMesRef(null); };
  const escolherMes = (d) => { setMesRef(d); setPeriodo("mes"); setMenuMesAberto(false); };

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const intervalo = (() => {
    const y = hoje.getFullYear(); const m = hoje.getMonth(); const d = hoje.getDate();
    if (periodo === "dia") { const ini = new Date(y, m, d); return { ini, fim: new Date(y, m, d + 1), iniAnt: new Date(y, m, d - 1), fimAnt: ini }; }
    if (periodo === "semana") { const ini = new Date(hoje.getTime() - 6 * DIA_MS); const iniAnt = new Date(ini.getTime() - 7 * DIA_MS); return { ini, fim: new Date(hoje.getTime() + DIA_MS), iniAnt, fimAnt: ini }; }
    if (periodo === "ano") { const ini = new Date(y, 0, 1); return { ini, fim: new Date(y + 1, 0, 1), iniAnt: new Date(y - 1, 0, 1), fimAnt: ini }; }
    if (mesRef) { const ry = mesRef.getFullYear(); const rm = mesRef.getMonth(); return { ini: new Date(ry, rm, 1), fim: new Date(ry, rm + 1, 1), iniAnt: new Date(ry, rm - 1, 1), fimAnt: new Date(ry, rm, 1) }; }
    const ini = new Date(y, m, 1); return { ini, fim: new Date(y, m + 1, 1), iniAnt: new Date(y, m - 1, 1), fimAnt: ini };
  })();

  const somarFaturas = (ini, fim) => faturas.reduce((s, f) => { const dd = dataFatura(f); return dd && dd >= ini && dd < fim ? s + parseFloat(f.total || f.valor || 0) : s; }, 0);
  const contarOrdens = (ini, fim) => ordens.filter((o) => { const dd = dataOrdem(o); return dd && dd >= ini && dd < fim; }).length;
  const somarPedidos = (ini, fim) => pedidos.reduce((s, p) => { const dd = dataPedido(p); return dd && dd >= ini && dd < fim ? s + Number(p.total || 0) : s; }, 0);
  const somarSaidas = (ini, fim) => movimentos.reduce((s, mv) => { if (mv.tipo !== "saida" || ["anulado", "cancelado"].includes(mv.estado)) return s; const dd = parseDataISO(mv.data_movimento); return dd && dd >= ini && dd < fim ? s + Number(mv.valor || 0) : s; }, 0);
  const somarEntradas = (ini, fim) => movimentos.reduce((s, mv) => { if (mv.tipo !== "entrada" || ["anulado", "cancelado"].includes(mv.estado)) return s; const dd = parseDataISO(mv.data_movimento); return dd && dd >= ini && dd < fim ? s + Number(mv.valor || 0) : s; }, 0);

  const vendasAtual = somarFaturas(intervalo.ini, intervalo.fim);
  const vendasAnt = somarFaturas(intervalo.iniAnt, intervalo.fimAnt);
  const opsAtual = contarOrdens(intervalo.ini, intervalo.fim);
  const opsAnt = contarOrdens(intervalo.iniAnt, intervalo.fimAnt);
  const comprasAtual = somarPedidos(intervalo.ini, intervalo.fim);
  const despesasAtual = somarSaidas(intervalo.ini, intervalo.fim) + comprasAtual;
  const receitasAtual = somarEntradas(intervalo.ini, intervalo.fim);
  const resultadoAtual = receitasAtual - despesasAtual;
  const deltaVendas = variacao(vendasAtual, vendasAnt);
  const deltaOps = variacao(opsAtual, opsAnt);

  const atrasadas = ordens.filter((o) => estaAtrasada(o, hoje));
  const emProducao = ordens.filter((o) => o.estado === "em_producao").length;
  const concluidas = ordens.filter((o) => o.estado === "finalizado" || o.estado === "entregue").length;
  const preparacao = ordens.filter((o) => o.estado === "pendente" || o.estado === "aprovado").length;
  const materiaisAlerta = materiais.filter((m) => m.status === "repor" || m.status === "esgotado" || m.status === "critico");
  const faturasPorPagar = faturas.filter((f) => { const total = Number(f.total || 0); const pago = Number(f.valor_pago || 0); return total > 0 && pago < total && f.estado !== "paga"; });
  const saldoPorPagar = faturasPorPagar.reduce((s, f) => s + (Number(f.total || 0) - Number(f.valor_pago || 0)), 0);
  const faturasVencidas = faturasPorPagar.filter((f) => { const v = parseDataISO(f.data_vencimento); return v && v < hoje; }).length;
  const maquinasManutencao = maquinas.filter((m) => m.estado === "manutencao" || m.estado === "avariada");

  const totalOps = Math.max(1, ordens.length);
  const taxaConclusao = Math.round((concluidas / totalOps) * 100);

  const dadosMeses = (() => {
    const ref = mesRef || hoje;
    const arr = [];
    for (let i = nMeses - 1; i >= 0; i--) {
      const ini = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
      const fim = new Date(ref.getFullYear(), ref.getMonth() - i + 1, 1);
      const vendas = faturas.reduce((s, f) => { const dd = dataFatura(f); return dd && dd >= ini && dd < fim ? s + parseFloat(f.total || f.valor || 0) : s; }, 0);
      arr.push({ label: ini.toLocaleDateString("pt-PT", { month: "short" }).replace(".", ""), vendas });
    }
    return arr;
  })();

  const mixFinanceiro = [
    { label: "Receitas", value: receitasAtual, color: "var(--chart-2)" },
    { label: "Despesas", value: despesasAtual, color: "var(--chart-1)" },
    { label: "Compras", value: comprasAtual, color: "var(--muted-foreground)" },
  ];
  const mixTotal = Math.max(1, mixFinanceiro.reduce((s, x) => s + x.value, 0));

  const filasProducao = [
    { label: "Concluídas", sub: "Ordens finalizadas", value: concluidas, color: "bg-chart-2" },
    { label: "Em produção", sub: "Em execução", value: emProducao, color: "bg-foreground/75" },
    { label: "Em preparação", sub: "Pendentes/aprovadas", value: preparacao, color: "bg-muted-foreground/45" },
    { label: "Atrasadas", sub: "Fora do prazo", value: atrasadas.length, color: "bg-destructive/70" },
  ];
  const maxFila = Math.max(1, ...filasProducao.map((f) => f.value));

  const aprovacoesPendentes = [
    ...propostas.filter((p) => ["enviada", "recebida", "avaliada"].includes(p.estado)).map((p) => ({ tipo: "Proposta", ref: p.numero || p.id || "—", detalhe: textoResumo(p.cliente || p.cliente_nome, "Cliente"), href: "/vendas" })),
    ...ordens.filter((o) => o.estado === "pendente").map((o) => ({ tipo: "Ordem de produção", ref: o.numero || o.id || "—", detalhe: textoResumo(o.cliente || o.descricao, "OP"), href: "/producao" })),
  ].slice(0, 5);

  const alertas = [
    faturasVencidas > 0 && { titulo: "Faturas vencidas", desc: `${faturasVencidas} fatura(s) vencida(s)`, valor: `${compactKz(saldoPorPagar)} Kz`, href: "/faturacao" },
    atrasadas.length > 0 && { titulo: "Ordens atrasadas", desc: "Rever planeamento de produção", valor: `${atrasadas.length}`, href: "/producao" },
    materiaisAlerta.length > 0 && { titulo: "Stock crítico", desc: "Artigos com reposição necessária", valor: `${materiaisAlerta.length}`, href: "/estoque" },
    maquinasManutencao.length > 0 && { titulo: "Equipamentos em manutenção", desc: maquinasManutencao[0]?.nome_comum || maquinasManutencao[0]?.nome || "Verificar estado", valor: `${maquinasManutencao.length}`, href: "/maquinas" },
  ].filter(Boolean);

  const mesLabel = hoje.toLocaleDateString("pt-PT", { month: "long", year: "numeric" });
  const mesAtual = mesLabel.charAt(0).toUpperCase() + mesLabel.slice(1);
  const capitalizar = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const opcoesMes = [{ rotulo: "Mês atual", valor: null }, ...Array.from({ length: 11 }, (_, i) => { const d = new Date(hoje.getFullYear(), hoje.getMonth() - (11 - i), 1); return { rotulo: capitalizar(d.toLocaleDateString("pt-PT", { month: "long", year: "numeric" })), valor: d }; })];
  const rotuloMes = mesRef ? capitalizar(mesRef.toLocaleDateString("pt-PT", { month: "long", year: "numeric" })) : mesAtual;
  const opcoesGrafico = [6, 12].map((n) => ({ rotulo: `${n} meses`, valor: n }));
  const totalFaturacao = dadosMeses.reduce((s, d) => s + d.vendas, 0);

  if (carregando) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 rounded-lg bg-muted" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Card key={i} className="h-40" />)}
        </div>
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="h-80 xl:col-span-2" />
          <Card className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Visão geral</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative" ref={menuMesRef}>
            <button type="button" onClick={() => setMenuMesAberto((v) => !v)} className="inline-flex h-8 items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs hover:bg-accent">
              <LuCalendar className="h-4 w-4 text-muted-foreground" />
              <span>{rotuloMes}</span>
              <LuChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
            {menuMesAberto && (
              <div className="absolute right-0 top-full z-50 mt-1.5 w-56 rounded-[14px] border border-border bg-popover p-1 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
                {opcoesMes.map((o) => {
                  const ativo = o.valor ? mesRef && mesRef.getFullYear() === o.valor.getFullYear() && mesRef.getMonth() === o.valor.getMonth() : !mesRef;
                  return (
                    <button key={o.rotulo} type="button" onClick={() => escolherMes(o.valor)} className={cn("flex w-full items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-accent", ativo ? "bg-accent font-medium" : "text-popover-foreground")}>
                      <span>{o.rotulo}</span>{ativo && <LuCheck className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="inline-flex rounded-lg border border-input bg-background p-1 shadow-xs">
            {[{ value: "dia", label: "Dia" }, { value: "semana", label: "Semana" }, { value: "mes", label: "Mês" }, { value: "ano", label: "Ano" }].map((o) => (
              <button key={o.value} type="button" onClick={() => trocarPeriodo(o.value)} className={cn("inline-flex h-8 items-center rounded-md px-3 text-sm transition-colors", periodo === o.value ? "bg-accent text-foreground font-medium shadow-xs" : "text-muted-foreground hover:text-foreground hover:bg-muted/30")}>{o.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <CardShell title="Taxa de conclusão" subtitle="Ordens finalizadas">
          <div className="flex items-center gap-5">
            <DonutGauge value={taxaConclusao} size={116} stroke={12} color="var(--chart-2)" track="var(--muted)">
              <span className="text-[28px] font-semibold tracking-tight text-foreground">{taxaConclusao}%</span>
            </DonutGauge>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground tabular-nums">{formatNum(concluidas)}</span>
                <Delta value={deltaOps} />
              </div>
              <p className="text-xs text-muted-foreground">ordens concluídas no total</p>
              <p className="pt-1 text-xs text-muted-foreground">Ordens em escopo: <span className="font-medium text-foreground tabular-nums">{formatNum(ordens.length)}</span></p>
            </div>
          </div>
        </CardShell>

        <CardShell title="Mix financeiro" subtitle="Período selecionado">
          <div className="space-y-4">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
              {mixFinanceiro.map((item) => (
                <div key={item.label} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${(item.value / mixTotal) * 100}%`, background: item.color }} title={`${item.label}: ${Math.round((item.value / mixTotal) * 100)}%`} />
              ))}
            </div>
            <div className="space-y-2.5">
              {mixFinanceiro.map((item) => {
                const pct = Math.round((item.value / mixTotal) * 100);
                return (
                  <div key={item.label} className="flex items-center gap-3 text-sm">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.color }} />
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{item.label}</span>
                    <span className="shrink-0 font-medium tabular-nums text-foreground">{compactKz(item.value)}</span>
                    <span className="w-10 shrink-0 text-right tabular-nums text-muted-foreground">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </CardShell>

        <CardShell title="Fila operacional" subtitle="Estado atual">
          <div className="flex h-full flex-col justify-between gap-4">
            <div>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">{formatNum(emProducao + preparacao)}</p>
                <span className="text-sm text-muted-foreground">na fila</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">ordens em produção ou preparação</p>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Em produção</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">{formatNum(emProducao)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pendentes</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">{formatNum(preparacao)}</p>
              </div>
            </div>
          </div>
        </CardShell>

        <CardShell title="Resumo rápido" subtitle="Indicadores do período">
          <div className="space-y-3">
            {[
              { label: "Vendas", value: `Kz ${compactKz(vendasAtual)}`, delta: deltaVendas },
              { label: "Ordens", value: formatNum(opsAtual), delta: deltaOps },
              { label: "Stock alerta", value: formatNum(materiaisAlerta.length), delta: null, tone: materiaisAlerta.length ? "text-warning-ink" : undefined },
              { label: "Por cobrar", value: `Kz ${compactKz(saldoPorPagar)}`, delta: null, tone: faturasVencidas ? "text-destructive" : undefined },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{r.label}</span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className={cn("font-medium", r.tone || "text-foreground")}>{r.value}</span>
                  <Delta value={r.delta} />
                </div>
              </div>
            ))}
          </div>
        </CardShell>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <CardShell
          title="Faturação mensal"
          subtitle={`${nMeses} meses`}
          className="xl:col-span-2"
          action={
            <div className="relative" ref={menuGraficoRef}>
              <button type="button" onClick={() => setMenuGraficoAberto((v) => !v)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground shadow-xs hover:bg-accent">
                <span>{nMeses} meses</span><LuChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              {menuGraficoAberto && (
                <div className="absolute right-0 top-full z-50 mt-1 w-36 rounded-[14px] border border-border bg-popover p-1 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
                  {opcoesGrafico.map((o) => (
                    <button key={o.valor} type="button" onClick={() => { setNMeses(o.valor); setMenuGraficoAberto(false); }} className={cn("flex w-full items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-accent", nMeses === o.valor ? "bg-accent font-medium" : "text-popover-foreground")}>
                      <span>{o.rotulo}</span>{nMeses === o.valor && <LuCheck className="h-4 w-4" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          }
        >
          <div className="mb-4 flex items-end gap-3">
            <p className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">{compactKz(totalFaturacao)}</p>
            <p className="pb-1 text-sm text-muted-foreground">Kz no período</p>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dadosMeses} margin={{ top: 8, right: 0, left: -12, bottom: 0 }} barCategoryGap="18%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} dy={8} />
                <YAxis tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} width={52} tickFormatter={(v) => (v >= 1e6 ? `${v / 1e6}M` : v >= 1e3 ? `${Math.round(v / 1e3)}k` : v)} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "var(--muted)", opacity: 0.45 }}
                  formatter={(v) => [`Kz ${formatNum(v)}`, "Faturação"]}
                  labelStyle={{ color: "var(--muted-foreground)", marginBottom: 4 }}
                />
                <Bar dataKey="vendas" fill="var(--foreground)" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardShell>

        <CardShell title="Estado da produção" subtitle="Ordens por estado">
          <div className="space-y-5">
            {filasProducao.map((f) => {
              const pct = Math.round((f.value / maxFila) * 100);
              return (
                <div key={f.label}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-muted-foreground">{f.label}</p>
                      <p className="text-xs text-muted-foreground">{f.sub}</p>
                    </div>
                    <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">{formatNum(f.value)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div className={cn("h-2 rounded-full transition-all", f.color)} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </CardShell>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <CardShell
          title="Aprovações pendentes"
          subtitle={`${aprovacoesPendentes.length} item(ns)`}
          action={<Link href="/vendas" className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1">Ver tudo <LuArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          <div className="space-y-1">
            {aprovacoesPendentes.length === 0 ? (
              <p className="py-8 text-sm text-muted-foreground text-center">Sem itens pendentes.</p>
            ) : aprovacoesPendentes.map((a, i) => (
              <div key={`${a.tipo}-${a.ref}-${i}`} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/30">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                  {iniciais(a.detalhe)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-muted-foreground">{a.detalhe}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.tipo} · #{String(a.ref).slice(0, 8)}</p>
                </div>
                <Link href={a.href} className="shrink-0 rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium text-foreground shadow-xs hover:bg-accent">
                  Rever
                </Link>
              </div>
            ))}
          </div>
        </CardShell>

        <CardShell
          title="Alertas operacionais"
          subtitle="Itens que precisam de atenção"
          action={<Link href="/relatorios" className="text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1">Ver tudo <LuArrowUpRight className="h-3.5 w-3.5" /></Link>}
        >
          <div className="space-y-1">
            {alertas.length === 0 ? (
              <p className="py-8 text-sm text-muted-foreground text-center">Sem alertas de momento.</p>
            ) : alertas.map((a) => (
              <div key={a.titulo} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/30">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-muted-foreground">{a.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">{a.desc}</p>
                </div>
                <span className="shrink-0 text-sm font-medium tabular-nums text-foreground">{a.valor}</span>
              </div>
            ))}
          </div>
        </CardShell>

        <CardShell title="Indicadores financeiros" subtitle="Período selecionado">
          <div className="space-y-1">
            {[
              { label: "Receitas", value: `Kz ${formatNum(receitasAtual)}` },
              { label: "Despesas", value: `Kz ${formatNum(despesasAtual)}` },
              { label: "Resultado", value: `Kz ${formatNum(resultadoAtual)}`, tone: resultadoAtual < 0 ? "text-destructive" : "text-foreground" },
              { label: "Faturas por pagar", value: formatNum(faturasPorPagar.length) },
            ].map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/30">
                <span className="text-sm text-muted-foreground">{r.label}</span>
                <span className={cn("text-sm font-medium tabular-nums", r.tone || "text-foreground")}>{r.value}</span>
              </div>
            ))}
          </div>
        </CardShell>
      </div>
    </div>
  );
}
