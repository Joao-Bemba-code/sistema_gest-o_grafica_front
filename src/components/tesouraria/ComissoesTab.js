"use client";

import { useEffect, useMemo, useState } from "react";
import { listarFaturas } from "@/services/faturacao";
import { listarMovimentos } from "@/services/tesouraria";
import KpiCard from "@/components/ui/KpiCard";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import NumeroInput from "@/components/ui/NumeroInput";
import { StatusBadge } from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";
import { inputCls } from "@/lib/formClasses";
import { ListSkeleton } from "@/components/Skeleton";

const formatKz = (v) =>
  `Kz ${Number(v || 0).toLocaleString("pt-AO", { maximumFractionDigits: 2 })}`;

const formatPct = (v) =>
  `${Number(v || 0).toLocaleString("pt-AO", { maximumFractionDigits: 1 })}%`;

// Regras base da COM-POL-02/2026. Cada empresa pode mudar limites, taxas e tranches.
const REGRAS_BASE = {
  limites: { e2: "80", e3: "100", e4: "120" },
  taxas: { e1: "0", e2: "3", e3: "4", e4: "5" },
  t1: "30",
  t2: "70",
};

const ESCALOES = [
  {
    id: "e1",
    condicao: "Aplica-se só o pacote salarial fixo (salário base + subsídios).",
  },
  {
    id: "e2",
    condicao: "Incide sobre o valor líquido das vendas faturadas e validadas no mês.",
  },
  {
    id: "e3",
    condicao: "Incide sobre a totalidade das vendas líquidas validadas no mês.",
  },
  {
    id: "e4",
    condicao: "Escalão máximo de desempenho (requer margem preservada).",
  },
];

function faixaDe(id, limites) {
  const e2 = num(limites.e2);
  const e3 = num(limites.e3);
  const e4 = num(limites.e4);
  if (id === "e1") return `Abaixo de ${e2}% da meta`;
  if (id === "e2") return `De ${e2}% a ${e3}% da meta`;
  if (id === "e3") return `De ${e3}% a ${e4}% da meta`;
  return `Igual ou superior a ${e4}%`;
}

// Empresa sem comissão: a taxa fica a zero e não há tranches.
function escalaoDe(atingimento, taxas, limites) {
  const e2 = num(limites.e2);
  const e3 = num(limites.e3);
  const e4 = num(limites.e4);
  const id =
    atingimento >= e4 ? "e4" : atingimento >= e3 ? "e3" : atingimento >= e2 ? "e2" : "e1";
  return { id, taxa: num(taxas[id]), faixa: faixaDe(id, limites) };
}

function num(v) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

// Só contam faturas já validadas na Tesouraria (não "em_analise") e não anuladas.
const ESTADOS_APURAVEIS = ["emitida", "paga", "parcial", "vencida"];
// Documentos de venda. Recibos e proformas não entram na base de cálculo.
const TIPOS_APURAVEIS = ["fatura", "factura_recibo", "nota_credito"];

const mesDe = (data) => (data ? String(data).slice(0, 7) : "");
const mesLabel = (m) => (m ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : "—");

function hojeMes() {
  const d = new Date();
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

// "12/2026" -> "2026-12" (vazio quando o texto não é um mês válido).
function paraAnoMes(texto) {
  const m = /^\s*(\d{1,2})\s*\/\s*(\d{4})\s*$/.exec(String(texto || ""));
  if (!m) return "";
  const mes = Number(m[1]);
  if (mes < 1 || mes > 12) return "";
  return `${m[2]}-${String(mes).padStart(2, "0")}`;
}

function liquidoDe(f) {
  const subtotal = num(f.subtotal);
  if (subtotal > 0) return subtotal;
  return Math.max(0, num(f.total) - num(f.valor_iva));
}

export default function ComissoesTab() {
  const { addToast } = useToast();
  const [faturas, setFaturas] = useState([]);
  const [movimentos, setMovimentos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mesTexto, setMesTexto] = useState(hojeMes);
  const [meta, setMeta] = useState("");
  // null = seguir o valor do sistema; texto = valor escrito à mão.
  const [faturadoManual, setFaturadoManual] = useState(null);
  const [recebidoManual, setRecebidoManual] = useState(null);
  const [guiaAssinada, setGuiaAssinada] = useState(false);
  const [processoSuspenso, setProcessoSuspenso] = useState(false);
  // Regras da empresa deste fecho (não vão para a base de dados).
  const [empresa, setEmpresa] = useState("");
  const [semComissao, setSemComissao] = useState(false);
  const [limites, setLimites] = useState({ ...REGRAS_BASE.limites });
  const [taxas, setTaxas] = useState({ ...REGRAS_BASE.taxas });
  const [t1Pct, setT1Pct] = useState(REGRAS_BASE.t1);
  const [t2Pct, setT2Pct] = useState(REGRAS_BASE.t2);

  useEffect(() => {
    let ativo = true;
    // Faturas: dão a base faturada. Movimentos: dão o dinheiro que já entrou.
    Promise.all([
      listarFaturas().then((lista) => (Array.isArray(lista) ? lista : [])),
      listarMovimentos({ tipo: "entrada" })
        .then((lista) => (Array.isArray(lista) ? lista : []))
        .catch(() => []),
    ])
      .then(([listaFaturas, listaMovimentos]) => {
        if (!ativo) return;
        setFaturas(listaFaturas);
        setMovimentos(listaMovimentos);
        setErro("");
      })
      .catch((e) => {
        if (!ativo) return;
        setErro(e?.response?.data?.erro || "Não foi possível ler as faturas do sistema");
        setFaturas([]);
        setMovimentos([]);
      })
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const mesAno = paraAnoMes(mesTexto);

  // Meses que têm documentos no sistema, para escolher depressa.
  const meses = useMemo(() => {
    const set = new Set();
    for (const f of faturas) {
      if (!ESTADOS_APURAVEIS.includes(f.estado)) continue;
      if (!TIPOS_APURAVEIS.includes(f.tipo)) continue;
      const m = mesDe(f.data_emissao);
      if (m) set.add(m);
    }
    return [...set].sort().reverse();
  }, [faturas]);

  // Valores puxados do sistema.
  // Faturado: líquido das faturas do mês, sem IVA.
  // Recebido: entradas da Tesouraria ligadas a essas faturas — o mesmo dinheiro
  // que conta em "Faturas a Receber". Só usa o valor pago da fatura quando
  // ainda não existe movimento de entrada.
  const automatico = useMemo(() => {
    if (!mesAno) return { faturado: 0, recebido: 0, qtd: 0, entradas: 0, origem: "fatura" };
    let faturado = 0;
    let pagoNasFaturas = 0;
    let qtd = 0;
    const ids = new Set();
    for (const f of faturas) {
      if (!ESTADOS_APURAVEIS.includes(f.estado)) continue;
      if (!TIPOS_APURAVEIS.includes(f.tipo)) continue;
      if (mesDe(f.data_emissao) !== mesAno) continue;
      const sinal = f.tipo === "nota_credito" ? -1 : 1;
      faturado += sinal * liquidoDe(f);
      pagoNasFaturas += sinal * num(f.valor_pago);
      ids.add(Number(f.id));
      qtd += 1;
    }
    let valorEntradas = 0;
    let entradas = 0;
    for (const m of movimentos) {
      if (m.tipo !== "entrada") continue;
      if (["cancelado", "anulado"].includes(m.estado)) continue;
      if (!m.fatura_id || !ids.has(Number(m.fatura_id))) continue;
      valorEntradas += num(m.valor);
      entradas += 1;
    }
    const recebido = entradas > 0 ? valorEntradas : pagoNasFaturas;
    return {
      faturado: Math.max(0, faturado),
      recebido: Math.max(0, recebido),
      qtd,
      entradas,
      origem: entradas > 0 ? "tesouraria" : "fatura",
    };
  }, [faturas, movimentos, mesAno]);

  const calculo = useMemo(() => {
    const metaMensal = num(meta);
    const valorFaturado =
      faturadoManual === null ? automatico.faturado : num(faturadoManual);
    const valorRecebido =
      recebidoManual === null ? automatico.recebido : num(recebidoManual);
    const atingimento = metaMensal > 0 ? (valorFaturado / metaMensal) * 100 : 0;
    const escalao = escalaoDe(atingimento, taxas, limites);
    const comissaoApurada = semComissao ? 0 : (valorFaturado * escalao.taxa) / 100;

    // T1 só é processada com a Guia de Remessa assinada e carimbada.
    const t1 = processoSuspenso || !guiaAssinada ? 0 : (comissaoApurada * num(t1Pct)) / 100;
    // T2 só é liquidada com a entrada do pagamento na conta bancária.
    const pagamentoIntegral = valorFaturado > 0 && valorRecebido >= valorFaturado;
    const t2 = processoSuspenso ? 0 : (comissaoApurada * num(t2Pct)) / 100;
    const t2Liberada = pagamentoIntegral ? t2 : 0;
    const t2Retida = t2 - t2Liberada;

    return {
      metaMensal,
      valorFaturado,
      valorRecebido,
      atingimento,
      escalao,
      comissaoApurada,
      t1,
      t2,
      t2Liberada,
      t2Retida,
      totalPagar: t1 + t2Liberada,
      pagamentoIntegral,
    };
  }, [
    meta,
    faturadoManual,
    recebidoManual,
    automatico,
    guiaAssinada,
    processoSuspenso,
    semComissao,
    taxas,
    limites,
    t1Pct,
    t2Pct,
  ]);

  const {
    metaMensal,
    valorFaturado,
    valorRecebido,
    atingimento,
    escalao,
    comissaoApurada,
    t1,
    t2Liberada,
    t2Retida,
    totalPagar,
    pagamentoIntegral,
  } = calculo;

  // Mudar de mês volta a puxar os valores do sistema.
  const mudarMes = (texto) => {
    setMesTexto(texto);
    setFaturadoManual(null);
    setRecebidoManual(null);
  };
  const reporSistema = () => {
    setFaturadoManual(null);
    setRecebidoManual(null);
  };
  const reporRegras = () => {
    setLimites({ ...REGRAS_BASE.limites });
    setTaxas({ ...REGRAS_BASE.taxas });
    setT1Pct(REGRAS_BASE.t1);
    setT2Pct(REGRAS_BASE.t2);
    setSemComissao(false);
  };
  const tranchesForaDe100 = num(t1Pct) + num(t2Pct) !== 100;
  const comValoresAMao = faturadoManual !== null || recebidoManual !== null;

  const textoNumero = (v) =>
    Number(v || 0) === 0 ? "" : String(Number(v)).replace(".", ",");

  const homologar = () => {
    if (metaMensal <= 0) {
      addToast?.("Indique a meta mensal para apurar a comissão", "warning");
      return;
    }
    addToast?.(`Comissão homologada: ${formatKz(totalPagar)}`, "success");
  };
  const cancelar = () => addToast?.("Operação cancelada", "info");

  if (carregando) return <ListSkeleton count={4} />;

  const mesesComDados = meses.map(mesLabel).join(" · ");

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Tesouraria · Comissões
          </p>
          <h2 className="text-lg font-semibold leading-tight text-foreground">
            Fecho mensal de comissões
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            COM-POL-02/2026 · T1 {num(t1Pct)}% / T2 {num(t2Pct)}%
            {empresa ? ` · ${empresa}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={mesAno}
            onChange={(e) => {
              const v = e.target.value;
              mudarMes(v ? mesLabel(v) : "");
            }}
            className={inputCls + " h-9 w-auto"}
            aria-label="Meses com dados no sistema"
          >
            <option value="">Escolher mês com dados</option>
            {meses.map((m) => (
              <option key={m} value={m}>
                {mesLabel(m)}
              </option>
            ))}
          </select>
          <span className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-foreground">
            COM-FECHO-{mesAno ? `${mesAno.slice(5, 7)}/${mesAno.slice(2, 4)}` : "—"}
          </span>
        </div>
      </div>

      {erro && (
        <p className="text-xs text-destructive">
          {erro}. Os valores abaixo ficam a zero até a leitura funcionar.
        </p>
      )}
      {!mesAno && (
        <p className="text-xs text-warning-ink">
          Mês inválido. Escreva no formato MM/AAAA, por exemplo {hojeMes()}.
        </p>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          icon="trending_up"
          label="Atingimento"
          value={formatPct(atingimento)}
          badge="Meta mensal"
          barPct={atingimento}
        />
        <KpiCard icon="percent" label="Escalão" value={formatPct(escalao.taxa)} badge="Taxa aplicada" />
        <KpiCard
          icon="payments"
          label="Comissão apurada"
          value={formatKz(comissaoApurada)}
          badge={semComissao ? "Empresa sem comissão" : escalao.faixa}
        />
        <KpiCard
          icon="lock"
          label="Retido em T2"
          value={formatKz(t2Retida)}
          badge={pagamentoIntegral ? "Caixa confirmado" : "À espera de caixa"}
          tone={t2Retida > 0 ? "alert" : undefined}
        />
      </div>

      {/* Dados do apuramento */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1 border-b border-border pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Dados do apuramento
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Fecho de {mesLabel(mesAno)} · {automatico.qtd} documento(s) · {automatico.entradas} entrada(s)
              {mesesComDados ? ` · Com dados: ${mesesComDados}` : ""}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="Meta mensal (Kz)" obrigatorio>
              <NumeroInput
                value={meta}
                onChange={(e) => setMeta(e.target.value)}
                className={inputCls}
                placeholder="0,00"
              />
            </FormField>
            <FormField label="Valor líquido faturado e validado (Kz)">
              <NumeroInput
                value={faturadoManual === null ? textoNumero(automatico.faturado) : faturadoManual}
                onChange={(e) => setFaturadoManual(e.target.value)}
                className={inputCls}
                placeholder="0,00"
              />
              <p className="text-[11px] text-muted-foreground">
                {faturadoManual === null
                  ? `Automático do sistema (${automatico.qtd} documento(s) de ${mesLabel(mesAno)}, sem IVA)`
                  : `Escrito à mão. Sistema: ${formatKz(automatico.faturado)}`}
              </p>
            </FormField>
            <FormField label="Valor recebido em conta (Kz)">
              <NumeroInput
                value={recebidoManual === null ? textoNumero(automatico.recebido) : recebidoManual}
                onChange={(e) => setRecebidoManual(e.target.value)}
                className={inputCls}
                placeholder="0,00"
              />
              <p className="text-[11px] text-muted-foreground">
                {recebidoManual !== null
                  ? `Escrito à mão. Sistema: ${formatKz(automatico.recebido)}`
                  : automatico.origem === "tesouraria"
                    ? `Do sistema: ${automatico.entradas} entrada(s) na Tesouraria, ligada(s) a faturas de ${mesLabel(mesAno)}`
                    : "Do sistema: valor pago gravado nas faturas (ainda sem movimento de entrada)"}
              </p>
            </FormField>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-1 border-b border-border pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Regras da empresa
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Limites, taxas e tranches próprios deste fecho
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="Empresa / equipa deste fecho">
              <input
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                className={inputCls}
                placeholder="Ex.: nome da empresa"
              />
            </FormField>
            <FormField label="T1 — 1.ª tranche (%)">
              <NumeroInput
                value={t1Pct}
                onChange={(e) => setT1Pct(e.target.value)}
                className={inputCls}
                placeholder="30"
              />
            </FormField>
            <FormField label="T2 — 2.ª tranche (%)">
              <NumeroInput
                value={t2Pct}
                onChange={(e) => setT2Pct(e.target.value)}
                className={inputCls}
                placeholder="70"
              />
            </FormField>
          </div>

          {tranchesForaDe100 && (
            <p className="text-[11px] text-warning-ink">
              T1 + T2 dá {num(t1Pct) + num(t2Pct)}%. O normal é 100% (30% + 70%).
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              Pode corrigir os valores à mão neste quadro. O que escrever vale para este fecho.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {comValoresAMao && (
                <Button variant="outline" size="sm" onClick={reporSistema}>
                  Repor valores do sistema
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={reporRegras}>
                Repor regras da política
              </Button>
            </div>
          </div>

          <label className="flex items-start gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={semComissao}
              onChange={(e) => setSemComissao(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span>
              Empresa sem comissão nesta política (o comercial não aplica escalões)
            </span>
          </label>
          {semComissao && (
            <p className="text-xs text-warning-ink">
              Comissão a zero. As faturas continuam a contar no apuramento, mas não geram valor a pagar.
            </p>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-1 border-b border-border pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Validação do processo
            </h3>
            <span className="text-[11px] text-muted-foreground">
              Condições para libertar as tranches
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <label className="flex items-start gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={guiaAssinada}
                onChange={(e) => setGuiaAssinada(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>Guia de Remessa assinada e carimbada pela instituição</span>
            </label>
            <label className="flex items-start gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={processoSuspenso}
                onChange={(e) => setProcessoSuspenso(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary"
              />
              <span>Fatura devolvida ou bloqueada por falha documental</span>
            </label>
          </div>

          {processoSuspenso && (
            <p className="text-xs text-warning-ink">
              Comissão suspensa até à regularização integral do processo (ponto 3.2).
            </p>
          )}
        </CardContent>
      </Card>

      {/* Apuramento */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Apuramento — T1 {num(t1Pct)}% / T2 {num(t2Pct)}%
            </h3>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground">Fecho {mesLabel(mesAno)}</span>
              <StatusBadge tom={totalPagar > 0 ? "success" : "neutral"}>
                {totalPagar > 0 ? "Liberado" : "Sem liberação"}
              </StatusBadge>
            </div>
          </div>
          <div className="divide-y divide-border/60">
            <Linha rotulo="Base de cálculo (líquido faturado)" valor={formatKz(valorFaturado)} />
            <Linha
              rotulo="Já recebido em conta"
              valor={formatKz(valorRecebido)}
              nota={
                pagamentoIntegral
                  ? "Pagamento integral"
                  : `Falta receber ${formatKz(Math.max(0, valorFaturado - valorRecebido))} para libertar a T2`
              }
            />
            <Linha rotulo={`Taxa do escalão (${escalao.faixa})`} valor={formatPct(escalao.taxa)} />
            <Linha rotulo="Comissão apurada" valor={formatKz(comissaoApurada)} />
            <Linha
              rotulo={`T1 — ${num(t1Pct)}% (marco administrativo)`}
              valor={formatKz(t1)}
              nota={guiaAssinada ? "Guia de Remessa confirmada" : "Retida: falta guia assinada"}
            />
            <Linha
              rotulo={`T2 — ${num(t2Pct)}% (marco financeiro)`}
              valor={formatKz(t2Liberada)}
              nota={
                pagamentoIntegral
                  ? "Pagamento confirmado na conta"
                  : `Retidos ${formatKz(t2Retida)} até à entrada do pagamento`
              }
            />
            <div className="flex items-center justify-between bg-muted/40 px-4 py-3">
              <p className="text-sm font-semibold text-foreground">Total a pagar neste fecho</p>
              <p className="text-lg font-semibold text-foreground tabular-nums">{formatKz(totalPagar)}</p>
            </div>
          </div>

          {/* Registo do fecho */}
          <div className="border-t border-border px-4 py-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Registo do fecho
            </h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full sm:w-48">
                <FormField label="Mês do fecho (MM/AAAA)" obrigatorio>
                  <input
                    value={mesTexto}
                    onChange={(e) => mudarMes(e.target.value)}
                    className={inputCls}
                    placeholder="12/2026"
                  />
                </FormField>
              </div>
              <span className="mb-1 text-sm font-semibold text-primary">
                COM-FECHO-{mesAno ? `${mesAno.slice(5, 7)}/${mesAno.slice(2, 4)}` : "—"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Escreva o mês do fecho aqui ou escolha um mês com dados em cima. Os valores do fecho estão em
              “Dados do apuramento”.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Escalões da política */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-baseline justify-between gap-1 border-b border-border px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Escalões da empresa
            </h3>
            <span className="text-[11px] text-muted-foreground">Base: valor líquido faturado (s/ IVA)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5 font-semibold">Atingimento da meta</th>
                  <th className="px-4 py-2.5 font-semibold">A partir de (%)</th>
                  <th className="px-4 py-2.5 font-semibold">Taxa (%)</th>
                  <th className="px-4 py-2.5 font-semibold">Condições</th>
                </tr>
              </thead>
              <tbody>
                {ESCALOES.map((e) => {
                  const ativo = e.id === escalao.id && metaMensal > 0 && !semComissao;
                  const chaveLimite = e.id === "e1" ? null : e.id;
                  return (
                    <tr
                      key={e.id}
                      className={
                        "border-b border-border/60 last:border-0 " + (ativo ? "bg-muted/50" : "")
                      }
                    >
                      <td className="px-4 py-2">
                        <span className="font-medium text-foreground">
                          {faixaDe(e.id, limites)}
                          {ativo && <span className="ml-2 text-[11px] text-primary">(ativo)</span>}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        {chaveLimite ? (
                          <NumeroInput
                            value={limites[chaveLimite]}
                            onChange={(ev) =>
                              setLimites((prev) => ({ ...prev, [chaveLimite]: ev.target.value }))
                            }
                            className={inputCls + " h-8 w-20"}
                            placeholder="0"
                            aria-label={`Limite do escalão ${e.id}`}
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        <NumeroInput
                          value={taxas[e.id]}
                          onChange={(ev) =>
                            setTaxas((prev) => ({ ...prev, [e.id]: ev.target.value }))
                          }
                          className={inputCls + " h-8 w-20"}
                          placeholder="0"
                          aria-label={`Taxa do escalão ${e.id}`}
                        />
                      </td>
                      <td className="px-4 py-2 text-muted-foreground">{e.condicao}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-[11px] text-muted-foreground">
            Escreva os limites e as taxas desta empresa. Cada empresa pode ter valores próprios, mesmo que a
            política do comercial seja diferente. Cálculo local: nada é gravado.
          </p>
        </CardContent>
      </Card>

      {/* Regra e ações */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Regra Sistémica (COM-POL-02/2026):</span> a comissão
            incide só sobre o valor líquido faturado e recebido, sem IVA e sem impostos retidos. A T1 exige guia de
            remessa assinada; a T2 exige a entrada do pagamento na conta. A meta, o mês de fecho, a empresa, os
            limites, as taxas e as tranches são escritos à mão; os valores vêm das faturas e dos recebimentos do
            sistema. Cálculo local: nada é gravado na base de dados. O líquido faturado vem das faturas; o recebido
            vem dos movimentos de entrada da Tesouraria ligados a essas faturas.
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" onClick={cancelar}>Cancelar</Button>
            <Button onClick={homologar}>Homologar</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Linha({ rotulo, valor, nota }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-1 px-4 py-2.5">
      <div className="min-w-0">
        <p className="text-sm text-foreground">{rotulo}</p>
        {nota && <p className="text-[11px] text-muted-foreground">{nota}</p>}
      </div>
      <p className="text-sm font-medium text-foreground tabular-nums">{valor}</p>
    </div>
  );
}
