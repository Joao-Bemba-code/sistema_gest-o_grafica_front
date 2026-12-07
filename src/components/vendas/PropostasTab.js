"use client";

import { useMemo, useState } from "react";
import { inputCls } from "@/lib/formClasses";
import Icon from "@/components/Icon";
import {
  Ledger,
  LedgerTable,
  LedgerTh,
  LedgerTr,
  LedgerTd,
  IdCell,
  StatusBadge,
  LedgerEmpty,
} from "@/components/ui/Ledger";
import Paginacao, { usePaginacao } from "@/components/ui/Paginacao";
import RowMenu from "@/components/ui/RowMenu";
import BotaoPdfLista from "@/components/ui/BotaoPdfLista";
import { ESTADOS_PROPOSTA, META_ESTADO, TIPO_PROPOSTA_OPCOES, META_TIPO_PROPOSTA, classificarTipoProposta } from "@/services/propostas";

const FILTRO_VAZIO = {
  pesquisa: "",
  periodoDe: "",
  periodoAte: "",
  tipo: "",
  estado: "",
  responsavel: "",
};

const CARTOES = [
  { chave: "rascunho", icone: "edit", tom: "bg-muted/50 text-muted-foreground" },
  { chave: "recebida", icone: "email", tom: "bg-muted/50 text-muted-foreground" },
  { chave: "enviada", icone: "send", tom: "bg-muted/50 text-muted-foreground" },
  { chave: "aprovada", icone: "verified", tom: "bg-muted/50 text-muted-foreground" },
  { chave: "rejeitada", icone: "block", tom: "bg-muted/50 text-muted-foreground" },
  { chave: "expirada", icone: "event_busy", tom: "bg-muted/50 text-muted-foreground" },
];

function formatarData(valor) {
  if (!valor) return "—";
  const d = new Date(valor);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-PT");
}

function formatKz(v) {
  return `Kz ${Number(v || 0).toLocaleString("pt-AO")}`;
}

// Filtro por tipo: "Ambas" também conta como técnica e como financeira.
// Tipos livres de propostas antigas só aparecem no filtro escrito por extenso.
function correspondeTipo(tipoProposta, filtroTipo) {
  if (!filtroTipo) return true;
  const grupo = classificarTipoProposta(tipoProposta);
  if (filtroTipo === "Ambas") return grupo === "ambas";
  if (filtroTipo === "Técnica") return grupo === "tecnica" || grupo === "ambas";
  if (filtroTipo === "Financeira") return grupo === "financeira" || grupo === "ambas";
  return String(tipoProposta || "").trim() === filtroTipo;
}

export default function PropostasTab({
  propostas = [],
  onAbrir,
  onEditar,
  onDuplicar,
  onHistoricos,
  onAnular,
}) {
  const [filtro, setFiltro] = useState(FILTRO_VAZIO);

  const responsaveis = useMemo(() => {
    const mapa = new Map();
    for (const p of propostas) {
      const v = String(p.responsavel_comercial || "").trim();
      if (v) mapa.set(v.toLowerCase(), v);
    }
    return [...mapa.values()].sort((a, b) => a.localeCompare(b, "pt"));
  }, [propostas]);

  const filtradas = useMemo(() => {
    const termo = filtro.pesquisa.trim().toLowerCase();
    return propostas.filter((p) => {
      if (filtro.periodoDe || filtro.periodoAte) {
        const data = String(p.data_emissao || p.criada_em || "").slice(0, 10);
        if (!data) return false;
        if (filtro.periodoDe && data < filtro.periodoDe) return false;
        if (filtro.periodoAte && data > filtro.periodoAte) return false;
      }
      if (!correspondeTipo(p.tipo, filtro.tipo)) return false;
      if (filtro.estado && p.estado !== filtro.estado) return false;
      if (
        filtro.responsavel &&
        String(p.responsavel_comercial || "").trim().toLowerCase() !== filtro.responsavel.toLowerCase()
      ) {
        return false;
      }
      if (termo) {
        const alvo = `${p.numero || ""} ${p.objecto || ""} ${p.cliente?.empresa || ""} ${p.cliente?.nome || ""}`.toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }, [propostas, filtro]);

  const contagem = useMemo(() => {
    const base = { rascunho: 0, enviada: 0, recebida: 0, avaliada: 0, aprovada: 0, rejeitada: 0, expirada: 0 };
    for (const p of filtradas) base[p.estado] = (base[p.estado] || 0) + 1;
    return base;
  }, [filtradas]);

  const pag = usePaginacao({ items: filtradas });
  const temFiltro = Boolean(
    filtro.pesquisa || filtro.periodoDe || filtro.periodoAte || filtro.tipo || filtro.estado || filtro.responsavel
  );

  const limpar = () => setFiltro(FILTRO_VAZIO);

  const campoCls = inputCls;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {CARTOES.map((k) => (
          <div
            key={k.chave}
            className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-3.5 shadow-sm"
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${k.tom}`}>
              <Icon name={k.icone} className="text-lg" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted-foreground">{META_ESTADO[k.chave].rotulo}</p>
              <p className="text-xl font-bold leading-tight tracking-tight text-foreground tabular-nums">
                {contagem[k.chave] || 0}
              </p>
            </div>
          </div>
        ))}
      </div>

      <Ledger rotulo="Propostas ledger">
        <div className="border-b border-border bg-muted/30 px-4 py-3">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Filtros</p>
          <div className="flex flex-wrap items-end gap-2.5">
            <label className="flex min-w-52 flex-1 flex-col gap-1 sm:flex-none">
              <span className="text-xs font-medium text-muted-foreground">
                Pesquisa geral (referência, cliente, objecto)
              </span>
              <input
                value={filtro.pesquisa}
                onChange={(e) => setFiltro((f) => ({ ...f, pesquisa: e.target.value }))}
                placeholder="Procurar…"
                aria-label="Pesquisa geral"
                className={campoCls}
              />
            </label>

            <label className="flex min-w-36 flex-1 flex-col gap-1 sm:flex-none">
              <span className="text-xs font-medium text-muted-foreground">Estado da Proposta</span>
              <select
                value={filtro.estado}
                onChange={(e) => setFiltro((f) => ({ ...f, estado: e.target.value }))}
                className={campoCls}
              >
                <option value="">Todos</option>
                {ESTADOS_PROPOSTA.map((e) => (
                  <option key={e.value} value={e.value}>{e.label}</option>
                ))}
              </select>
            </label>

            <label className="flex min-w-40 flex-1 flex-col gap-1 sm:flex-none">
              <span className="text-xs font-medium text-muted-foreground">Tipo de Proposta</span>
              <select
                value={filtro.tipo}
                onChange={(e) => setFiltro((f) => ({ ...f, tipo: e.target.value }))}
                className={campoCls}
              >
                <option value="">Todos</option>
                {TIPO_PROPOSTA_OPCOES.map((t) => (
                  <option key={t.value} value={t.value}>{t.value}</option>
                ))}
              </select>
            </label>

            <label className="flex min-w-40 flex-1 flex-col gap-1 sm:flex-none">
              <span className="text-xs font-medium text-muted-foreground">Responsável Comercial</span>
              <select
                value={filtro.responsavel}
                onChange={(e) => setFiltro((f) => ({ ...f, responsavel: e.target.value }))}
                className={campoCls}
              >
                <option value="">Todos</option>
                {responsaveis.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">Período Inicial / Final</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={filtro.periodoDe}
                  onChange={(e) => setFiltro((f) => ({ ...f, periodoDe: e.target.value }))}
                  aria-label="Período inicial"
                  className={campoCls}
                />
                <span className="text-xs text-muted-foreground">até</span>
                <input
                  type="date"
                  value={filtro.periodoAte}
                  onChange={(e) => setFiltro((f) => ({ ...f, periodoAte: e.target.value }))}
                  aria-label="Período final"
                  className={campoCls}
                />
              </div>
            </div>

            {temFiltro && (
              <button
                type="button"
                onClick={limpar}
                className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/60"
              >
                Limpar
              </button>
            )}

            <BotaoPdfLista
              className="ml-auto"
              titulo="Comercial — Propostas"
              resumo={[
                `Propostas: ${filtradas.length}`,
                `Aprovadas: ${contagem.aprovada || 0}`,
                `Em curso: ${(contagem.rascunho || 0) + (contagem.recebida || 0) + (contagem.enviada || 0)}`,
                `Valor total: ${formatKz(filtradas.reduce((s, p) => s + Number(p.valor || 0), 0))}`,
              ]}
              cabecalhos={["Código", "Cliente", "Emissão", "Tipo", "Estado", "Valor", "Responsável"]}
              linhas={filtradas.map((p) => [
                p.numero || "—",
                p.cliente?.empresa || p.cliente?.nome || "—",
                formatarData(p.data_emissao || p.criada_em),
                p.tipo || "—",
                (META_ESTADO[p.estado] || META_ESTADO.rascunho).rotulo,
                Number(p.valor) > 0 ? formatKz(p.valor) : "—",
                p.responsavel_comercial || p.responsavel || "—",
              ])}
            />
          </div>
        </div>

        <LedgerTable>
          <thead>
            <tr className="border-b border-border">
              <LedgerTh>Código</LedgerTh>
              <LedgerTh>Cliente</LedgerTh>
              <LedgerTh>Emissão</LedgerTh>
              <LedgerTh>Estado</LedgerTh>
              <LedgerTh>Valor (Kz)</LedgerTh>
              <LedgerTh>Responsável</LedgerTh>
              <LedgerTh className="w-10" />
            </tr>
          </thead>
          <tbody>
            {pag.visiveis.map((p) => {
              const estado = META_ESTADO[p.estado] || META_ESTADO.rascunho;
              const metaTipo = META_TIPO_PROPOSTA[classificarTipoProposta(p.tipo)];
              return (
                <LedgerTr key={p.id} onClick={() => onAbrir?.(p)}>
                  <LedgerTd className="max-w-40">
                    <IdCell id={p.numero} aoAbrir={() => onAbrir?.(p)} />
                    {p.tipo ? (
                      <StatusBadge tom={metaTipo ? metaTipo.tom : "neutral"} className="mt-1">
                        {metaTipo ? metaTipo.rotulo : p.tipo}
                      </StatusBadge>
                    ) : null}
                  </LedgerTd>
                  <LedgerTd className="max-w-56">
                    <span className="block truncate text-sm">{p.cliente?.empresa || p.cliente?.nome || "—"}</span>
                    {p.cliente?.empresa && p.cliente?.nome && (
                      <span className="block truncate text-xs text-muted-foreground">{p.cliente.nome}</span>
                    )}
                  </LedgerTd>
                  <LedgerTd className="whitespace-nowrap text-muted-foreground">
                    {formatarData(p.data_emissao || p.criada_em)}
                  </LedgerTd>
                  <LedgerTd>
                    <StatusBadge tom={estado.tom}>{estado.rotulo}</StatusBadge>
                  </LedgerTd>
                  <LedgerTd className="whitespace-nowrap font-bold tabular-nums text-foreground">
                    {Number(p.valor) > 0 ? formatKz(p.valor) : "—"}
                  </LedgerTd>
                  <LedgerTd className="max-w-40">
                    <span className="block truncate text-xs">{p.responsavel_comercial || p.responsavel || "—"}</span>
                  </LedgerTd>
                  <LedgerTd>
                    <RowMenu
                      ariaLabel="Ações da proposta"
                      itens={[
                        { icone: "visibility", rotulo: "Ver detalhes", onClick: () => onAbrir?.(p) },
                        ...(p.estado === "rascunho"
                          ? [{ icone: "edit", rotulo: "Editar", onClick: () => onEditar?.(p) }]
                          : []),
                        { icone: "content_copy", rotulo: "Duplicar", onClick: () => onDuplicar?.(p) },
                        { icone: "history", rotulo: "Históricos", onClick: () => onHistoricos?.(p) },
                        ...(p.estado !== "anulada"
                          ? [{ icone: "block", rotulo: "Anular", danger: true, onClick: () => onAnular?.(p) }]
                          : []),
                      ]}
                    />
                  </LedgerTd>
                </LedgerTr>
              );
            })}
          </tbody>
        </LedgerTable>
        {pag.total === 0 && <LedgerEmpty icone="description">Nenhuma proposta encontrada</LedgerEmpty>}
        <Paginacao {...pag} label="propostas" />
      </Ledger>
    </div>
  );
}
