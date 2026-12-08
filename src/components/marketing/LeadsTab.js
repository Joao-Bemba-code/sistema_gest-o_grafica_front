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
import { listarLeads, listarPublicacoes, criarLead, atualizarLead, anularLead } from "@/services/marketing";
import { listarUnidadesNegocio } from "@/services/unidadesNegocio";
import { buscarOrganizacao } from "@/services/configuracoes";
import { formatKz } from "@/lib/pdfEstilo";
import { gerarFichaMarketing } from "@/lib/marketingPdf";
import { podeAtual } from "@/lib/permissoes";
import LeadModal from "./LeadModal";
import FichaModal from "./FichaModal";
import Indicadores from "./Indicadores";

const HORA = 60 * 60 * 1000;

function fmtDuracao(ms) {
  if (ms === null || ms === undefined || isNaN(ms) || ms < 0) return "—";
  const minutos = Math.round(ms / 60000);
  return `${String(Math.floor(minutos / 60)).padStart(2, "0")}h ${String(minutos % 60).padStart(2, "0")}m`;
}

// Início da contagem do SLA: o prazo é calculado 24h após o registo.
function inicioLead(lead) {
  const prazo = lead.prazo_sla ? new Date(lead.prazo_sla) : null;
  return prazo && !isNaN(prazo.getTime()) ? new Date(prazo.getTime() - 24 * HORA) : null;
}

// Indicadores calculados a partir dos leads registados.
function calcularIndicadores(leads, carregando) {
  const agora = new Date();
  const activos = leads.filter((l) => ["novo", "contactado", "qualificado"].includes(l.estado));

  const contactados = leads.filter((l) => l.data_contacto);
  const dentro = contactados.filter((l) => {
    const contacto = new Date(l.data_contacto);
    const prazo = new Date(l.prazo_sla);
    return !isNaN(contacto.getTime()) && !isNaN(prazo.getTime()) && contacto <= prazo;
  });
  const pct = contactados.length ? (dentro.length / contactados.length) * 100 : null;

  const respostas = contactados
    .map((l) => {
      const inicio = inicioLead(l);
      const contacto = new Date(l.data_contacto);
      return inicio && !isNaN(contacto.getTime()) ? contacto - inicio : null;
    })
    .filter((v) => v !== null && v >= 0);
  const media = respostas.length ? respostas.reduce((s, v) => s + v, 0) / respostas.length : null;

  const alerta = activos
    .filter((l) => !l.data_contacto)
    .map((l) => {
      const inicio = inicioLead(l);
      return { decorrido: inicio ? agora - inicio : 0 };
    })
    .filter((a) => a.decorrido > 18 * HORA)
    .sort((a, b) => b.decorrido - a.decorrido);

  const qualificados = leads.filter((l) => l.estado === "qualificado");
  const n = (v) => (carregando ? "—" : String(v));

  return [
    {
      chave: "triagem",
      icon: "person_search",
      label: "Leads em triagem",
      value: n(activos.length),
      unit: "activos",
      badge: `Tempo médio de resposta: ${carregando ? "—" : fmtDuracao(media)}`,
    },
    {
      chave: "sla",
      icon: "task_alt",
      label: "Cumprimento SLA ≤ 24h",
      value: carregando || pct === null ? "—" : `${pct.toFixed(1).replace(".", ",")}%`,
      badge: contactados.length ? `${dentro.length} de ${contactados.length} dentro do prazo · meta ≥ 95%` : "Sem contactos registados · meta ≥ 95%",
      barPct: pct === null ? undefined : pct,
      tone: pct !== null && pct < 95 ? "alert" : "neutral",
    },
    {
      chave: "alerta",
      icon: "hourglass_top",
      label: "Em alerta (> 18h)",
      value: n(alerta.length),
      unit: alerta.length === 1 ? "lead" : "leads",
      badge: alerta.length ? `Mais antigo: ${fmtDuracao(alerta[0].decorrido)} decorridas sem contacto` : "Sem leads em alerta",
      tone: alerta.length ? "alert" : "neutral",
    },
    {
      chave: "handoff",
      icon: "swap_horiz",
      label: "Transferidos (handoff)",
      value: n(qualificados.length),
      unit: qualificados.length === 1 ? "lead" : "leads",
      badge: "Qualificados, encaminhados para o comercial",
    },
  ];
}

const ESTADO_LEAD = {
  novo: { label: "Novo", badge: "border-transparent bg-info/15 text-info-ink" },
  contactado: { label: "Contactado", badge: "border-transparent bg-warning/15 text-warning-ink" },
  qualificado: { label: "Qualificado", badge: "border-transparent bg-primary/15 text-primary" },
  convertido: { label: "Convertido", badge: "border-transparent bg-success/15 text-success-ink" },
  perdido: { label: "Perdido", badge: "border-transparent bg-muted text-muted-foreground" },
};

const PLATAFORMAS = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  x: "X",
  outro: "Outro",
};

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

// SLA ≤ 24h: dentro do prazo se contactado a tempo ou ainda em aberto.
function slaInfo(lead) {
  if (!lead.prazo_sla) return { dentro: true, texto: "—" };
  const prazo = new Date(lead.prazo_sla);
  const agora = new Date();
  if (lead.data_contacto) {
    const contacto = new Date(lead.data_contacto);
    return { dentro: contacto <= prazo, texto: dataStr(lead.data_contacto) };
  }
  if (lead.estado === "convertido" || lead.estado === "perdido") {
    return { dentro: true, texto: "—" };
  }
  return { dentro: agora <= prazo, texto: `vence ${dataStr(lead.prazo_sla)}` };
}

export default function LeadsTab() {
  const { addToast } = useToast();
  const [leads, setLeads] = useState([]);
  const [publicacoes, setPublicacoes] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [modal, setModal] = useState({ open: false, lead: null, sessao: 0 });
  const [anular, setAnular] = useState({ open: false, lead: null });
  const [anulando, setAnulando] = useState(false);
  const [detalhe, setDetalhe] = useState(null);

  const podeCriar = podeAtual("marketing", "criar");
  const podeEditar = podeAtual("marketing", "editar");

  const recarregar = useCallback(async () => {
    const [r, p, u] = await Promise.all([
      listarLeads().catch(() => []),
      listarPublicacoes().catch(() => []),
      listarUnidadesNegocio().catch(() => []),
    ]);
    setLeads(Array.isArray(r) ? r : []);
    setPublicacoes(Array.isArray(p) ? p : []);
    setUnidades(Array.isArray(u) ? u : []);
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => {
      await recarregar();
      if (activo) setCarregando(false);
    })();
    return () => { activo = false; };
  }, [recarregar]);

  const listaFiltrada = useMemo(() => {
    const t = termo.trim().toLowerCase();
    if (!t) return leads;
    return leads.filter((l) => `${l.nome} ${l.empresa || ""} ${l.email || ""}`.toLowerCase().includes(t));
  }, [leads, termo]);

  const abrirNovo = () => setModal((s) => ({ open: true, lead: null, sessao: s.sessao + 1 }));
  const abrirEditar = (lead) => setModal((s) => ({ open: true, lead, sessao: s.sessao + 1 }));

  const confirmar = async (dados) => {
    try {
      const res = modal.lead ? await atualizarLead(modal.lead.id, dados) : await criarLead(dados);
      await recarregar();
      if (dados.estado === "convertido" && res && res.cliente_id) {
        addToast("Lead convertido em cliente na área Comercial", "success");
      } else {
        addToast(modal.lead ? "Lead actualizado" : "Lead registado", "success");
      }
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao guardar lead", "error");
      return false;
    }
  };

  const confirmarAnular = async () => {
    if (!anular.lead) return;
    setAnulando(true);
    try {
      await anularLead(anular.lead.id, "Anulado pelo utilizador");
      await recarregar();
      addToast("Lead anulado", "success");
      setAnular({ open: false, lead: null });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao anular lead", "error");
    } finally {
      setAnulando(false);
    }
  };

  const indicadores = useMemo(() => calcularIndicadores(leads, carregando), [leads, carregando]);

  // Ficha do registo: alimenta o painel de detalhes e o PDF individual.
  const fichaDe = (lead) => {
    const pub = publicacoes.find((p) => p.id === lead.publicacao_id);
    const CREDITO = { regular: "Regular", alerta: "Alerta (>120d)", bloqueado: "Bloqueado (>150d)" };
    const TRIAGEM = { qualificado: "Qualificado", nutricao: "Em nutrição", descartado: "Descartado" };
    return {
      titulo: `Ficha de Lead — ${lead.codigo || lead.nome || ""}`,
      campos: [
          { label: "Código", valor: lead.codigo },
          { label: "Nome do lead", valor: lead.nome },
          { label: "Entidade / empresa", valor: lead.empresa },
          { label: "NIF da entidade", valor: lead.nif },
          { label: "Tipo de cliente", valor: lead.tipo_cliente },
          { label: "Telefone", valor: lead.telefone },
          { label: "Email", valor: lead.email },
          { label: "Ponto focal / decisor", valor: lead.ponto_focal },
          { label: "Cargo", valor: lead.cargo },
          { label: "Departamento", valor: lead.departamento },
          { label: "Canal de origem", valor: lead.canal },
          { label: "Origem", valor: lead.origem },
          {
            label: "Publicação de origem",
            valor: pub ? `${PLATAFORMAS[pub.plataforma] || "Outro"} · ${dataStr(pub.data_publicacao)}` : "",
          },
          { label: "Unidade de negócio executora", valor: lead.interesse },
          { label: "Valor estimado", valor: Number(lead.valor_estimado) > 0 ? formatKz(lead.valor_estimado) : "" },
          { label: "Consulta prévia de crédito", valor: CREDITO[lead.consulta_credito] || "" },
          { label: "Modalidade de pagamento", valor: lead.modalidade_pagamento },
          { label: "Amostra solicitada", valor: lead.amostra_solicitada ? "Sim" : "Não" },
          { label: "Descrição do pedido", valor: lead.descricao_pedido },
          { label: "Resultado da triagem", valor: TRIAGEM[lead.resultado_triagem] || "Ainda não triado" },
          { label: "Gestor comercial", valor: lead.gestor_comercial },
          { label: "Código gerado no comercial", valor: lead.codigo_gerado },
          { label: "Estado", valor: (ESTADO_LEAD[lead.estado] || ESTADO_LEAD.novo).label },
          { label: "Responsável", valor: lead.responsavel },
          { label: "Data de registo", valor: dataStr(lead.data_registo) },
          { label: "Prazo SLA", valor: dataStr(lead.prazo_sla) },
          { label: "Data de contacto", valor: dataStr(lead.data_contacto) },
          { label: "Cliente associado", valor: lead.cliente_id ? `#${lead.cliente_id}` : "" },
          { label: "Notas", valor: lead.notas },
      ],
      secoesCampos: [
        {
          titulo: "Identificação do lead e origem da captação",
          campos: [
            { label: "Código", valor: lead.codigo },
            { label: "Nome do lead", valor: lead.nome },
            { label: "Entidade / empresa", valor: lead.empresa },
            { label: "NIF da entidade", valor: lead.nif },
            { label: "Tipo de cliente", valor: lead.tipo_cliente },
            { label: "Telefone", valor: lead.telefone },
            { label: "Email", valor: lead.email },
            { label: "Ponto focal / decisor", valor: lead.ponto_focal },
            { label: "Cargo", valor: lead.cargo },
            { label: "Departamento", valor: lead.departamento },
            { label: "Canal de origem", valor: lead.canal },
            { label: "Origem", valor: lead.origem },
            { label: "Publicação de origem", valor: pub ? `${PLATAFORMAS[pub.plataforma] || "Outro"} · ${dataStr(pub.data_publicacao)}` : "" },
            { label: "Unidade de negócio executora", valor: lead.interesse },
          ],
        },
        {
          titulo: "Triagem técnica e enquadramento financeiro",
          campos: [
            { label: "Valor estimado", valor: Number(lead.valor_estimado) > 0 ? formatKz(lead.valor_estimado) : "" },
            { label: "Consulta prévia de crédito", valor: CREDITO[lead.consulta_credito] || "" },
            { label: "Modalidade de pagamento", valor: lead.modalidade_pagamento },
            { label: "Amostra solicitada", valor: lead.amostra_solicitada ? "Sim" : "Não" },
            { label: "Descrição do pedido", valor: lead.descricao_pedido },
          ],
        },
        {
          titulo: "Decisão de triagem e encaminhamento comercial",
          campos: [
            { label: "Resultado da triagem", valor: TRIAGEM[lead.resultado_triagem] || "Ainda não triado" },
            { label: "Gestor comercial", valor: lead.gestor_comercial },
            { label: "Código gerado no comercial", valor: lead.codigo_gerado },
            { label: "Estado", valor: (ESTADO_LEAD[lead.estado] || ESTADO_LEAD.novo).label },
            { label: "Responsável", valor: lead.responsavel },
            { label: "Data de registo", valor: dataStr(lead.data_registro) },
            { label: "Prazo SLA", valor: dataStr(lead.prazo_sla) },
            { label: "Data de contacto", valor: dataStr(lead.data_contacto) },
            { label: "Cliente associado", valor: lead.cliente_id ? `#${lead.cliente_id}` : "" },
            { label: "Notas", valor: lead.notas },
          ],
        },
      ],
    };
  };

  const exportarFicha = async (lead) => {
    try {
      const org = (await buscarOrganizacao().catch(() => null)) || {};
      await gerarFichaMarketing({ org, ...fichaDe(lead) });
      addToast("Ficha do lead gerada em PDF", "success");
    } catch {
      addToast("Erro ao gerar o PDF", "error");
    }
  };

  const carregandoInicial = carregando && leads.length === 0;
  const vazio = !carregandoInicial && listaFiltrada.length === 0;

  return (
    <>
      <Indicadores rotulo="Indicadores de leads e triagem" itens={indicadores} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {podeCriar && (
          <button type="button" onClick={abrirNovo} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Icon name="add" className="text-base" /> Novo Lead
          </button>
        )}
      </div>

      <Ledger rotulo="Leads ledger">
        <FilterRow
          termo={termo}
          setTermo={setTermo}
          aoLimpar={() => setTermo("")}
          placeholder="Pesquisar por nome, empresa ou email..."
        />
        {carregandoInicial ? (
          <div className="p-4"><CardSkeleton lines={6} /></div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Código</LedgerTh>
                  <LedgerTh>Nome</LedgerTh>
                  <LedgerTh>Empresa</LedgerTh>
                  <LedgerTh>Contacto</LedgerTh>
                  <LedgerTh>Origem</LedgerTh>
                  <LedgerTh className="text-center">Estado</LedgerTh>
                  <LedgerTh className="text-center">SLA (≤24h)</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {listaFiltrada.map((l) => {
                  const st = ESTADO_LEAD[l.estado] || ESTADO_LEAD.novo;
                  const sla = slaInfo(l);
                  const pub = publicacoes.find((p) => p.id === l.publicacao_id);
                  const itens = [
                    { icone: "picture_as_pdf", rotulo: "PDF do registo", onClick: () => exportarFicha(l) },
                  ];
                  if (podeEditar) {
                    itens.push({ icone: "edit", rotulo: "Editar", onClick: () => abrirEditar(l) });
                    itens.push({ icone: "cancel", rotulo: "Anular", danger: true, onClick: () => setAnular({ open: true, lead: l }) });
                  }
                  return (
                    <LedgerTr key={l.id} onClick={() => setDetalhe(l)}>
                      <LedgerTd className="whitespace-nowrap font-mono text-xs text-muted-foreground">{l.codigo || "—"}</LedgerTd>
                      <LedgerTd className="max-w-40"><span className="block truncate font-medium">{l.nome}</span></LedgerTd>
                      <LedgerTd className="max-w-40 text-muted-foreground">
                        <span className="block truncate">{l.empresa || "—"}</span>
                        {l.tipo_cliente && <span className="block truncate text-[10px]">{l.tipo_cliente}</span>}
                      </LedgerTd>
                      <LedgerTd className="whitespace-nowrap text-muted-foreground">{l.telefone || l.email || "—"}</LedgerTd>
                      <LedgerTd className="text-muted-foreground">
                        {l.origem || "—"}
                        {pub && (
                          <span className="block max-w-40 truncate text-[10px]">
                            via {PLATAFORMAS[pub.plataforma] || "Outro"} · {dataStr(pub.data_publicacao)}
                          </span>
                        )}
                      </LedgerTd>
                      <LedgerTd className="text-center">
                        <StatusBadge tom="neutral" className={st.badge}>{st.label}</StatusBadge>
                        {l.estado === "convertido" && l.cliente_id && (
                          <span className="block text-[10px] text-success-ink mt-0.5">Cliente #{l.cliente_id}</span>
                        )}
                      </LedgerTd>
                      <LedgerTd className="text-center">
                        <StatusBadge tom={sla.dentro ? "success" : "error"}>
                          {sla.dentro ? "Dentro do prazo" : "Fora do prazo"}
                        </StatusBadge>
                        <span className="block text-[10px] text-muted-foreground mt-0.5">{sla.texto}</span>
                      </LedgerTd>
                      <LedgerTd><RowMenu ariaLabel="Ações do lead" itens={itens} /></LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {vazio && (
              <LedgerEmpty icone="person_add">
                {termo ? "Nenhum lead corresponde à pesquisa" : "Nenhum lead registado"}
              </LedgerEmpty>
            )}
          </>
        )}
      </Ledger>

      <LeadModal
        key={`lead-${modal.sessao}`}
        open={modal.open}
        onClose={() => setModal((s) => ({ ...s, open: false }))}
        lead={modal.lead}
        publicacoes={publicacoes}
        unidades={unidades}
        onConfirm={confirmar}
      />
      <ConfirmDialog
        open={anular.open}
        onClose={() => setAnular({ open: false, lead: null })}
        onConfirm={confirmarAnular}
        loading={anulando}
        title="Anular lead"
        description={anular.lead ? `Tem a certeza que deseja anular o lead "${anular.lead.nome}"?` : ""}
      />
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