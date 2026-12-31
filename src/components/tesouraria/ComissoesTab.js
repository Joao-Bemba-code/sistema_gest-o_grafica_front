"use client";

import { useEffect, useMemo, useState } from "react";
import { listarFaturas } from "@/services/faturacao";
import { listarComerciais } from "@/services/usuarios";
import { listarMovimentos } from "@/services/tesouraria";
import { listarFechos, guardarFecho, removerFecho } from "@/services/comissoes";
import KpiCard from "@/components/ui/KpiCard";
import Icon from "@/components/Icon";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import NumeroInput from "@/components/ui/NumeroInput";
import { StatusBadge } from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/contexts/AuthContext";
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

const pad2 = (n) => String(n).padStart(2, "0");
const mesLabel = (m) => (m ? `${m.slice(5, 7)}/${m.slice(0, 4)}` : "—");
const dataBR = (iso) => {
  if (!iso) return "—";
  const [a, m, d] = String(iso).slice(0, 10).split("-");
  if (!a || !m || !d) return "—";
  return `${d}/${m}/${a}`;
};
const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const periodoDoMes = (ano, mes) => ({
  ini: `${ano}-${pad2(mes)}-01`,
  fim: `${ano}-${pad2(mes)}-${pad2(new Date(ano, mes, 0).getDate())}`,
});
function mesAtual() {
  const d = new Date();
  return { ano: d.getFullYear(), mes: d.getMonth() + 1 };
}
function diasEntre(ini, fim) {
  const a = new Date(`${ini}T00:00:00Z`).getTime();
  const b = new Date(`${fim}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86400000);
}

function liquidoDe(f) {
  const subtotal = num(f.subtotal);
  if (subtotal > 0) return subtotal;
  return Math.max(0, num(f.total) - num(f.valor_iva));
}

// Valores do sistema para UM funcionário no período escolhido.
// Conta só faturas validadas registadas por esse funcionário (usuario_id).
function apurarPeriodo(faturas, movimentos, fid, ini, fim) {
  if (!ini || !fim || fim < ini) return { faturado: 0, recebido: 0, qtd: 0 };
  let faturado = 0;
  let pagoNasFaturas = 0;
  let qtd = 0;
  const ids = new Set();
  for (const f of faturas) {
    if (!ESTADOS_APURAVEIS.includes(f.estado)) continue;
    if (!TIPOS_APURAVEIS.includes(f.tipo)) continue;
    if (fid && String(f.usuario_id) !== String(fid)) continue;
    const dia = String(f.data_emissao || "").slice(0, 10);
    if (!dia || dia < ini || dia > fim) continue;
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
  };
}

const CHAVE_ESTADO = "sigraf_comissoes_estado";
// Quantos funcionários aparecem por página na tabela.
const POR_PAGINA = 8;

function lerEstadoGuardado() {
  try {
    if (typeof window === "undefined") return null;
    const bruto = window.localStorage.getItem(CHAVE_ESTADO);
    if (!bruto) return null;
    const dados = JSON.parse(bruto);
    return dados && typeof dados === "object" ? dados : null;
  } catch {
    return null;
  }
}

const iniciaisDe = (nome) => {
  const partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const a = partes[0][0] || "";
  const b = partes.length > 1 ? partes[partes.length - 1][0] : "";
  return (a + b).toUpperCase();
};

export default function ComissoesTab() {
  const { addToast } = useToast();
  const { usuario } = useAuth();
  const nomeOrganizacao =
    usuario?.Organizacao?.nome || usuario?.organizacao?.nome || "";
  const [faturas, setFaturas] = useState([]);
  const [movimentos, setMovimentos] = useState([]);
  const [fechos, setFechos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [aGuardar, setAGuardar] = useState(false);
  const [erro, setErro] = useState("");
  // Período (tempo) em que o utilizador quer atingir a meta.
  // A meta e o período ficam gravados no browser para não se perderem ao atualizar.
  const guardado = useMemo(() => lerEstadoGuardado(), []);
  const [periodoInicio, setPeriodoInicio] = useState(() => {
    if (guardado?.periodoInicio) return String(guardado.periodoInicio);
    const { ano, mes } = mesAtual();
    return periodoDoMes(ano, mes).ini;
  });
  const [periodoFim, setPeriodoFim] = useState(() => {
    if (guardado?.periodoFim) return String(guardado.periodoFim);
    const { ano, mes } = mesAtual();
    return periodoDoMes(ano, mes).fim;
  });
  const [meta, setMeta] = useState(() => {
    const m = guardado?.meta;
    return m === null || m === undefined ? "" : String(m);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHAVE_ESTADO,
        JSON.stringify({ meta, periodoInicio, periodoFim })
      );
    } catch {
      // Sem armazenamento disponível: ignora.
    }
  }, [meta, periodoInicio, periodoFim]);
  // null = seguir o valor do sistema; texto = valor escrito à mão.
  const [faturadoManual, setFaturadoManual] = useState(null);
  const [recebidoManual, setRecebidoManual] = useState(null);
  const [guiaAssinada, setGuiaAssinada] = useState(false);
  const [processoSuspenso, setProcessoSuspenso] = useState(false);
  // Regras da empresa deste fecho. Começa com o nome da organização.
  const [empresa, setEmpresa] = useState(() => nomeOrganizacao);
  const [mostrarFuncionarios, setMostrarFuncionarios] = useState(true);
  const [mostrarApuramento, setMostrarApuramento] = useState(true);
  const [buscaFuncionario, setBuscaFuncionario] = useState("");
  const [paginaFuncionarios, setPaginaFuncionarios] = useState(1);
  const empresaEfetiva = (empresa || "").trim() || nomeOrganizacao;
  const [comerciais, setComerciais] = useState([]);
  // Sem filtro fixo: o quadro detalhado mostra o total da empresa. Por funcionário está no quadro abaixo.
  const funcionarioId = "";
  // Funcionários marcados para ver e guardar em conjunto.
  const [selecionados, setSelecionados] = useState([]);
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
      listarComerciais()
        .then((lista) => (Array.isArray(lista) ? lista : []))
        .catch(() => []),
      listarMovimentos({ tipo: "entrada" })
        .then((lista) => (Array.isArray(lista) ? lista : []))
        .catch(() => []),
      listarFechos()
        .then((lista) => (Array.isArray(lista) ? lista : []))
        .catch(() => []),
    ])
      .then(([listaFaturas, listaComerciais, listaMovimentos, listaFechos]) => {
        if (!ativo) return;
        setFaturas(listaFaturas);
        setComerciais(listaComerciais);
        setSelecionados(listaComerciais.map((c) => String(c.id)));
        setMovimentos(listaMovimentos);
        setFechos(listaFechos);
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

  // Meses que têm documentos no sistema, para escolher depressa.
  const meses = useMemo(() => {
    const set = new Set();
    for (const f of faturas) {
      if (!ESTADOS_APURAVEIS.includes(f.estado)) continue;
      if (!TIPOS_APURAVEIS.includes(f.tipo)) continue;
      const m = String(f.data_emissao || "").slice(0, 7);
      if (funcionarioId && String(f.usuario_id) !== String(funcionarioId)) continue;
      if (m) set.add(m);
    }
    return [...set].sort().reverse();
  }, [faturas, funcionarioId]);

  // Mês do período, quando o período é exatamente um mês completo.
  const mesDoPeriodo = useMemo(() => {
    if (!periodoInicio || !periodoFim) return "";
    const a = periodoInicio.slice(0, 7);
    const b = periodoFim.slice(0, 7);
    if (a !== b) return "";
    const p = periodoDoMes(Number(a.slice(0, 4)), Number(a.slice(5, 7)));
    return p.ini === periodoInicio && p.fim === periodoFim ? a : "";
  }, [periodoInicio, periodoFim]);

  // Situação do tempo escolhido: em curso ou já chegou ao fim.
  const tempo = useMemo(() => {
    const hoje = hojeISO();
    const valido = !!(periodoInicio && periodoFim && periodoFim >= periodoInicio);
    const emCurso = valido && hoje < periodoFim;
    const terminado = valido && hoje >= periodoFim;
    const diasRestantes = valido ? Math.max(0, diasEntre(hoje, periodoFim)) : 0;
    const diasTotais = valido ? Math.max(1, diasEntre(periodoInicio, periodoFim) + 1) : 0;
    const diasDecorridos = valido
      ? Math.min(diasTotais, Math.max(0, diasEntre(periodoInicio, hoje) + 1))
      : 0;
    const tempoDecorridoPct = diasTotais > 0 ? (diasDecorridos / diasTotais) * 100 : 0;
    return { hoje, valido, emCurso, terminado, diasRestantes, diasTotais, diasDecorridos, tempoDecorridoPct };
  }, [periodoInicio, periodoFim]);

  // Valores puxados do sistema para o período escolhido.
  // Faturado: líquido das faturas do período, sem IVA.
  // Recebido: entradas da Tesouraria ligadas a essas faturas — o mesmo dinheiro
  // que conta em "Faturas a Receber". Só usa o valor pago da fatura quando
  // ainda não existe movimento de entrada.
  const automatico = useMemo(() => {
    if (!periodoInicio || !periodoFim || periodoFim < periodoInicio) {
      return { faturado: 0, recebido: 0, qtd: 0, entradas: 0, origem: "fatura" };
    }
    let faturado = 0;
    let pagoNasFaturas = 0;
    let qtd = 0;
    const ids = new Set();
    for (const f of faturas) {
      if (!ESTADOS_APURAVEIS.includes(f.estado)) continue;
      if (!TIPOS_APURAVEIS.includes(f.tipo)) continue;
      if (funcionarioId && String(f.usuario_id) !== String(funcionarioId)) continue;
      const dia = String(f.data_emissao || "").slice(0, 10);
      if (!dia || dia < periodoInicio || dia > periodoFim) continue;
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
  }, [faturas, movimentos, periodoInicio, periodoFim, funcionarioId]);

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

  // Apuramento de TODOS os funcionários do Comercial no período escolhido.
  // Usa a mesma meta, regras (limites, taxas, tranches) e validações do quadro acima.
  const linhasFuncionarios = useMemo(() => {
    const metaV = num(meta);
    return comerciais.map((c) => {
      const a = apurarPeriodo(
        faturas,
        movimentos,
        String(c.id),
        periodoInicio,
        periodoFim
      );
      const atg = metaV > 0 ? (a.faturado / metaV) * 100 : 0;
      const esc = escalaoDe(atg, taxas, limites);
      const bruta = semComissao ? 0 : (a.faturado * esc.taxa) / 100;
      const t1v = processoSuspenso || !guiaAssinada ? 0 : (bruta * num(t1Pct)) / 100;
      const t2v = processoSuspenso ? 0 : (bruta * num(t2Pct)) / 100;
      const pagoIntegral = a.faturado > 0 && a.recebido >= a.faturado;
      const t2lib = pagoIntegral ? t2v : 0;
      return {
        ...c,
        faturado: a.faturado,
        recebido: a.recebido,
        atg,
        esc,
        bruta,
        t1: t1v,
        t2: t2lib,
        total: t1v + t2lib,
        pagoIntegral,
      };
    });
  }, [
    comerciais,
    faturas,
    movimentos,
    periodoInicio,
    periodoFim,
    meta,
    taxas,
    limites,
    t1Pct,
    t2Pct,
    guiaAssinada,
    processoSuspenso,
    semComissao,
  ]);

  const totaisSelecionados = useMemo(() => {
    const escolhidos = linhasFuncionarios.filter((l) =>
      selecionados.includes(String(l.id))
    );
    return escolhidos.reduce(
      (acc, l) => ({
        faturado: acc.faturado + l.faturado,
        recebido: acc.recebido + l.recebido,
        total: acc.total + l.total,
      }),
      { faturado: 0, recebido: 0, total: 0 }
    );
  }, [linhasFuncionarios, selecionados]);

  const funcionariosVisiveis = useMemo(() => {
    const termo = buscaFuncionario.trim().toLowerCase();
    if (!termo) return linhasFuncionarios;
    return linhasFuncionarios.filter((l) =>
      `${l.nome || ""} ${l.funcao || ""}`.toLowerCase().includes(termo)
    );
  }, [linhasFuncionarios, buscaFuncionario]);

  const totalPaginasFuncionarios = Math.max(
    1,
    Math.ceil(funcionariosVisiveis.length / POR_PAGINA)
  );
  const paginaAtualFuncionarios = Math.min(
    paginaFuncionarios,
    totalPaginasFuncionarios
  );
  const funcionariosNaPagina = funcionariosVisiveis.slice(
    (paginaAtualFuncionarios - 1) * POR_PAGINA,
    paginaAtualFuncionarios * POR_PAGINA
  );

  const alternarSelecionado = (id) =>
    setSelecionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  const todosSelecionados =
    funcionariosVisiveis.length > 0 &&
    funcionariosVisiveis.every((c) => selecionados.includes(String(c.id)));
  const alternarTodos = () =>
    setSelecionados((prev) => {
      const ids = funcionariosVisiveis.map((c) => String(c.id));
      if (todosSelecionados) return prev.filter((x) => !ids.includes(x));
      return [...new Set([...prev, ...ids])];
    });
  const irParaMes = (delta) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + delta);
    escolherMes(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  };

  const homologarSelecionados = async () => {
    if (!periodoInicio || !periodoFim || periodoFim < periodoInicio) {
      addToast?.("Indique um período válido (data de início e data de fim)", "warning");
      return;
    }
    if (num(meta) <= 0) {
      addToast?.("Indique a meta do período para apurar a comissão", "warning");
      return;
    }
    const escolhidos = linhasFuncionarios.filter((l) =>
      selecionados.includes(String(l.id))
    );
    if (escolhidos.length === 0) {
      addToast?.("Selecione pelo menos um funcionário", "warning");
      return;
    }
    setAGuardar(true);
    try {
      const novos = [];
      for (const l of escolhidos) {
        const guardado = await guardarFecho({
          funcionario_id: l.id,
          funcionario_nome: l.nome,
          empresa: empresaEfetiva || null,
          periodo_inicio: periodoInicio,
          periodo_fim: periodoFim,
          meta: num(meta),
          faturado: l.faturado,
          recebido: l.recebido,
          atingimento: l.atg,
          escalao_taxa: l.esc.taxa,
          comissao_apurada: l.bruta,
          t1: l.t1,
          t2: l.t2,
          total_pagar: l.total,
        });
        novos.push(guardado);
      }
      setFechos((prev) => [...novos.reverse(), ...prev]);
      addToast?.(`${novos.length} fecho(s) guardado(s)`, "success");
    } catch (e) {
      addToast?.(e?.response?.data?.erro || "Não foi possível guardar os fechos", "error");
    } finally {
      setAGuardar(false);
    }
  };

  // Mudar de período volta a puxar os valores do sistema.
  const mudarPeriodo = (ini, fim) => {
    setPeriodoInicio(ini);
    setPeriodoFim(fim);
    setFaturadoManual(null);
    setRecebidoManual(null);
  };
  const escolherMes = (anoMes) => {
    if (!anoMes) return;
    const p = periodoDoMes(Number(anoMes.slice(0, 4)), Number(anoMes.slice(5, 7)));
    mudarPeriodo(p.ini, p.fim);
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

  const funcionarioNome =
    comerciais.find((c) => String(c.id) === String(funcionarioId))?.nome || "";

  const homologar = async () => {
    if (!periodoInicio || !periodoFim || periodoFim < periodoInicio) {
      addToast?.("Indique um período válido (data de início e data de fim)", "warning");
      return;
    }
    if (metaMensal <= 0) {
      addToast?.("Indique a meta do período para apurar a comissão", "warning");
      return;
    }
    setAGuardar(true);
    try {
      const guardado = await guardarFecho({
        funcionario_id: funcionarioId || null,
        funcionario_nome: funcionarioNome || null,
        empresa: empresa || null,
        periodo_inicio: periodoInicio,
        periodo_fim: periodoFim,
        meta: metaMensal,
        faturado: valorFaturado,
        recebido: valorRecebido,
        atingimento,
        escalao_taxa: escalao.taxa,
        comissao_apurada: comissaoApurada,
        t1,
        t2: t2Liberada,
        total_pagar: totalPagar,
      });
      setFechos((prev) => [guardado, ...prev]);
      addToast?.(
        `Fecho guardado${funcionarioNome ? ` — ${funcionarioNome}` : ""}: ${formatKz(totalPagar)}`,
        "success"
      );
    } catch (e) {
      addToast?.(e?.response?.data?.erro || "Não foi possível guardar o fecho", "error");
    } finally {
      setAGuardar(false);
    }
  };

  const abrirFecho = (f) => {
    setEmpresa(f.empresa || "");
    mudarPeriodo(String(f.periodo_inicio).slice(0, 10), String(f.periodo_fim).slice(0, 10));
    setMeta(String(Number(f.meta)));
    addToast?.("Fecho carregado. Ajuste a meta ou o período se precisar.", "info");
  };

  const apagarFecho = async (id) => {
    try {
      await removerFecho(id);
      setFechos((prev) => prev.filter((f) => f.id !== id));
      addToast?.("Fecho removido", "info");
    } catch (e) {
      addToast?.(e?.response?.data?.erro || "Não foi possível remover o fecho", "error");
    }
  };

  if (carregando) return <ListSkeleton count={4} />;

  const badgePeriodo = !tempo.valido
    ? { tom: "error", texto: "Período inválido" }
    : tempo.emCurso
      ? { tom: "warning", texto: `Em curso · faltam ${tempo.diasRestantes} dia(s)` }
      : metaMensal > 0
        ? atingimento >= 100
          ? { tom: "success", texto: "Terminado · meta atingida" }
          : { tom: "error", texto: "Terminado · meta não atingida" }
        : { tom: "neutral", texto: "Terminado · falta a meta" };

  const badgeAtingimento = !tempo.valido
    ? "Período inválido"
    : tempo.emCurso
      ? `Faltam ${tempo.diasRestantes} dia(s)`
      : metaMensal > 0
        ? atingimento >= 100
          ? "Meta atingida"
          : "Meta não atingida"
        : "Meta do período";

  const textoPeriodo = !tempo.valido
    ? "Período inválido. A data de fim tem de ser igual ou depois da data de início."
    : tempo.emCurso
      ? `Período em curso: ${dataBR(periodoInicio)} a ${dataBR(periodoFim)}. Faltam ${tempo.diasRestantes} dia(s). Tempo decorrido: ${formatPct(tempo.tempoDecorridoPct)}. Atingimento atual da meta: ${formatPct(atingimento)}.`
      : metaMensal > 0
        ? `Período terminado em ${dataBR(periodoFim)}. ${
            atingimento >= 100
              ? `Meta atingida (${formatPct(atingimento)}).`
              : `Meta não atingida (${formatPct(atingimento)} de 100%).`
          }`
        : `Período terminado em ${dataBR(periodoFim)}. Defina a meta para saber o atingimento.`;

  return (
    <div className="space-y-4">
      {erro && (
        <p className="rounded-lg border border-error/25 bg-error/10 px-3 py-2 text-xs text-error-ink">
          {erro}. Os valores abaixo ficam a zero até a leitura funcionar.
        </p>
      )}

      {/* 1. KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon="trending_up"
          label="Atingimento da meta"
          value={formatPct(atingimento)}
          badge={badgeAtingimento}
          barPct={atingimento}
          tone={!tempo.valido ? "danger" : undefined}
        />
        <KpiCard
          icon="percent"
          label="Taxa do escalão"
          value={formatPct(escalao.taxa)}
          badge={metaMensal > 0 ? escalao.faixa : "Defina a meta"}
        />
        <KpiCard
          icon="payments"
          label="Comissão apurada"
          value={formatKz(comissaoApurada)}
          badge={semComissao ? "Empresa sem comissão" : `Base: ${formatKz(valorFaturado)}`}
        />
        <KpiCard
          icon="account_balance"
          label="Total a pagar"
          value={formatKz(totalPagar)}
          badge={
            t2Retida > 0
              ? `Retido em T2: ${formatKz(t2Retida)}`
              : pagamentoIntegral
                ? "Caixa confirmado"
                : "À espera de caixa"
          }
          tone={t2Retida > 0 ? "alert" : undefined}
        />
      </div>

      {/* 2. Período e meta */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">Período e meta</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {empresaEfetiva ? `${empresaEfetiva} · ` : ""}
                {dataBR(periodoInicio)} a {dataBR(periodoFim)}
              </p>
            </div>
            <StatusBadge tom={badgePeriodo.tom}>{badgePeriodo.texto}</StatusBadge>
          </div>
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Início do período" obrigatorio>
              <input
                type="date"
                value={periodoInicio}
                onChange={(e) => mudarPeriodo(e.target.value, periodoFim)}
                className={inputCls}
              />
            </FormField>
            <FormField label="Fim do período" obrigatorio>
              <input
                type="date"
                value={periodoFim}
                onChange={(e) => mudarPeriodo(periodoInicio, e.target.value)}
                className={inputCls}
              />
            </FormField>
            <FormField label="Mês com dados">
              <select
                value={mesDoPeriodo}
                onChange={(e) => escolherMes(e.target.value)}
                className={inputCls}
                aria-label="Meses com dados no sistema"
              >
                <option value="">Escolher mês com dados</option>
                {meses.map((m) => (
                  <option key={m} value={m}>
                    {mesLabel(m)}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Meta do período (Kz)" obrigatorio>
              <NumeroInput
                value={meta}
                onChange={(e) => setMeta(e.target.value)}
                className={inputCls}
                placeholder="0,00"
              />
            </FormField>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 px-4 py-2.5">
            <span className="mr-1 text-xs text-muted-foreground">Atalhos:</span>
            <button
              type="button"
              onClick={() => irParaMes(0)}
              className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Este mês
            </button>
            <button
              type="button"
              onClick={() => irParaMes(-1)}
              className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Mês anterior
            </button>
          </div>
          <p
            className={
              "border-t border-border/70 px-4 py-2.5 text-xs " +
              (!tempo.valido
                ? "text-error-ink"
                : tempo.emCurso
                  ? "text-warning-ink"
                  : metaMensal > 0 && atingimento >= 100
                    ? "text-primary"
                    : "text-destructive")
            }
          >
            {textoPeriodo}
          </p>
        </CardContent>
      </Card>

      {/* 3. Comissões por funcionário */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Comissões por funcionário
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Marque um ou vários funcionários do Comercial ou da Gestão.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMostrarFuncionarios((v) => !v)}
                aria-expanded={mostrarFuncionarios}
              >
                {mostrarFuncionarios ? "Ocultar" : "Mostrar"}
                <Icon
                  name="expand_more"
                  className={
                    "text-[16px] transition-transform duration-200 " +
                    (mostrarFuncionarios ? "" : "-rotate-180")
                  }
                />
              </Button>
              {mostrarFuncionarios ? (
                <>
                  <Button variant="outline" size="sm" onClick={alternarTodos}>
                    {todosSelecionados ? "Desmarcar" : "Selecionar"}
                  </Button>
                  <Button size="sm" onClick={homologarSelecionados} disabled={aGuardar}>
                    {aGuardar ? "A guardar..." : `Homologar (${selecionados.length})`}
                  </Button>
                </>
              ) : null}
            </div>
          </div>
          {mostrarFuncionarios && comerciais.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-4 py-2.5">
              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-muted-foreground"
                />
                <input
                  value={buscaFuncionario}
                  onChange={(e) => {
                    setBuscaFuncionario(e.target.value);
                    setPaginaFuncionarios(1);
                  }}
                  placeholder="Procurar funcionário..."
                  aria-label="Procurar funcionário"
                  className={inputCls + " pl-8"}
                />
              </div>
              <span className="text-xs text-muted-foreground">
                {funcionariosVisiveis.length} de {linhasFuncionarios.length} funcionário(s)
              </span>
            </div>
          ) : null}
          <Collapse open={mostrarFuncionarios}>
          {comerciais.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-medium text-muted-foreground">Sem funcionários do Comercial</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Só aparecem funcionários ativos com acesso ao Comercial ou à Gestão.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={todosSelecionados}
                        onChange={alternarTodos}
                        aria-label="Selecionar todos os funcionários"
                        className="h-4 w-4 accent-primary"
                      />
                    </th>
                    <th className="px-4 py-2.5 text-left font-semibold">Funcionário</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Faturado</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Recebido</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Atingimento</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Taxa</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Comissão</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Total a pagar</th>
                  </tr>
                </thead>
                <tbody>
                  {funcionariosVisiveis.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        Nenhum funcionário corresponde à procura “{buscaFuncionario}”.
                      </td>
                    </tr>
                  ) : null}
                  {funcionariosNaPagina.map((l) => {
                    const id = String(l.id);
                    const marcado = selecionados.includes(id);
                    const atingiu = num(meta) > 0 && l.atg >= 100;
                    return (
                      <tr
                        key={l.id}
                        onClick={() => alternarSelecionado(id)}
                        className={
                          "cursor-pointer border-b border-border/60 transition-colors last:border-0 " +
                          (marcado ? "hover:bg-muted/30" : "opacity-50 hover:bg-muted/20")
                        }
                      >
                        <td className="px-4 py-2.5">
                          <input
                            type="checkbox"
                            checked={marcado}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => alternarSelecionado(id)}
                            aria-label={`Selecionar ${l.nome}`}
                            className="h-4 w-4 accent-primary"
                          />
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted/50 text-[11px] font-semibold text-muted-foreground">
                              {iniciaisDe(l.nome)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">{l.nome}</p>
                              {l.funcao ? (
                                <p className="truncate text-[11px] text-muted-foreground">{l.funcao}</p>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-foreground">
                          {formatKz(l.faturado)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-muted-foreground">
                          {formatKz(l.recebido)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-muted">
                              <div
                                className={
                                  "h-full rounded-full transition-[width] duration-500 ease-out " +
                                  (atingiu ? "bg-primary" : "bg-muted-foreground/40")
                                }
                                style={{ width: `${Math.max(0, Math.min(100, l.atg))}%` }}
                              />
                            </div>
                            <span
                              className={
                                "tabular-nums font-medium " +
                                (atingiu ? "text-primary" : "text-foreground")
                              }
                            >
                              {formatPct(l.atg)}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                          <span
                            className={
                              "inline-flex min-w-[3.25rem] justify-center rounded-md border px-1.5 py-0.5 text-xs font-medium " +
                              (l.esc.taxa > 0
                                ? "border-primary/25 bg-primary/10 text-primary"
                                : "border-border bg-muted/40 text-muted-foreground")
                            }
                          >
                            {formatPct(l.esc.taxa)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-foreground">
                          {formatKz(l.bruta)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-foreground">
                          {formatKz(l.total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-muted/40 text-sm">
                    <td />
                    <td className="px-4 py-2.5 font-semibold text-foreground">
                      Selecionados ({selecionados.length})
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-foreground">
                      {formatKz(totaisSelecionados.faturado)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-muted-foreground">
                      {formatKz(totaisSelecionados.recebido)}
                    </td>
                    <td />
                    <td />
                    <td />
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-foreground">
                      {formatKz(totaisSelecionados.total)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          {funcionariosVisiveis.length > POR_PAGINA ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-2.5">
              <span className="text-xs text-muted-foreground">
                Mostrar {(paginaAtualFuncionarios - 1) * POR_PAGINA + 1}–
                {Math.min(paginaAtualFuncionarios * POR_PAGINA, funcionariosVisiveis.length)} de{" "}
                {funcionariosVisiveis.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaginaFuncionarios((p) => Math.max(1, p - 1))}
                  disabled={paginaAtualFuncionarios <= 1}
                  aria-label="Página anterior"
                >
                  <Icon name="chevron_left" className="text-[16px]" />
                  Anterior
                </Button>
                <span className="px-1 text-xs font-medium tabular-nums text-muted-foreground">
                  {paginaAtualFuncionarios} / {totalPaginasFuncionarios}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPaginaFuncionarios((p) => Math.min(totalPaginasFuncionarios, p + 1))
                  }
                  disabled={paginaAtualFuncionarios >= totalPaginasFuncionarios}
                  aria-label="Página seguinte"
                >
                  Próxima
                  <Icon name="chevron_right" className="text-[16px]" />
                </Button>
              </div>
            </div>
          ) : null}
          <p className="border-t border-border/70 px-4 py-2.5 text-[11px] text-muted-foreground">
            Cada linha usa as faturas registadas por esse funcionário no período.
            {num(meta) <= 0 ? " Indique a meta do período para calcular a percentagem e a comissão." : ""}
          </p>
          </Collapse>
        </CardContent>
      </Card>

      {/* 4. Apuramento do total da empresa */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                Apuramento — total da empresa
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {dataBR(periodoInicio)} a {dataBR(periodoFim)} · {automatico.qtd} documento(s) ·{" "}
                {automatico.entradas} entrada(s)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tom={totalPagar > 0 ? "success" : "neutral"}>
                {totalPagar > 0 ? "Liberado" : "Sem liberação"}
              </StatusBadge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMostrarApuramento((v) => !v)}
                aria-expanded={mostrarApuramento}
              >
                {mostrarApuramento ? "Ocultar" : "Mostrar"}
                <Icon
                  name="expand_more"
                  className={
                    "text-[16px] transition-transform duration-200 " +
                    (mostrarApuramento ? "" : "-rotate-180")
                  }
                />
              </Button>
            </div>
          </div>

          <Collapse open={mostrarApuramento}>
          <div className="grid grid-cols-1 lg:grid-cols-5">
            {/* Valores */}
            <div className="divide-y divide-border/60 lg:col-span-3">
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
                <p className="text-lg font-semibold tabular-nums text-foreground">{formatKz(totalPagar)}</p>
              </div>
            </div>

            {/* Ajustes e validação */}
            <div className="space-y-4 border-t border-border bg-muted/20 p-4 lg:col-span-2 lg:border-l lg:border-t-0">
              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Valores do sistema
                </h4>
                <FormField label="Empresa / equipa">
                  <input
                    value={empresaEfetiva}
                    onChange={(e) => setEmpresa(e.target.value)}
                    className={inputCls}
                    placeholder="Ex.: nome da empresa"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Nome da organização. Pode corrigir se precisar.
                  </p>
                </FormField>
                <FormField label="Líquido faturado e validado (Kz)">
                  <NumeroInput
                    value={faturadoManual === null ? textoNumero(automatico.faturado) : faturadoManual}
                    onChange={(e) => setFaturadoManual(e.target.value)}
                    className={inputCls}
                    placeholder="0,00"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {faturadoManual === null
                      ? `Automático do sistema (${automatico.qtd} documento(s), sem IVA)`
                      : `Escrito à mão. Sistema: ${formatKz(automatico.faturado)}`}
                  </p>
                </FormField>
                <FormField label="Recebido em conta (Kz)">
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
                        ? `Do sistema: ${automatico.entradas} entrada(s) na Tesouraria`
                        : "Do sistema: valor pago gravado nas faturas"}
                  </p>
                </FormField>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Tranches
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <FormField label="T1 (%)">
                    <NumeroInput
                      value={t1Pct}
                      onChange={(e) => setT1Pct(e.target.value)}
                      className={inputCls}
                      placeholder="30"
                    />
                  </FormField>
                  <FormField label="T2 (%)">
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
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Validação do processo
                </h4>
                <label className="flex items-start gap-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={guiaAssinada}
                    onChange={(e) => setGuiaAssinada(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-primary"
                  />
                  <span>
                    Guia de Remessa assinada e carimbada
                    <span className="block text-[11px] text-muted-foreground">
                      Sem esta marca, a T1 fica retida e não entra no total a pagar.
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={processoSuspenso}
                    onChange={(e) => setProcessoSuspenso(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-primary"
                  />
                  <span>
                    Fatura devolvida ou bloqueada por falha documental
                    <span className="block text-[11px] text-muted-foreground">
                      Com esta marca, a comissão deste fecho fica suspensa (zero).
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={semComissao}
                    onChange={(e) => setSemComissao(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-primary"
                  />
                  <span>
                    Empresa sem comissão nesta política
                    <span className="block text-[11px] text-muted-foreground">
                      Com esta marca, a taxa fica a 0% e não há comissão a pagar.
                    </span>
                  </span>
                </label>
                {(processoSuspenso || semComissao) && (
                  <p className="text-[11px] text-warning-ink">
                    {processoSuspenso
                      ? "Processo suspenso: comissão a zero até regularização integral."
                      : "Empresa sem comissão: as faturas contam, mas não geram valor a pagar."}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {comValoresAMao && (
                  <Button variant="outline" size="sm" onClick={reporSistema}>
                    Repor valores do sistema
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={reporRegras}>
                  Repor regras
                </Button>
              </div>
              <Button variant="outline" size="sm" className="w-full" onClick={homologar} disabled={aGuardar}>
                {aGuardar ? "A guardar..." : "Homologar total da empresa"}
              </Button>
            </div>
          </div>
          </Collapse>
        </CardContent>
      </Card>

      {/* 5. Fechos guardados */}
      <Card>
        <CardContent className="p-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/70 px-4 py-3">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Fechos guardados
            </h3>
            <span className="text-xs text-muted-foreground">
              {fechos.length} fecho(s) homologado(s)
            </span>
          </div>
          {fechos.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
              Ainda não há fechos guardados. Escolha o período e a meta e carregue em “Homologar”.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5 text-left font-semibold">Funcionário</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Período</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Meta</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Faturado</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Atingimento</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Total a pagar</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {fechos.map((f) => (
                    <tr key={f.id} className="border-b border-border/60 last:border-0">
                      <td className="px-4 py-2.5 text-foreground">
                        {f.funcionario_nome || "Empresa"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                        {dataBR(f.periodo_inicio)} a {dataBR(f.periodo_fim)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-foreground">
                        {formatKz(f.meta)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-foreground">
                        {formatKz(f.faturado)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-foreground">
                        {formatPct(f.atingimento)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-foreground">
                        {formatKz(f.total_pagar)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <Button variant="outline" size="sm" onClick={() => abrirFecho(f)}>
                            Abrir
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => apagarFecho(f.id)}>
                            Remover
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 6. Escalões e regra */}
      <Card>
        <CardContent className="p-0">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-muted/30 [&::-webkit-details-marker]:hidden">
              <div>
                <h3 className="text-sm font-semibold tracking-tight text-foreground">
                  Escalões e regra da comissão
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Base: valor líquido faturado (sem IVA)
                </p>
              </div>
              <Icon
                name="expand_more"
                className="text-[18px] text-muted-foreground transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <div className="overflow-x-auto border-t border-border/70">
              <table className="w-full min-w-[620px] text-sm">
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
            <div className="space-y-1 border-t border-border px-4 py-3">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">Regra Sistémica (COM-POL-02/2026):</span> a comissão
                incide só sobre o valor líquido faturado e recebido, sem IVA e sem impostos retidos. A T1 exige guia de
                remessa assinada; a T2 exige a entrada do pagamento na conta.
              </p>
              <p className="text-[11px] text-muted-foreground">
                Cada empresa pode ter limites e taxas próprios. Ao carregar em “Homologar”, o fecho fica guardado na
                base de dados.
              </p>
            </div>
          </details>
        </CardContent>
      </Card>
    </div>
  );
}

function Collapse({ open, children }) {
  return (
    <div
      className={
        "grid transition-all duration-300 ease-out " +
        (open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")
      }
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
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
      <p className="text-sm font-medium tabular-nums text-foreground">{valor}</p>
    </div>
  );
}
