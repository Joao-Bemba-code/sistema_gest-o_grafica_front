"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "@/components/Icon";
import RowMenu from "@/components/ui/RowMenu";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CardSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { listarPublicacoes, listarLeads, listarCampanhas, criarPublicacao, atualizarPublicacao, anularPublicacao, sincronizarEstatisticas } from "@/services/marketing";
import { buscarOrganizacao } from "@/services/configuracoes";
import { formatKz } from "@/lib/pdfEstilo";
import { gerarFichaMarketing } from "@/lib/marketingPdf";
import { podeAtual } from "@/lib/permissoes";
import PublicacaoModal from "./PublicacaoModal";
import FichaModal from "./FichaModal";

const PLATAFORMA = {
  instagram: { label: "Instagram", icon: "photo_camera" },
  facebook: { label: "Facebook", icon: "thumb_up" },
  linkedin: { label: "LinkedIn", icon: "work" },
  tiktok: { label: "TikTok", icon: "music_note" },
  x: { label: "X", icon: "tag" },
  outro: { label: "Outro", icon: "public" },
};
const ESTADO = {
  agendada: { label: "Agendada", badge: "bg-muted text-muted-foreground" },
  publicada: { label: "Concluído", badge: "bg-success/15 text-success-ink" },
  cancelada: { label: "Cancelada", badge: "bg-error/15 text-error-ink" },
};
const PERIODOS = [
  { valor: "tudo", label: "Todo o período" },
  { valor: "7", label: "Últimos 7 dias" },
  { valor: "30", label: "Últimos 30 dias" },
  { valor: "365", label: "Últimos 12 meses" },
];

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

function dataCurta(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-PT", { day: "numeric", month: "short" });
}

export default function RedesSociaisTab() {
  const { addToast } = useToast();
  const [itens, setItens] = useState([]);
  const [leads, setLeads] = useState([]);
  const [campanhas, setCampanhas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [filtroPlataforma, setFiltroPlataforma] = useState("todos");
  const [periodo, setPeriodo] = useState("tudo");
  const [modal, setModal] = useState({ open: false, item: null, sessao: 0 });
  const [anular, setAnular] = useState({ open: false, item: null });
  const [anulando, setAnulando] = useState(false);
  const [detalhe, setDetalhe] = useState(null);
  const [agoraMs, setAgoraMs] = useState(0);
  const [sincronizandoId, setSincronizandoId] = useState(null);
  const [mostrarAnuladas, setMostrarAnuladas] = useState(false);

  const podeCriar = podeAtual("marketing", "criar");
  const podeEditar = podeAtual("marketing", "editar");

  // Busca todas as publicações da organização (por omissão a API esconde as
  // anuladas). Qualquer 403/500/timeout é mostrado ao utilizador em vez de
  // deixar a tabela vazia sem explicação.
  const recarregar = useCallback(async () => {
    const params = mostrarAnuladas ? { incluir_anulados: "1" } : undefined;
    const [r, l, c] = await Promise.allSettled([
      listarPublicacoes(params),
      listarLeads(),
      listarCampanhas(),
    ]);
    if (r.status === "fulfilled") setItens(Array.isArray(r.value) ? r.value : []);
    else addToast(r.reason?.response?.data?.erro || "Erro ao carregar as publicações", "error");
    setLeads(Array.isArray(l.value) ? l.value : []);
    setCampanhas(Array.isArray(c.value) ? c.value : []);
  }, [addToast, mostrarAnuladas]);

  useEffect(() => {
    let activo = true;
    (async () => {
      await recarregar();
      if (activo) {
        setAgoraMs(Date.now());
        setCarregando(false);
      }
    })();
    return () => { activo = false; };
  }, [recarregar]);

  const listaFiltrada = useMemo(() => {
    const t = termo.trim().toLowerCase();
    return itens.filter((i) => {
      if (t && !`${i.conteudo || ""} ${i.plataforma || ""} ${i.codigo || ""}`.toLowerCase().includes(t)) return false;
      if (filtroEstado !== "todos" && i.estado !== filtroEstado) return false;
      if (filtroPlataforma !== "todos" && i.plataforma !== filtroPlataforma) return false;
      if (periodo !== "tudo" && agoraMs > 0) {
        const d = new Date(i.data_publicacao);
        if (isNaN(d.getTime())) return false;
        if (agoraMs - d.getTime() > Number(periodo) * 24 * 3600 * 1000) return false;
      }
      return true;
    });
  }, [itens, termo, filtroEstado, filtroPlataforma, periodo, agoraMs]);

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
        { label: "Visualizações", valor: pub.visualizacoes != null ? Number(pub.visualizacoes).toLocaleString("pt-AO") : "" },
        { label: "Visualizadores", valor: pub.visualizadores != null ? Number(pub.visualizadores).toLocaleString("pt-AO") : "" },
        { label: "Gostos", valor: pub.gostos != null ? Number(pub.gostos).toLocaleString("pt-AO") : "" },
        { label: "Comentários", valor: pub.comentarios != null ? Number(pub.comentarios).toLocaleString("pt-AO") : "" },
        { label: "Partilhas", valor: pub.partilhas != null ? Number(pub.partilhas).toLocaleString("pt-AO") : "" },
        { label: "Link da publicação", valor: pub.link },
        { label: "Estatísticas lidas em", valor: pub.estatisticas_em ? new Date(pub.estatisticas_em).toLocaleString("pt-AO") : "" },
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
            { label: "Visualizações", valor: pub.visualizacoes != null ? Number(pub.visualizacoes).toLocaleString("pt-AO") : "" },
            { label: "Visualizadores", valor: pub.visualizadores != null ? Number(pub.visualizadores).toLocaleString("pt-AO") : "" },
            { label: "Gostos", valor: pub.gostos != null ? Number(pub.gostos).toLocaleString("pt-AO") : "" },
            { label: "Comentários", valor: pub.comentarios != null ? Number(pub.comentarios).toLocaleString("pt-AO") : "" },
            { label: "Partilhas", valor: pub.partilhas != null ? Number(pub.partilhas).toLocaleString("pt-AO") : "" },
            { label: "Link da publicação", valor: pub.link },
            { label: "Estatísticas lidas em", valor: pub.estatisticas_em ? new Date(pub.estatisticas_em).toLocaleString("pt-AO") : "" },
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

  const atualizarEstatisticas = async (pub) => {
    setSincronizandoId(pub.id);
    try {
      await sincronizarEstatisticas(pub.id);
      await recarregar();
      addToast("Estatísticas actualizadas", "success");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao obter estatísticas da publicação", "error");
    } finally {
      setSincronizandoId(null);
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
  const selectCls = "h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground outline-none";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Publicações</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Configuração e gestão das publicações promovidas nas redes sociais.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {podeCriar && (
            <button type="button" onClick={abrirNovo} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
              <Icon name="add" className="text-base" /> Criar publicação
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-base text-muted-foreground" />
            <input
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Pesquisa"
              className="h-8 w-full rounded-lg border border-border bg-background pl-8 pr-2.5 text-xs text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
          <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)} className={selectCls} aria-label="Filtrar por estado">
            <option value="todos">Filtrar: todos</option>
            <option value="publicada">Concluído</option>
            <option value="agendada">Agendada</option>
            <option value="cancelada">Cancelada</option>
          </select>
          <select value={filtroPlataforma} onChange={(e) => setFiltroPlataforma(e.target.value)} className={selectCls} aria-label="Filtrar por plataforma">
            <option value="todos">Todas as plataformas</option>
            {Object.entries(PLATAFORMA).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={mostrarAnuladas}
              onChange={(e) => setMostrarAnuladas(e.target.checked)}
              className="h-3.5 w-3.5 accent-primary"
            />
            Mostrar anuladas
          </label>
          {(termo || filtroEstado !== "todos" || filtroPlataforma !== "todos" || periodo !== "tudo") && (
            <button
              type="button"
              onClick={() => { setTermo(""); setFiltroEstado("todos"); setFiltroPlataforma("todos"); setPeriodo("tudo"); }}
              className="text-xs font-medium text-primary hover:underline"
            >
              Apagar
            </button>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            <Icon name="calendar_month" className="text-base text-muted-foreground" />
            <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} className={selectCls} aria-label="Período">
              {PERIODOS.map((p) => (
                <option key={p.valor} value={p.valor}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5">Publicações</th>
                <th className="w-28 px-3 py-2.5 text-center">Apresentação</th>
                <th className="w-24 px-3 py-2.5 text-right">Visualizações</th>
                <th className="w-24 px-3 py-2.5 text-right">Visualizadores</th>
                <th className="w-20 px-3 py-2.5 text-right">Gostos</th>
                <th className="w-24 px-3 py-2.5 text-right">Comentários</th>
                <th className="w-24 px-3 py-2.5 text-right">Resultados</th>
                <th className="w-32 px-3 py-2.5 text-right">Montante gasto</th>
                <th className="w-10 px-2 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {carregandoInicial ? (
                <tr>
                  <td colSpan={9} className="p-4"><CardSkeleton lines={6} /></td>
                </tr>
              ) : listaFiltrada.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    <Icon name="share" className="mb-1 block text-2xl" />
                    {itens.length === 0 ? "Nenhuma publicação registada" : "Nenhuma publicação corresponde aos filtros"}
                  </td>
                </tr>
              ) : (
                listaFiltrada.map((i) => {
                  const st = ESTADO[i.estado] || ESTADO.agendada;
                  const pf = PLATAFORMA[i.plataforma] || PLATAFORMA.outro;
                  const nLeads = leads.filter((l) => l.publicacao_id === i.id).length;
                  const visualizacoes = i.visualizacoes != null ? Number(i.visualizacoes) || 0 : Number(i.alcance) || 0;
                  const visualizadores = i.visualizadores != null ? Number(i.visualizadores) || 0 : 0;
                  const gostos = i.gostos != null ? Number(i.gostos) || 0 : 0;
                  const comentarios = i.comentarios != null ? Number(i.comentarios) || 0 : 0;
                  const gasto = Number(i.verba_paga) || 0;
                  const menu = [
                    { icone: "picture_as_pdf", rotulo: "PDF do registo", onClick: () => exportarFicha(i) },
                  ];
                  if (podeEditar) {
                    menu.push({
                      icone: "sync",
                      rotulo: sincronizandoId === i.id ? "A atualizar..." : "Atualizar estatísticas",
                      onClick: () => atualizarEstatisticas(i),
                    });
                  }
                  if (podeEditar) {
                    menu.push({ icone: "edit", rotulo: "Editar", onClick: () => abrirEditar(i) });
                    menu.push({ icone: "cancel", rotulo: "Anular", danger: true, onClick: () => setAnular({ open: true, item: i }) });
                  }
                  return (
                    <tr key={i.id} className="border-b border-border/70 align-middle transition-colors last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => setDetalhe(i)}
                                                        className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted text-muted-foreground"
                            aria-label="Ver publicação"
                          >
                            {i.imagem ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={i.imagem} alt={i.codigo || "Imagem da publicação"} className="h-full w-full object-cover" />
                            ) : (
                              <Icon name={pf.icon} className="text-xl" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-muted-foreground">Publicação do {pf.label} promovida</p>
                            <button type="button" onClick={() => setDetalhe(i)} className="block max-w-[320px] truncate text-left text-sm font-semibold text-foreground hover:underline">
                              {i.codigo ? `${i.codigo} · ` : ""}{dataCurta(i.data_publicacao)} · {i.hora_publicacao || "—"}
                            </button>
                            <p className="mt-0.5 line-clamp-1 max-w-[320px] text-xs text-muted-foreground">{i.conteudo || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.badge}`}>{st.label}</span>
                        {i.anulado && (
                          <span className="mt-1 inline-flex items-center rounded-full bg-error/15 px-2.5 py-0.5 text-[11px] font-semibold text-error-ink">
                            Anulada
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right text-sm font-semibold tabular-nums text-foreground">
                        {visualizacoes > 0 ? visualizacoes.toLocaleString("pt-AO") : "—"}
                        {Number(i.alcance_meta) > 0 && (
                          <span className="block text-[10px] font-normal text-muted-foreground">meta {Number(i.alcance_meta).toLocaleString("pt-AO")}</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right text-sm tabular-nums text-muted-foreground">
                        {visualizadores > 0 ? visualizadores.toLocaleString("pt-AO") : "—"}
                      </td>
                      <td className="px-3 py-3 text-right text-sm font-semibold tabular-nums text-foreground">
                        {gostos > 0 ? gostos.toLocaleString("pt-AO") : "—"}
                      </td>
                      <td className="px-3 py-3 text-right text-sm font-semibold tabular-nums text-foreground">
                        {comentarios > 0 ? comentarios.toLocaleString("pt-AO") : "—"}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span className="text-sm font-semibold tabular-nums text-foreground">{nLeads || "—"}</span>
                        {nLeads > 0 && <span className="block text-[10px] text-muted-foreground">leads</span>}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span className="text-sm font-semibold tabular-nums text-foreground">{gasto > 0 ? formatKz(gasto) : "—"}</span>
                        {gasto > 0 && <span className="block text-[10px] text-muted-foreground">gasto</span>}
                      </td>
                      <td className="px-2 py-3">
                        <RowMenu ariaLabel="Ações da publicação" itens={menu} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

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
    </div>
  );
}
