"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import RowMenu from "@/components/ui/RowMenu";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CardSkeleton } from "@/components/Skeleton";
import {
  Ledger,
  FilterRow,
  LedgerTable,
  LedgerTh,
  LedgerTr,
  LedgerTd,
  StatusBadge,
  LedgerEmpty,
} from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";
import { listarCampanhas, listarLeads, criarCampanha, atualizarCampanha, anularCampanha } from "@/services/marketing";
import { listarUnidadesNegocio } from "@/services/unidadesNegocio";
import { buscarOrganizacao } from "@/services/configuracoes";
import { formatKz } from "@/lib/pdfEstilo";
import { gerarFichaMarketing } from "@/lib/marketingPdf";
import { podeAtual } from "@/lib/permissoes";
import CampanhaModal from "./CampanhaModal";
import FichaModal from "./FichaModal";
import Indicadores from "./Indicadores";

// Compara o mês de registo ("AAAA-MM-DD") sem depender do fuso horário.
function noMes(data, ano, mes) {
  const partes = String(data || "").split("-").map(Number);
  return partes[0] === ano && partes[1] === mes;
}

// Indicadores calculados a partir das campanhas e dos leads registados.
function calcularIndicadores(campanhas, leads, carregando) {
  const activas = campanhas.filter((c) => c.estado === "activa");
  const planeadas = campanhas.filter((c) => c.estado === "planeada");
  const concluidas = campanhas.filter((c) => c.estado === "concluida");
  const canais = [...new Set(campanhas.map((c) => c.canal).filter(Boolean))];
  const executado = [...activas, ...concluidas].reduce((s, c) => s + Number(c.orcamento || 0), 0);

  const agora = new Date();
  const gerados = leads.filter((l) => noMes(l.data_registo, agora.getFullYear(), agora.getMonth() + 1)).length;
  const anterior = new Date(agora.getFullYear(), agora.getMonth() - 1, 1);
  const anteriores = leads.filter((l) => noMes(l.data_registo, anterior.getFullYear(), anterior.getMonth() + 1)).length;
  const variacao = anteriores ? Math.round(((gerados - anteriores) / anteriores) * 100) : null;

  const n = (v) => (carregando ? "—" : String(v));

  return [
    {
      chave: "campanhas",
      icon: "rocket_launch",
      label: "Campanhas",
      value: n(campanhas.length),
      unit: "campanhas",
      badge: `${activas.length} activas · ${planeadas.length} planeadas`,
    },
    {
      chave: "leads",
      icon: "trending_up",
      label: "Leads gerados no mês",
      value: n(gerados),
      unit: "leads",
      badge: variacao === null ? "Sem comparação com o mês anterior" : `${variacao >= 0 ? "+" : ""}${variacao}% face ao mês anterior`,
    },
    {
      chave: "orcamento",
      icon: "payments",
      label: "Orçamento executado",
      value: carregando ? "—" : Math.round(executado).toLocaleString("pt-AO"),
      unit: "Kz",
      badge: `${activas.length + concluidas.length} campanhas activas e concluídas`,
    },
    {
      chave: "canais",
      icon: "filter_list",
      label: "Canais de divulgação",
      value: n(canais.length),
      unit: "canais",
      badge: canais.length ? canais.join(" · ") : "Sem canais registados",
    },
  ];
}

const ESTADO = {
  planeada: { label: "Planeada", badge: "border-transparent bg-muted text-muted-foreground" },
  activa: { label: "Activa", badge: "border-transparent bg-success/15 text-success-ink" },
  concluida: { label: "Concluída", badge: "border-transparent bg-info/15 text-info-ink" },
  cancelada: { label: "Cancelada", badge: "border-transparent bg-error/15 text-error-ink" },
};

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

export default function CampanhasTab() {
  const { addToast } = useToast();
  const [itens, setItens] = useState([]);
  const [leads, setLeads] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [modal, setModal] = useState({ open: false, item: null, sessao: 0 });
  const [anular, setAnular] = useState({ open: false, item: null });
  const [anulando, setAnulando] = useState(false);
  const [detalhe, setDetalhe] = useState(null);

  const podeCriar = podeAtual("marketing", "criar");
  const podeEditar = podeAtual("marketing", "editar");

  const recarregar = useCallback(async () => {
    const [r, l, u] = await Promise.all([
      listarCampanhas().catch(() => []),
      listarLeads().catch(() => []),
      listarUnidadesNegocio().catch(() => []),
    ]);
    setItens(Array.isArray(r) ? r : []);
    setLeads(Array.isArray(l) ? l : []);
    setUnidades(Array.isArray(u) ? u : []);
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => { await recarregar(); if (activo) setCarregando(false); })();
    return () => { activo = false; };
  }, [recarregar]);

  const listaFiltrada = useMemo(() => {
    const t = termo.trim().toLowerCase();
    if (!t) return itens;
    return itens.filter((i) => `${i.nome} ${i.canal || ""}`.toLowerCase().includes(t));
  }, [itens, termo]);

  const abrirNovo = () => setModal((s) => ({ open: true, item: null, sessao: s.sessao + 1 }));
  const abrirEditar = (item) => setModal((s) => ({ open: true, item, sessao: s.sessao + 1 }));

  const confirmar = async (dados) => {
    try {
      if (modal.item) await atualizarCampanha(modal.item.id, dados);
      else await criarCampanha(dados);
      await recarregar();
      addToast(modal.item ? "Campanha actualizada" : "Campanha registada", "success");
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao guardar campanha", "error");
      return false;
    }
  };

  const confirmarAnular = async () => {
    if (!anular.item) return;
    setAnulando(true);
    try {
      await anularCampanha(anular.item.id, "Anulado pelo utilizador");
      await recarregar();
      addToast("Campanha anulada", "success");
      setAnular({ open: false, item: null });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao anular campanha", "error");
    } finally {
      setAnulando(false);
    }
  };

  const indicadores = useMemo(() => calcularIndicadores(itens, leads, carregando), [itens, leads, carregando]);

  // Ficha do registo: alimenta o painel de detalhes e o PDF individual.
  const fichaDe = (campanha) => {
    const tipo = (t) => (t === "rede_social" ? "Rede Social" : t === "evento" ? "Evento" : "Campanha");
    return {
      titulo: `Ficha de Campanha — ${campanha.codigo || campanha.nome || ""}`,
      campos: [
          { label: "Código", valor: campanha.codigo },
          { label: "Designação", valor: campanha.nome },
          { label: "Tipo", valor: tipo(campanha.tipo) },
          { label: "Unidade beneficiária", valor: campanha.unidade_beneficiaria },
          { label: "Canal", valor: campanha.canal },
          { label: "Público-alvo", valor: campanha.publico_alvo },
          { label: "Objetivo", valor: campanha.objetivo },
          { label: "Orçamento aprovado", valor: Number(campanha.orcamento) > 0 ? formatKz(campanha.orcamento) : "" },
          { label: "Meta de alcance", valor: campanha.meta_alcance },
          { label: "Meta de leads", valor: campanha.meta_leads },
          { label: "Meta de amostras", valor: campanha.meta_amostras },
          { label: "Meta de encomendas", valor: campanha.meta_encomendas },
          { label: "Data de início", valor: dataStr(campanha.data_inicio) },
          { label: "Data de término", valor: dataStr(campanha.data_fim) },
          { label: "Estado", valor: (ESTADO[campanha.estado] || ESTADO.planeada).label },
          { label: "Responsável", valor: campanha.responsavel },
          { label: "Observações", valor: campanha.observacoes },
      ],
      secoesCampos: [
        {
          titulo: "Identificação da campanha",
          campos: [
            { label: "Código", valor: campanha.codigo },
            { label: "Designação", valor: campanha.nome },
            { label: "Tipo", valor: tipo(campanha.tipo) },
            { label: "Unidade beneficiária", valor: campanha.unidade_beneficiaria },
            { label: "Canal", valor: campanha.canal },
            { label: "Público-alvo", valor: campanha.publico_alvo },
            { label: "Data de início", valor: dataStr(campanha.data_inicio) },
            { label: "Data de término", valor: dataStr(campanha.data_fim) },
            { label: "Estado", valor: (ESTADO[campanha.estado] || ESTADO.planeada).label },
            { label: "Responsável", valor: campanha.responsavel },
          ],
        },
        {
          titulo: "Metas do mapa semanal",
          campos: [
            { label: "Orçamento aprovado", valor: Number(campanha.orcamento) > 0 ? formatKz(campanha.orcamento) : "" },
            { label: "Meta de alcance", valor: campanha.meta_alcance },
            { label: "Meta de leads", valor: campanha.meta_leads },
            { label: "Meta de amostras", valor: campanha.meta_amostras },
            { label: "Meta de encomendas", valor: campanha.meta_encomendas },
          ],
        },
        {
          titulo: "Objetivo e observações",
          campos: [
            { label: "Objetivo", valor: campanha.objetivo },
            { label: "Observações", valor: campanha.observacoes },
          ],
        },
      ],
    };
  };

  const exportarFicha = async (campanha) => {
    try {
      const org = (await buscarOrganizacao().catch(() => null)) || {};
      await gerarFichaMarketing({ org, ...fichaDe(campanha) });
      addToast("Ficha da campanha gerada em PDF", "success");
    } catch {
      addToast("Erro ao gerar o PDF", "error");
    }
  };

  const carregandoInicial = carregando && itens.length === 0;
  const vazio = !carregandoInicial && listaFiltrada.length === 0;

  return (
    <>
      <Indicadores rotulo="Indicadores de campanhas e divulgação" itens={indicadores} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {podeCriar && (
          <button type="button" onClick={abrirNovo} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Icon name="add" className="text-base" /> Nova Campanha
          </button>
        )}
      </div>

      <Ledger rotulo="Campanhas ledger">
        <FilterRow termo={termo} setTermo={setTermo} aoLimpar={() => setTermo("")} placeholder="Pesquisar por nome ou canal..." />
        {carregandoInicial ? (
          <div className="p-4"><CardSkeleton lines={6} /></div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Código</LedgerTh>
                  <LedgerTh>Nome</LedgerTh>
                  <LedgerTh>Tipo</LedgerTh>
                  <LedgerTh>Unidade</LedgerTh>
                  <LedgerTh>Canal</LedgerTh>
                  <LedgerTh>Período</LedgerTh>
                  <LedgerTh className="text-right">Orçamento (Kz)</LedgerTh>
                  <LedgerTh className="text-center">Estado</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {listaFiltrada.map((i) => {
                  const st = ESTADO[i.estado] || ESTADO.planeada;
                  const itens = [
                    { icone: "picture_as_pdf", rotulo: "PDF do registo", onClick: () => exportarFicha(i) },
                  ];
                  if (podeEditar) {
                    itens.push({ icone: "edit", rotulo: "Editar", onClick: () => abrirEditar(i) });
                    itens.push({ icone: "cancel", rotulo: "Anular", danger: true, onClick: () => setAnular({ open: true, item: i }) });
                  }
                  return (
                    <LedgerTr key={i.id} onClick={() => setDetalhe(i)}>
                      <LedgerTd className="whitespace-nowrap font-mono text-xs text-muted-foreground">{i.codigo || "—"}</LedgerTd>
                      <LedgerTd className="max-w-40"><span className="block truncate font-medium">{i.nome}</span></LedgerTd>
                      <LedgerTd className="text-muted-foreground">{i.tipo === "rede_social" ? "Rede Social" : i.tipo === "evento" ? "Evento" : "Campanha"}</LedgerTd>
                      <LedgerTd className="max-w-32 text-muted-foreground"><span className="block truncate">{i.unidade_beneficiaria || "—"}</span></LedgerTd>
                      <LedgerTd className="text-muted-foreground">{i.canal || "—"}</LedgerTd>
                      <LedgerTd className="whitespace-nowrap text-muted-foreground">{dataStr(i.data_inicio)} — {dataStr(i.data_fim)}</LedgerTd>
                      <LedgerTd className="tabular-nums text-right">{Number(i.orcamento || 0).toLocaleString("pt-AO")}</LedgerTd>
                      <LedgerTd className="text-center"><StatusBadge tom="neutral" className={st.badge}>{st.label}</StatusBadge></LedgerTd>
                      <LedgerTd><RowMenu ariaLabel="Ações da campanha" itens={itens} /></LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {vazio && (
              <LedgerEmpty icone="rocket_launch">
                {termo ? "Nenhuma campanha corresponde à pesquisa" : "Nenhuma campanha registada"}
              </LedgerEmpty>
            )}
          </>
        )}
      </Ledger>

      <CampanhaModal key={`camp-${modal.sessao}`} open={modal.open} onClose={() => setModal((s) => ({ ...s, open: false }))} campanha={modal.item} unidades={unidades} onConfirm={confirmar} />
      <ConfirmDialog open={anular.open} onClose={() => setAnular({ open: false, item: null })} onConfirm={confirmarAnular} loading={anulando} title="Anular campanha" description={anular.item ? `Tem a certeza que deseja anular a campanha "${anular.item.nome}"?` : ""} />
      <FichaModal
        open={Boolean(detalhe)}
        onClose={() => setDetalhe(null)}
        {...(detalhe ? fichaDe(detalhe) : {})}
        onPdf={() => {
          const registo = detalhe;
          setDetalhe(null);
          if (registo) exportarFicha(registo);
        }}
      />
    </>
  );
}