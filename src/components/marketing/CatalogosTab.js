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
import { listarCatalogos, criarCatalogo, atualizarCatalogo, anularCatalogo } from "@/services/marketing";
import { buscarOrganizacao } from "@/services/configuracoes";
import { formatKz } from "@/lib/pdfEstilo";
import { gerarFichaMarketing } from "@/lib/marketingPdf";
import { podeAtual } from "@/lib/permissoes";
import CatalogoModal from "./CatalogoModal";
import FichaModal from "./FichaModal";
import Indicadores from "./Indicadores";

// Indicadores calculados a partir dos itens de catálogo registados.
function calcularIndicadores(itens, carregando) {
  const activos = itens.filter((i) => i.estado === "activo");
  const inactivos = itens.filter((i) => i.estado === "inactivo");
  const destaques = itens.filter((i) => i.destaque_b2);
  const categorias = [...new Set(itens.map((i) => i.categoria).filter(Boolean))];

  const comPreco = activos.filter((i) => Number(i.preco) > 0);
  const media = comPreco.length ? comPreco.reduce((s, i) => s + Number(i.preco), 0) / comPreco.length : null;

  const n = (v) => (carregando ? "—" : String(v));

  return [
    {
      chave: "homologados",
      icon: "verified",
      label: "Itens homologados",
      value: n(activos.length),
      unit: "serviços",
      badge: `${itens.length} registados · ${inactivos.length} inactivos`,
    },
    {
      chave: "destaques",
      icon: "star",
      label: "Destaques B2",
      value: n(destaques.length),
      unit: "itens",
      badge: `${categorias.length} categorias no portefólio`,
    },
    {
      chave: "preco",
      icon: "payments",
      label: "Preço médio",
      value: carregando || media === null ? "—" : Math.round(media).toLocaleString("pt-AO"),
      unit: "Kz",
      badge: `Sobre ${comPreco.length} itens activos com preço`,
    },
    {
      chave: "categorias",
      icon: "category",
      label: "Categorias",
      value: n(categorias.length),
      unit: "categorias",
      badge: categorias.length ? categorias.join(" · ") : "Sem categorias atribuídas",
    },
  ];
}

const ESTADO = {
  activo: { label: "Activo", badge: "border-transparent bg-success/15 text-success-ink" },
  inactivo: { label: "Inactivo", badge: "border-transparent bg-muted text-muted-foreground" },
};

export default function CatalogosTab() {
  const { addToast } = useToast();
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [modal, setModal] = useState({ open: false, item: null, sessao: 0 });
  const [anular, setAnular] = useState({ open: false, item: null });
  const [anulando, setAnulando] = useState(false);
  const [detalhe, setDetalhe] = useState(null);

  const podeCriar = podeAtual("marketing", "criar");
  const podeEditar = podeAtual("marketing", "editar");

  const recarregar = useCallback(async () => {
    const r = await listarCatalogos().catch(() => []);
    setItens(Array.isArray(r) ? r : []);
  }, []);

  useEffect(() => {
    let activo = true;
    (async () => { await recarregar(); if (activo) setCarregando(false); })();
    return () => { activo = false; };
  }, [recarregar]);

  const listaFiltrada = useMemo(() => {
    const t = termo.trim().toLowerCase();
    if (!t) return itens;
    return itens.filter((i) => `${i.nome} ${i.categoria || ""}`.toLowerCase().includes(t));
  }, [itens, termo]);

  const abrirNovo = () => setModal((s) => ({ open: true, item: null, sessao: s.sessao + 1 }));
  const abrirEditar = (item) => setModal((s) => ({ open: true, item, sessao: s.sessao + 1 }));

  const confirmar = async (dados) => {
    try {
      if (modal.item) await atualizarCatalogo(modal.item.id, dados);
      else await criarCatalogo(dados);
      await recarregar();
      addToast(modal.item ? "Item actualizado" : "Item registado", "success");
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao guardar item", "error");
      return false;
    }
  };

  const confirmarAnular = async () => {
    if (!anular.item) return;
    setAnulando(true);
    try {
      await anularCatalogo(anular.item.id, "Anulado pelo utilizador");
      await recarregar();
      addToast("Item anulado", "success");
      setAnular({ open: false, item: null });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao anular item", "error");
    } finally {
      setAnulando(false);
    }
  };

  const indicadores = useMemo(() => calcularIndicadores(itens, carregando), [itens, carregando]);

  // Ficha do registo: alimenta o painel de detalhes e o PDF individual.
  const fichaDe = (item) => {
    return {
      titulo: `Ficha de Catálogo — ${item.codigo || item.nome || ""}`,
      campos: [
          { label: "Código do artigo B2B", valor: item.codigo },
          { label: "Designação comercial", valor: item.nome },
          { label: "Versão editorial", valor: item.versao_editorial },
          { label: "Unidade / linha de portefólio", valor: item.unidade_portfolio },
          { label: "Categoria", valor: item.categoria },
          { label: "Setor", valor: item.setor },
          { label: "Especificações técnicas", valor: item.especificacoes },
          { label: "Descrição", valor: item.descricao },
          { label: "Preço base", valor: Number(item.preco) > 0 ? formatKz(item.preco) : "" },
          { label: "Unidade de venda", valor: item.unidade },
          { label: "Tiragem mínima", valor: item.tiragem_minima },
          { label: "Prazo de entrega", valor: item.prazo_entrega },
          { label: "Amostra prévia", valor: item.amostra_previa ? "Sim (1 unidade gratuita)" : "Não" },
          { label: "Regra de adjudicação", valor: item.regra_adjudicacao },
          { label: "Checklist editorial", valor: item.checklist },
          { label: "Destaque B2", valor: item.destaque_b2 ? "Sim" : "Não" },
          { label: "Estado", valor: (ESTADO[item.estado] || ESTADO.activo).label },
          { label: "Responsável", valor: item.responsavel },
          { label: "Observações", valor: item.observacoes },
      ],
      secoesCampos: [
        {
          titulo: "Identificação no portefólio B2B",
          campos: [
            { label: "Código do artigo B2B", valor: item.codigo },
            { label: "Designação comercial", valor: item.nome },
            { label: "Versão editorial", valor: item.versao_editorial },
            { label: "Unidade / linha de portefólio", valor: item.unidade_portfolio },
            { label: "Categoria", valor: item.categoria },
            { label: "Setor", valor: item.setor },
            { label: "Especificações técnicas", valor: item.especificacoes },
          ],
        },
        {
          titulo: "Condições comerciais padrão",
          campos: [
            { label: "Preço base", valor: Number(item.preco) > 0 ? formatKz(item.preco) : "" },
            { label: "Unidade de venda", valor: item.unidade },
            { label: "Tiragem mínima", valor: item.tiragem_minima },
            { label: "Prazo de entrega", valor: item.prazo_entrega },
            { label: "Amostra prévia", valor: item.amostra_previa ? "Sim (1 unidade gratuita)" : "Não" },
            { label: "Regra de adjudicação", valor: item.regra_adjudicacao },
          ],
        },
        {
          titulo: "Conformidade editorial",
          campos: [
            { label: "Checklist editorial", valor: item.checklist },
            { label: "Destaque B2", valor: item.destaque_b2 ? "Sim" : "Não" },
            { label: "Estado", valor: (ESTADO[item.estado] || ESTADO.activo).label },
            { label: "Responsável", valor: item.responsavel },
            { label: "Descrição", valor: item.descricao },
            { label: "Observações", valor: item.observacoes },
          ],
        },
      ],
    };
  };

  const exportarFicha = async (item) => {
    try {
      const org = (await buscarOrganizacao().catch(() => null)) || {};
      await gerarFichaMarketing({ org, ...fichaDe(item) });
      addToast("Ficha do item gerada em PDF", "success");
    } catch {
      addToast("Erro ao gerar o PDF", "error");
    }
  };

  const carregandoInicial = carregando && itens.length === 0;
  const vazio = !carregandoInicial && listaFiltrada.length === 0;

  return (
    <>
      <Indicadores rotulo="Indicadores de catálogos e portefólio" itens={indicadores} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {podeCriar && (
          <button type="button" onClick={abrirNovo} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
            <Icon name="add" className="text-base" /> Novo Item
          </button>
        )}
      </div>

      <Ledger rotulo="Catálogos ledger">
        <FilterRow termo={termo} setTermo={setTermo} aoLimpar={() => setTermo("")} placeholder="Pesquisar por nome ou categoria..." />
        {carregandoInicial ? (
          <div className="p-4"><CardSkeleton lines={6} /></div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Código</LedgerTh>
                  <LedgerTh>Nome</LedgerTh>
                  <LedgerTh>Categoria</LedgerTh>
                  <LedgerTh className="text-right">Preço (Kz)</LedgerTh>
                  <LedgerTh>Unidade</LedgerTh>
                  <LedgerTh className="text-right">Tiragem mín.</LedgerTh>
                  <LedgerTh className="text-center">B2</LedgerTh>
                  <LedgerTh className="text-center">Estado</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {listaFiltrada.map((i) => {
                  const st = ESTADO[i.estado] || ESTADO.activo;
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
                      <LedgerTd className="max-w-40">
                        <span className="block truncate font-medium">{i.nome}</span>
                        {i.versao_editorial && <span className="block truncate text-[10px] text-muted-foreground">{i.versao_editorial}</span>}
                      </LedgerTd>
                      <LedgerTd className="text-muted-foreground">{i.categoria || "—"}</LedgerTd>
                      <LedgerTd className="tabular-nums text-right">{Number(i.preco || 0).toLocaleString("pt-AO")}</LedgerTd>
                      <LedgerTd className="text-muted-foreground">{i.unidade || "—"}</LedgerTd>
                      <LedgerTd className="text-right tabular-nums text-muted-foreground">{Number(i.tiragem_minima) > 0 ? Number(i.tiragem_minima).toLocaleString("pt-AO") : "—"}</LedgerTd>
                      <LedgerTd className="text-center">{i.destaque_b2 ? <Icon name="star" className="text-warning-ink" /> : "—"}</LedgerTd>
                      <LedgerTd className="text-center"><StatusBadge tom="neutral" className={st.badge}>{st.label}</StatusBadge></LedgerTd>
                      <LedgerTd><RowMenu ariaLabel="Ações do item" itens={itens} /></LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {vazio && (
              <LedgerEmpty icone="category">
                {termo ? "Nenhum item corresponde à pesquisa" : "Nenhum item de catálogo registado"}
              </LedgerEmpty>
            )}
          </>
        )}
      </Ledger>

      <CatalogoModal key={`cat-${modal.sessao}`} open={modal.open} onClose={() => setModal((s) => ({ ...s, open: false }))} item={modal.item} onConfirm={confirmar} />
      <ConfirmDialog open={anular.open} onClose={() => setAnular({ open: false, item: null })} onConfirm={confirmarAnular} loading={anulando} title="Anular item" description={anular.item ? `Tem a certeza que deseja anular o item "${anular.item.nome}"?` : ""} />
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