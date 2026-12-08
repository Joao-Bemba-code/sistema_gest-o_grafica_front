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
import { listarPublicacoes, listarLeads, listarCampanhas, criarPublicacao, atualizarPublicacao, anularPublicacao } from "@/services/marketing";
import { buscarOrganizacao } from "@/services/configuracoes";
import { formatKz } from "@/lib/pdfEstilo";
import { gerarFichaMarketing } from "@/lib/marketingPdf";
import { podeAtual } from "@/lib/permissoes";
import PublicacaoModal from "./PublicacaoModal";
import FichaModal from "./FichaModal";
import Indicadores from "./Indicadores";

const PLATAFORMA = {
  instagram: { label: "Instagram", icon: "share" },
  facebook: { label: "Facebook", icon: "share" },
  linkedin: { label: "LinkedIn", icon: "share" },
  tiktok: { label: "TikTok", icon: "share" },
  x: { label: "X", icon: "share" },
  outro: { label: "Outro", icon: "share" },
};
const ESTADO = {
  agendada: { label: "Agendada", badge: "border-transparent bg-info/15 text-info-ink" },
  publicada: { label: "Publicada", badge: "border-transparent bg-success/15 text-success-ink" },
  cancelada: { label: "Cancelada", badge: "border-transparent bg-error/15 text-error-ink" },
};

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

// Indicadores da aba: contagens e alcance das publicações registadas,
// cruzados com os leads que cada publicação gerou.
function calcularIndicadores(itens, leads, carregando) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const mes = hoje.getMonth();
  const ano = hoje.getFullYear();

  const publicadas = itens.filter((i) => i.estado === "publicada");
  const agendadas = itens.filter((i) => i.estado === "agendada");
  const canceladas = itens.filter((i) => i.estado === "cancelada");
  const plataformas = new Set(itens.map((i) => i.plataforma).filter(Boolean));

  // Só as publicações com alcance medido entram na soma e na média.
  const comAlcance = publicadas.filter((i) => Number(i.alcance) > 0);
  const alcanceTotal = comAlcance.reduce((s, i) => s + Number(i.alcance), 0);
  const alcanceMedio = comAlcance.length ? alcanceTotal / comAlcance.length : null;

  // Meta: soma do alcance pretendido nas publicações que o definiram.
  const metaTotal = publicadas.reduce((s, i) => s + (Number(i.alcance_meta) || 0), 0);
  const cumprimento = metaTotal > 0 ? (alcanceTotal / metaTotal) * 100 : null;

  const leadsPublicacoes = leads.filter((l) => l.publicacao_id);
  const publicacoesComLeads = new Set(leadsPublicacoes.map((l) => l.publicacao_id)).size;

  const publicadasMes = publicadas.filter((i) => {
    const d = new Date(i.data_publicacao);
    return !isNaN(d.getTime()) && d.getMonth() === mes && d.getFullYear() === ano;
  }).length;

  const n = (valor) => (carregando ? "—" : String(valor));

  return [
    {
      chave: "registadas",
      icon: "share",
      label: "Publicações registadas",
      value: n(itens.length),
      unit: "publicações",
      badge: `${plataformas.size} plataformas · ${agendadas.length} agendadas`,
    },
    {
      chave: "publicadas",
      icon: "task_alt",
      label: "Publicadas",
      value: n(publicadas.length),
      unit: "publicações",
      badge: `${publicadasMes} este mês · ${canceladas.length} canceladas`,
    },
    {
      chave: "alcance",
      icon: "visibility",
      label: "Alcance total",
      value: carregando ? "—" : alcanceTotal.toLocaleString("pt-AO"),
      unit: "pessoas",
      badge: cumprimento !== null
        ? `${Math.round(cumprimento)}% da meta de ${metaTotal.toLocaleString("pt-AO")}`
        : alcanceMedio === null
          ? "Sem alcance medido nas publicações"
          : `Média de ${Math.round(alcanceMedio).toLocaleString("pt-AO")} por publicação`,
      barPct: cumprimento === null ? undefined : Math.min(100, Math.round(cumprimento)),
    },
    {
      chave: "leads",
      icon: "person_search",
      label: "Leads das publicações",
      value: n(leadsPublicacoes.length),
      unit: "leads",
      badge: leadsPublicacoes.length
        ? `${publicacoesComLeads} de ${itens.length} publicações com leads`
        : "Sem leads ligados a publicações",
    },
  ];
}

export default function RedesSociaisTab() {
  const { addToast } = useToast();
  const [itens, setItens] = useState([]);
  const [leads, setLeads] = useState([]);
  const [campanhas, setCampanhas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [modal, setModal] = useState({ open: false, item: null, sessao: 0 });
  const [anular, setAnular] = useState({ open: false, item: null });
  const [anulando, setAnulando] = useState(false);
  const [detalhe, setDetalhe] = useState(null);

  const podeCriar = podeAtual("marketing", "criar");
  const podeEditar = podeAtual("marketing", "editar");

  const recarregar = useCallback(async () => {
    const [r, l, c] = await Promise.all([
      listarPublicacoes().catch(() => []),
      listarLeads().catch(() => []),
      listarCampanhas().catch(() => []),
    ]);
    setItens(Array.isArray(r) ? r : []);
    setLeads(Array.isArray(l) ? l : []);
    setCampanhas(Array.isArray(c) ? c : []);
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => { await recarregar(); if (activo) setCarregando(false); })();
    return () => { activo = false; };
  }, [recarregar]);

  const listaFiltrada = useMemo(() => {
    const t = termo.trim().toLowerCase();
    if (!t) return itens;
    return itens.filter((i) => `${i.conteudo} ${i.plataforma}`.toLowerCase().includes(t));
  }, [itens, termo]);

  const indicadores = useMemo(() => calcularIndicadores(itens, leads, carregando), [itens, leads, carregando]);

  // Ficha do registo: alimenta o painel de detalhes e o PDF individual.
  const fichaDe = (pub) => {
    const campanha = campanhas.find((c) => c.id === pub.campanha_id);
    const meta = Number(pub.alcance_meta) || 0;
    const alcance = Number(pub.alcance) || 0;
    const nLeads = leads.filter((l) => l.publicacao_id === pub.id).length;
    return {
      titulo: `Ficha de Publicação — ${pub.codigo || ""}`,
      campos: [
          { label: "Código da peça", valor: pub.codigo },
          { label: "Plataforma", valor: (PLATAFORMA[pub.plataforma] || PLATAFORMA.outro).label },
          { label: "Campanha associada", valor: campanha ? `${campanha.codigo ? `${campanha.codigo} — ` : ""}${campanha.nome}` : "" },
          { label: "Estado", valor: (ESTADO[pub.estado] || ESTADO.agendada).label },
          { label: "Data programada", valor: dataStr(pub.data_publicacao) },
          { label: "Hora", valor: pub.hora_publicacao },
          { label: "Alcance pretendido", valor: meta > 0 ? meta.toLocaleString("pt-AO") : "" },
          { label: "Alcance alcançado", valor: alcance > 0 ? alcance.toLocaleString("pt-AO") : "" },
          { label: "Cumprimento da meta", valor: meta > 0 ? `${Math.round((alcance / meta) * 100)}%` : "" },
          { label: "Verba paga", valor: Number(pub.verba_paga) > 0 ? formatKz(pub.verba_paga) : "" },
          { label: "Ordem de pagamento", valor: pub.ordem_pagamento },
          { label: "Aprovado por", valor: pub.aprovado_por },
          { label: "Responsável pela execução", valor: pub.responsavel },
          { label: "Leads gerados", valor: nLeads },
          { label: "Conteúdo / legenda oficial", valor: pub.conteudo },
          { label: "Chamada para ação (CTA)", valor: pub.cta },
          { label: "Checklist antes de publicar", valor: pub.checklist },
          { label: "Observações", valor: pub.observacoes },
      ],
      secoesCampos: [
        {
          titulo: "Identificação da publicação",
          campos: [
            { label: "Código da peça", valor: pub.codigo },
            { label: "Plataforma", valor: (PLATAFORMA[pub.plataforma] || PLATAFORMA.outro).label },
            { label: "Campanha associada", valor: campanha ? `${campanha.codigo ? `${campanha.codigo} — ` : ""}${campanha.nome}` : "" },
            { label: "Estado", valor: (ESTADO[pub.estado] || ESTADO.agendada).label },
            { label: "Data programada", valor: dataStr(pub.data_publicacao) },
            { label: "Hora", valor: pub.hora_publicacao },
            { label: "Responsável pela execução", valor: pub.responsavel },
            { label: "Aprovado por", valor: pub.aprovado_por },
          ],
        },
        {
          titulo: "Alcance e tráfego pago",
          campos: [
            { label: "Alcance pretendido", valor: meta > 0 ? meta.toLocaleString("pt-AO") : "" },
            { label: "Alcance alcançado", valor: alcance > 0 ? alcance.toLocaleString("pt-AO") : "" },
            { label: "Cumprimento da meta", valor: meta > 0 ? `${Math.round((alcance / meta) * 100)}%` : "" },
            { label: "Verba paga", valor: Number(pub.verba_paga) > 0 ? formatKz(pub.verba_paga) : "" },
            { label: "Ordem de pagamento", valor: pub.ordem_pagamento },
            { label: "Leads gerados", valor: nLeads },
          ],
        },
        {
          titulo: "Conteúdo e checklist",
          campos: [
            { label: "Conteúdo / legenda oficial", valor: pub.conteudo },
            { label: "Chamada para ação (CTA)", valor: pub.cta },
            { label: "Checklist antes de publicar", valor: pub.checklist },
            { label: "Observações", valor: pub.observacoes },
          ],
        },
      ],
    };
  };

  const exportarFicha = async (pub) => {
    try {
      const org = (await buscarOrganizacao().catch(() => null)) || {};
      await gerarFichaMarketing({ org, ...fichaDe(pub) });
      addToast("Ficha da publicação gerada em PDF", "success");
    } catch {
      addToast("Erro ao gerar o PDF", "error");
    }
  };

  const abrirNovo = () => setModal((s) => ({ open: true, item: null, sessao: s.sessao + 1 }));
  const abrirEditar = (item) => setModal((s) => ({ open: true, item, sessao: s.sessao + 1 }));

  const confirmar = async (dados) => {
    try {
      if (modal.item) await atualizarPublicacao(modal.item.id, dados);
      else await criarPublicacao(dados);
      await recarregar();
      addToast(modal.item ? "Publicação actualizada" : "Publicação registada", "success");
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao guardar publicação", "error");
      return false;
    }
  };

  const confirmarAnular = async () => {
    if (!anular.item) return;
    setAnulando(true);
    try {
      await anularPublicacao(anular.item.id, "Anulado pelo utilizador");
      await recarregar();
      addToast("Publicação anulada", "success");
      setAnular({ open: false, item: null });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao anular publicação", "error");
    } finally {
      setAnulando(false);
    }
  };

  const carregandoInicial = carregando && itens.length === 0;
  const vazio = !carregandoInicial && listaFiltrada.length === 0;

  return (
    <>
      <Indicadores rotulo="Indicadores de redes sociais" itens={indicadores} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {podeCriar && (
          <button type="button" onClick={abrirNovo} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Icon name="add" className="text-base" /> Nova Publicação
          </button>
        )}
      </div>

      <Ledger rotulo="Redes sociais ledger">
        <FilterRow termo={termo} setTermo={setTermo} aoLimpar={() => setTermo("")} placeholder="Pesquisar por conteúdo ou plataforma..." />
        {carregandoInicial ? (
          <div className="p-4"><CardSkeleton lines={6} /></div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Código</LedgerTh>
                  <LedgerTh>Plataforma</LedgerTh>
                  <LedgerTh>Conteúdo</LedgerTh>
                  <LedgerTh>Data</LedgerTh>
                  <LedgerTh>Hora</LedgerTh>
                  <LedgerTh className="text-center">Estado</LedgerTh>
                  <LedgerTh className="text-center">Alcance / Meta</LedgerTh>
                  <LedgerTh className="text-center">Leads</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {listaFiltrada.map((i) => {
                  const st = ESTADO[i.estado] || ESTADO.agendada;
                  const pf = PLATAFORMA[i.plataforma] || PLATAFORMA.outro;
                  const nLeads = leads.filter((l) => l.publicacao_id === i.id).length;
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
                      <LedgerTd className="whitespace-nowrap"><Icon name={pf.icon} className="mr-1.5 text-sm align-[-2px] text-muted-foreground" />{pf.label}</LedgerTd>
                      <LedgerTd className="max-w-60"><span className="block truncate text-muted-foreground">{i.conteudo}</span></LedgerTd>
                      <LedgerTd className="whitespace-nowrap text-muted-foreground">{dataStr(i.data_publicacao)}</LedgerTd>
                      <LedgerTd className="text-muted-foreground">{i.hora_publicacao || "—"}</LedgerTd>
                      <LedgerTd className="text-center"><StatusBadge tom="neutral" className={st.badge}>{st.label}</StatusBadge></LedgerTd>
                      <LedgerTd className="text-center whitespace-nowrap text-muted-foreground">
                        {Number(i.alcance) > 0 ? Number(i.alcance).toLocaleString("pt-AO") : "—"}
                        {Number(i.alcance_meta) > 0 && (
                          <span className="text-muted-foreground/70"> / {Number(i.alcance_meta).toLocaleString("pt-AO")}</span>
                        )}
                      </LedgerTd>
                      <LedgerTd className="text-center text-muted-foreground">{nLeads || "—"}</LedgerTd>
                      <LedgerTd><RowMenu ariaLabel="Ações da publicação" itens={itens} /></LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {vazio && (
              <LedgerEmpty icone="share">
                {termo ? "Nenhuma publicação corresponde à pesquisa" : "Nenhuma publicação registada"}
              </LedgerEmpty>
            )}
          </>
        )}
      </Ledger>

      <PublicacaoModal key={`pub-${modal.sessao}`} open={modal.open} onClose={() => setModal((s) => ({ ...s, open: false }))} publicacao={modal.item} campanhas={campanhas} onConfirm={confirmar} />
      <ConfirmDialog open={anular.open} onClose={() => setAnular({ open: false, item: null })} onConfirm={confirmarAnular} loading={anulando} title="Anular publicação" description={anular.item ? `Tem a certeza que deseja anular esta publicação de ${anular.item.plataforma}?` : ""} />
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