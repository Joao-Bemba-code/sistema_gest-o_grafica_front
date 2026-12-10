"use client";

import { useState, useCallback, useMemo } from "react";
import { extrato } from "@/services/materiais";
import { listar as listarRequisicoes } from "@/services/requisicoesMaterial";
import { gerarRequisicaoPDF, gerarRelatorioMovimentosStockPDF } from "@/lib/estoquePdf";
import { identificarRequisicaoStock } from "@/lib/requisicaoStock";
import { useToast } from "@/components/Toast";

export default function useMovimentacoes({ org }) {
  const { addToast } = useToast();
  const [open, setOpen] = useState(false);
  const [filtro, setFiltro] = useState("todos");
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(10);
  const [movimentos, setMovimentos] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [pdfId, setPdfId] = useState(null);

  const abrir = useCallback(async () => {
    setOpen(true);
    setFiltro("todos");
    setBusca("");
    setLimite(10);
    setCarregando(true);
    try {
      const e = await extrato();
      setMovimentos(Array.isArray(e) ? e : []);
    } catch {
      addToast("Erro ao carregar movimentações", "error");
      setMovimentos([]);
    } finally {
      setCarregando(false);
    }
  }, [addToast]);

  const fechar = useCallback(() => setOpen(false), []);

  // A ficha de saída imprime quem preparou, quem entregou e quem recebeu. Essa
  // informação vive na requisição (o movimento só guarda a referência), por isso
  // vamos buscá-la pelo id quando o movimento vem de uma requisição de material.
  const requisicaoDoMovimento = useCallback(async (mov) => {
    if (mov?.referencia_tipo !== "requisicao_material" || !mov?.referencia_id) return null;
    try {
      const todas = await listarRequisicoes();
      return (Array.isArray(todas) ? todas : []).find((r) => Number(r.id) === Number(mov.referencia_id)) || null;
    } catch {
      return null;
    }
  }, []);

  const gerarPDF = useCallback(async (mov) => {
    setPdfId(mov.id);
    try {
      const requisicao = await requisicaoDoMovimento(mov);
      await gerarRequisicaoPDF(mov, org || {}, requisicao);
    } catch {
      addToast("Erro ao gerar PDF", "error");
    } finally {
      setPdfId(null);
    }
  }, [org, addToast, requisicaoDoMovimento]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return movimentos
      .filter((m) => filtro === "todos" || m.tipo === filtro)
      .filter((m) => {
        if (!q) return true;
        const req = identificarRequisicaoStock(m);
        const alvo = `${m.material?.nome || ""} ${m.fornecedor_nome || ""} ${m.cliente_nome || ""} ${req.interna ? `interna ${req.destino}` : ""} ${m.motivo || ""} ${m.lote || ""} ${m.solicitado_por || ""}`.toLowerCase();
        return alvo.includes(q);
      })
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [movimentos, filtro, busca]);

  const gerarPDFLista = useCallback(async () => {
    if (filtrados.length === 0) {
      addToast("Não há movimentos para os filtros aplicados", "warning");
      return;
    }
    setPdfId("lista");
    try {
      const rotulos = { todos: "Todos os tipos", entrada: "Entradas", saida: "Saídas", transferencia: "Transferências", perda: "Perdas", desperdicio: "Desperdícios" };
      const partes = [`Tipo: ${rotulos[filtro] || filtro}`];
      if (busca.trim()) partes.push(`Pesquisa: ${busca.trim()}`);
      partes.push(`${filtrados.length} movimento(s)`);
      await gerarRelatorioMovimentosStockPDF(filtrados, org || {}, partes.join(" · "));
      addToast("PDF das movimentações gerado", "success");
    } catch {
      addToast("Erro ao gerar PDF das movimentações", "error");
    } finally {
      setPdfId(null);
    }
  }, [filtrados, filtro, busca, org, addToast]);

  const visiveis = filtrados.slice(0, limite);
  const temMais = visiveis.length < filtrados.length;
  const carregarMais = useCallback(() => setLimite((l) => l + 10), []);

  return {
    open, abrir, fechar, filtro, setFiltro, busca, setBusca,
    movimentos, filtrados, visiveis, temMais, carregarMais,
    carregando, gerarPDF, gerarPDFLista, pdfId,
  };
}
