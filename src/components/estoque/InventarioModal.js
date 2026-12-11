"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import NumeroInput from "@/components/ui/NumeroInput";
import {
  inputCls,
  formatKz,
  toNum,
  familias,
  normalizarFamilia,
  especificacoesObjeto,
} from "@/lib/estoque";
import { gerarInventarioStockPDF } from "@/lib/estoquePdf";
import { useToast } from "@/components/Toast";

const CHAVE_RASCUNHO = "kamgest.stock.inventario.rascunho";

// Lê o rascunho guardado no browser. Nunca corre no servidor.
function lerRascunho() {
  if (typeof window === "undefined") return {};
  try {
    const bruto = window.localStorage.getItem(CHAVE_RASCUNHO);
    if (!bruto) return {};
    const dados = JSON.parse(bruto);
    return dados && typeof dados.contagens === "object" ? dados.contagens : {};
  } catch {
    return {};
  }
}

const categoriaDe = (m) => (m.categoria && m.categoria.nome) || especificacoesObjeto(m.especificacoes).categoria || "—";
const familiaDe = (m) => {
  const fam = (m.categoria && m.categoria.familia) || especificacoesObjeto(m.especificacoes).familia || "";
  return familias[normalizarFamilia(fam)]?.label || fam || "—";
};

// Inventário físico: o utilizador escreve a quantidade contada no armazém e o
// sistema regista a diferença (entrada se contou mais, saída se contou menos).
export default function InventarioModal({ open, onClose, materiais = [], categorias = [], org = {}, onGuardar }) {
  const { addToast } = useToast();
  const [busca, setBusca] = useState("");
  // `rascunho` é a última contagem guardada; `contagens` é o que está no ecrã.
  // Fechar sem guardar devolve o ecrã ao rascunho.
  const [rascunho, setRascunho] = useState(lerRascunho);
  const [contagens, setContagens] = useState(lerRascunho);
  const [guardando, setGuardando] = useState(false);

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const base = materiais.filter((m) => {
      if (!termo) return true;
      return [m.nome, m.codigo, categoriaDe(m), familiaDe(m)]
        .join(" ")
        .toLowerCase()
        .includes(termo);
    });
    return [...base].sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt"));
  }, [materiais, busca]);

  const sistemaDe = (m) => toNum(m.quantidade);
  const diferencaDe = (m) => {
    const bruto = contagens[m.id];
    if (bruto === undefined || String(bruto).trim() === "") return null;
    const contada = Number(bruto);
    if (!Number.isFinite(contada)) return null;
    return Number((contada - sistemaDe(m)).toFixed(4));
  };

  const resumo = useMemo(() => {
    let contados = 0;
    let diferencas = 0;
    let valor = 0;
    for (const m of lista) {
      valor += toNum(m.quantidade) * toNum(m.custo_unit);
      const bruto = contagens[m.id];
      if (bruto === undefined || String(bruto).trim() === "") continue;
      const contada = Number(bruto);
      if (!Number.isFinite(contada)) continue;
      contados += 1;
      if (Number((contada - toNum(m.quantidade)).toFixed(4)) !== 0) diferencas += 1;
    }
    return { contados, diferencas, valor };
  }, [lista, contagens]);

  const setContagem = (id, valor) => setContagens((p) => ({ ...p, [id]: valor }));

  const fechar = () => {
    setContagens(rascunho);
    setBusca("");
    onClose?.();
  };

  const guardarRascunho = () => {
    try {
      window.localStorage.setItem(
        CHAVE_RASCUNHO,
        JSON.stringify({ contagens, guardadoEm: new Date().toISOString() })
      );
      setRascunho(contagens);
      addToast("Rascunho do inventário guardado", "success");
    } catch {
      addToast("Erro ao guardar o rascunho", "error");
    }
  };

  const guardar = async () => {
    const ajustes = lista
      .filter((m) => m.mover_estoque !== false)
      .map((m) => ({ material: m, quantidade: contagens[m.id] }))
      .filter((a) => String(a.quantidade ?? "").trim() !== "" && Number.isFinite(Number(a.quantidade)));
    if (ajustes.length === 0) return;
    setGuardando(true);
    const ok = await onGuardar?.(ajustes);
    setGuardando(false);
    if (ok) {
      setContagens({});
      setRascunho({});
      try {
        window.localStorage.removeItem(CHAVE_RASCUNHO);
      } catch {
        // sem rascunho guardado não há nada para limpar
      }
    }
  };

  const kpis = [
    { label: "Artigos", valor: lista.length.toLocaleString("pt-AO"), icon: "inventory_2", tom: "text-foreground" },
    { label: "Contados", valor: resumo.contados.toLocaleString("pt-AO"), icon: "fact_check", tom: "text-foreground" },
    { label: "Com diferença", valor: resumo.diferencas.toLocaleString("pt-AO"), icon: "difference", tom: resumo.diferencas > 0 ? "text-warning-ink" : "text-foreground" },
    { label: "Valor de stock", valor: formatKz(resumo.valor), icon: "payments", tom: "text-primary" },
  ];

  return (
    <Modal
      open={open}
      onClose={fechar}
      title="Inventário físico"
      description="Escreva a quantidade contada no armazém. O sistema regista a diferença no stock."
      icon="inventory"
      size="full"
      footer={
        <>
          <Button variant="outline" onClick={() => gerarInventarioStockPDF(lista, contagens, org)}>
            <Icon name="picture_as_pdf" className="text-base" /> Exportar PDF
          </Button>
          <Button variant="outline" onClick={fechar}>Fechar</Button>
          <Button variant="outline" onClick={guardarRascunho}>
            <Icon name="save" className="text-base" /> Guardar rascunho
          </Button>
          <Button onClick={guardar} loading={guardando} disabled={resumo.contados === 0}>
            <Icon name="fact_check" className="text-base" /> Guardar contagem
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} className="rounded-xl border border-border bg-card p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Icon name={k.icon} className="text-sm" /> {k.label}
              </p>
              <p className={`mt-1 text-lg font-semibold tabular-nums tracking-tight ${k.tom}`}>{k.valor}</p>
            </div>
          ))}
        </div>

        <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <Icon name="info" className="mt-0.5 shrink-0 text-base" />
          A contagem só muda o stock quando carregar em &quot;Guardar contagem&quot;. Pode guardar rascunho e continuar mais tarde.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={`${inputCls} pl-9`}
              placeholder="Pesquisar por artigo, código, categoria ou família..."
              aria-label="Pesquisar no inventário"
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {lista.length} de {materiais.length} artigos
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-semibold">Código</th>
                <th className="px-3 py-2 font-semibold">Artigo</th>
                <th className="px-3 py-2 font-semibold">Unidade</th>
                <th className="px-3 py-2 text-right font-semibold">No sistema</th>
                <th className="px-3 py-2 font-semibold">Contagem física</th>
                <th className="px-3 py-2 text-right font-semibold">Diferença</th>
                <th className="px-3 py-2 text-right font-semibold">Valor</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((m) => {
                const controlado = m.mover_estoque !== false;
                const sistema = sistemaDe(m);
                const diff = controlado ? diferencaDe(m) : null;
                const unidade = m.unidade || "un";
                return (
                  <tr key={m.id} className="border-b border-border/60 last:border-0">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs tabular-nums">{m.codigo || "—"}</td>
                    <td className="px-3 py-2">
                      <p className="truncate font-medium text-foreground">{m.nome || "Item sem nome"}</p>
                      <p className="text-[11px] text-muted-foreground">{familiaDe(m)}</p>
                    </td>
                    <td className="px-3 py-2 text-xs uppercase text-muted-foreground">{unidade}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{controlado ? sistema.toLocaleString("pt-AO") : "Não controlado"}</td>
                    <td className="px-3 py-2">
                      {controlado ? (
                        <NumeroInput
                          value={contagens[m.id] ?? ""}
                          onChange={(e) => setContagem(m.id, e.target.value)}
                          className={`${inputCls} h-8 w-28 text-right tabular-nums`}
                          placeholder={String(sistema).replace(".", ",")}
                          aria-label={`Contagem física de ${m.nome || m.codigo || "artigo"}`}
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {diff === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span className={diff === 0 ? "text-muted-foreground" : diff > 0 ? "font-semibold text-success-ink" : "font-semibold text-error-ink"}>
                          {diff > 0 ? "+" : ""}{diff.toLocaleString("pt-AO")} {unidade}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {formatKz(sistema * toNum(m.custo_unit))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {lista.length === 0 && (
          <div className="rounded-xl border border-dashed border-border py-10 text-center">
            <Icon name="search_off" className="mb-2 block text-3xl text-muted-foreground mx-auto" />
            <p className="text-sm font-medium text-foreground">Sem artigos para mostrar</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {materiais.length === 0 ? "Ainda não há artigos registados no stock." : "Nenhum artigo corresponde à pesquisa."}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
