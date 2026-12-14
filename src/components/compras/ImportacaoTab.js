"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import RowMenu from "@/components/ui/RowMenu";
import Paginacao, { usePaginacao } from "@/components/ui/Paginacao";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CardSkeleton } from "@/components/Skeleton";
import {
  Ledger,
  LedgerHeader,
  FilterRow,
  LedgerTable,
  LedgerTh,
  LedgerTr,
  LedgerTd,
  StatusBadge,
  LedgerEmpty,
} from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";
import { podeAtual } from "@/lib/permissoes";
import { toNum } from "@/lib/estoque";
import * as servicoImportacoes from "@/services/importacoes";
import { buscarOrganizacao } from "@/services/configuracoes";
import { gerarEntradaStockImportacaoPdf } from "@/lib/entradaStockImportacaoPdf";
import ImportacaoFormModal, { ESTADOS_IMPORTACAO, DOCUMENTOS_IMPORTACAO, CANAIS_CONFERENCIA } from "./ImportacaoFormModal";

const TONS_ESTADO = {
  encomendada: "neutral",
  em_transito: "info",
  em_desalfandegamento: "warning",
  desalfandegado: "primary",
  concluida: "success",
  cancelado: "neutral",
};

const TONS_CANAL = {
  verde: "success",
  azul: "info",
  amarelo: "warning",
  vermelho: "error",
  pendente: "neutral",
};

function labelEstado(v) {
  return ESTADOS_IMPORTACAO.find((e) => e.valor === v)?.label || v || "—";
}

function labelCanal(v) {
  if (!v || v === "pendente") return "Sem canal";
  return CANAIS_CONFERENCIA.find((c) => c.valor === v)?.label.split(" — ")[0] || v;
}

function kz(v) {
  return Math.round(toNum(v)).toLocaleString("pt-AO");
}

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

export default function ImportacaoTab({ pedidos = [], fornecedores = [], ref }) {
  const { addToast } = useToast();
  const router = useRouter();
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [modal, setModal] = useState({ open: false, processo: null, sessao: 0 });
  const [remover, setRemover] = useState({ open: false, processo: null });
  const [removendo, setRemovendo] = useState(false);

  const podeEditar = podeAtual("compras", "editar");
  const podeEliminar = podeAtual("compras", "eliminar");

  const carregar = useCallback(async () => {
    try {
      const r = await servicoImportacoes.listar();
      setLista(Array.isArray(r) ? r : []);
    } catch {
      setLista([]);
      addToast("Erro ao carregar processos de importação", "error");
    } finally {
      setCarregando(false);
    }
  }, [addToast]);

  useEffect(() => {
    void (async () => {
      await carregar();
    })();
  }, [carregar]);

  const filtrada = useMemo(() => {
    const t = termo.trim().toLowerCase();
    if (!t) return lista;
    return lista.filter((p) =>
      `${p.numero} ${p.pedido_numero || ""} ${p.fornecedor_internacional} ${p.transitario || ""} ${p.bl_awb || ""} ${p.du_numero || ""}`
        .toLowerCase()
        .includes(t)
    );
  }, [lista, termo]);

  const { visiveis, ...pag } = usePaginacao({ items: filtrada });

  const kpis = useMemo(() => {
    const emDespacho = lista.filter((p) => p.estado === "em_desalfandegamento").length;
    const custo = lista.reduce((s, p) => s + toNum(p.custo_total), 0);
    const docsEmFalta = lista.reduce((s, p) => {
      const tipos = new Set((p.documentos_ficheiros || []).map((d) => d.tipo));
      return s + DOCUMENTOS_IMPORTACAO.filter((d) => !tipos.has(d.chave)).length;
    }, 0);
    return [
      { key: "proc", icon: "upload", label: "Processos", valor: String(lista.length) },
      { key: "desp", icon: "fact_check", label: "Em desalfandegamento", valor: String(emDespacho), alerta: emDespacho > 0 },
      { key: "custo", icon: "account_balance", label: "Custo nacionalizado", valor: kz(custo), sufixo: "Kz" },
      { key: "docs", icon: "description", label: "Documentos em falta", valor: String(docsEmFalta), alerta: docsEmFalta > 0 },
    ];
  }, [lista]);

  const abrirNovo = useCallback(() => setModal((m) => ({ open: true, processo: null, sessao: m.sessao + 1 })), []);

  // O botão "Nova Importação" fica no cabeçalho da página e chama esta ação.
  useImperativeHandle(ref, () => ({ abrirNovo }), [abrirNovo]);
  const abrirEdicao = useCallback((processo) => setModal((m) => ({ open: true, processo, sessao: m.sessao + 1 })), []);

  const guardar = useCallback(
    async (dados) => {
      try {
        let criado = null;
        if (modal.processo) {
          await servicoImportacoes.atualizar(modal.processo.id, dados);
          addToast("Processo de importação atualizado", "success");
        } else {
          criado = await servicoImportacoes.criar(dados);
          addToast("Processo de importação registado", "success");
        }
        await carregar();
        // Devolve o processo criado para o formulário enviar os documentos escolhidos.
        return criado || true;
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao guardar o processo", "error");
        return false;
      }
    },
    [modal.processo, carregar, addToast]
  );

  // Documento de entrada no stock gerado no fecho da importação.
  const exportarEntrada = useCallback(
    async (processo) => {
      try {
        const org = (await buscarOrganizacao().catch(() => null)) || {};
        await gerarEntradaStockImportacaoPdf(processo, org);
      } catch {
        addToast("Erro ao gerar o documento de entrada", "error");
      }
    },
    [addToast]
  );

  const confirmarRemocao = useCallback(async () => {
    if (!remover.processo) return;
    setRemovendo(true);
    try {
      await servicoImportacoes.remover(remover.processo.id);
      addToast("Processo removido", "success");
      setRemover({ open: false, processo: null });
      await carregar();
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao remover o processo", "error");
    } finally {
      setRemovendo(false);
    }
  }, [remover.processo, carregar, addToast]);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores de importação">
        {kpis.map((k) => (
          <div
            key={k.key}
            className={`flex items-center gap-3.5 rounded-[14px] border p-4 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] ${
              k.alerta ? "border-warning/30 bg-warning/10" : "border-border bg-card"
            }`}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted/50 text-xl text-muted-foreground">
              <Icon name={k.icon} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium leading-tight text-muted-foreground">{k.label}</p>
              <p className="text-xl font-semibold leading-tight tabular-nums text-foreground">
                {k.valor}
                {k.sufixo && <span className="ml-1 text-xs font-medium text-muted-foreground">{k.sufixo}</span>}
              </p>
            </div>
          </div>
        ))}
      </section>

      <Ledger rotulo="Importações ledger">
        <LedgerHeader titulo="Importação e despacho aduaneiro" subtitulo={`${visiveis.length} de ${filtrada.length} processos`} />
        <FilterRow
          termo={termo}
          setTermo={setTermo}
          aoLimpar={() => setTermo("")}
          placeholder="Pesquisar por número, fornecedor, BL ou DU..."
        />

        {carregando ? (
          <div className="p-4">
            <CardSkeleton lines={6} />
          </div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Nº / OC</LedgerTh>
                  <LedgerTh>Fornecedor</LedgerTh>
                  <LedgerTh>Fatura / BL / DU</LedgerTh>
                  <LedgerTh>CIF (Kz)</LedgerTh>
                  <LedgerTh>Custo nacionalizado</LedgerTh>
                  <LedgerTh className="text-center">Despacho</LedgerTh>
                  <LedgerTh className="text-center">Estado</LedgerTh>
                  <LedgerTh className="text-center">Docs</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {visiveis.map((p) => {
                  const tipos = new Set((p.documentos_ficheiros || []).map((d) => d.tipo));
                  const feitos = DOCUMENTOS_IMPORTACAO.filter((d) => tipos.has(d.chave)).length;
                  const acoes = [];
                  acoes.push({
                    icone: "description",
                    rotulo: `Documentos do processo (${feitos}/${DOCUMENTOS_IMPORTACAO.length})`,
                    onClick: () => router.push(`/compras/importacoes/${p.id}/documentos`),
                  });
                  if (podeEditar) acoes.push({ icone: "edit", rotulo: "Editar processo", onClick: () => abrirEdicao(p) });
                  if (p.documento_entrada) {
                    acoes.push({ icone: "picture_as_pdf", rotulo: "Documento de entrada", onClick: () => exportarEntrada(p) });
                  }
                  if (podeEliminar) acoes.push({ icone: "delete", rotulo: "Remover", danger: true, onClick: () => setRemover({ open: true, processo: p }) });
                  return (
                    <LedgerTr key={p.id}>
                      <LedgerTd>
                        <p className="font-bold text-foreground">{p.numero}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          OC: <span className="font-medium text-foreground/80">{p.pedido_numero || "—"}</span>
                        </p>
                      </LedgerTd>
                      <LedgerTd>
                        <p className="flex items-center gap-1.5 font-medium text-foreground max-w-52 truncate">
                          <span className="truncate">{p.fornecedor_internacional}</span>
                          {p.fornecedor_ambito === "internacional" && (
                            <span className="shrink-0 rounded-full bg-info/15 px-1.5 py-0.5 text-[10px] font-semibold text-info-ink">
                              Internacional
                            </span>
                          )}
                        </p>
                        {p.transitario && <p className="mt-0.5 text-xs text-muted-foreground truncate max-w-52">{p.transitario}</p>}
                      </LedgerTd>
                      <LedgerTd>
                        <p className="text-xs text-muted-foreground">{p.fatura_proforma || "—"}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {p.bl_awb || "—"}{p.du_numero ? ` · ${p.du_numero}` : ""}
                        </p>
                      </LedgerTd>
                      <LedgerTd className="tabular-nums whitespace-nowrap">
                        {kz(p.valor_cif_kz)}
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {toNum(p.valor_cif_moeda).toLocaleString("pt-AO")} {p.moeda} @ {toNum(p.cambio)}
                        </p>
                      </LedgerTd>
                      <LedgerTd className="font-semibold text-brand-ink tabular-nums whitespace-nowrap">
                        {kz(p.custo_total)}
                        {toNum(p.total_despachante) > 0 && (
                          <p className="mt-0.5 text-[10px] font-normal text-muted-foreground">
                            Despachante: {kz(p.total_despachante)}
                          </p>
                        )}
                      </LedgerTd>
                      <LedgerTd className="text-center">
                        <StatusBadge tom={TONS_CANAL[p.canal_conferencia] || "neutral"}>
                          {labelCanal(p.canal_conferencia)}
                        </StatusBadge>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {p.etapas_feitas ?? 0}/6 etapas
                        </p>
                      </LedgerTd>
                      <LedgerTd className="text-center">
                        <StatusBadge tom={TONS_ESTADO[p.estado] || "neutral"}>{labelEstado(p.estado)}</StatusBadge>
                      </LedgerTd>
                      <LedgerTd className="text-center">
                        <StatusBadge tom={feitos === DOCUMENTOS_IMPORTACAO.length ? "success" : "warning"}>
                          {feitos}/{DOCUMENTOS_IMPORTACAO.length}
                        </StatusBadge>
                      </LedgerTd>
                      <LedgerTd>
                        {acoes.length > 0 && <RowMenu ariaLabel="Ações do processo" itens={acoes} />}
                      </LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {visiveis.length === 0 && (
              <LedgerEmpty icone="upload">
                {termo ? "Nenhum processo corresponde à pesquisa" : "Nenhum processo de importação registado"}
              </LedgerEmpty>
            )}
            <Paginacao {...pag} label="processos" />
          </>
        )}
      </Ledger>

      <ImportacaoFormModal
        key={`importacao-${modal.sessao}`}
        open={modal.open}
        processo={modal.processo}
        pedidos={pedidos}
        fornecedores={fornecedores}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onConfirm={guardar}
      />

      <ConfirmDialog
        open={remover.open}
        onClose={() => setRemover({ open: false, processo: null })}
        onConfirm={confirmarRemocao}
        loading={removendo}
        title="Remover processo de importação"
        description={remover.processo ? `Tem a certeza que deseja remover o processo ${remover.processo.numero}?` : ""}
      />
    </div>
  );
}
