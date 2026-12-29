"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { inputCls, formatKz, toNum } from "@/lib/estoque";
import { useToast } from "@/components/Toast";
import { gerarInventarioPdf } from "@/lib/patrimonioPdf";

const CHAVE_RASCUNHO = "kamgest.patrimonio.inventario.rascunho";

const OPCOES = [
  { valor: "", label: "Por contar" },
  { valor: "ok", label: "Confirmado" },
  { valor: "falta", label: "Em falta" },
];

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

// Inventário físico do património: o utilizador confirma cada bem que encontra
// na contagem. Pode guardar o rascunho e continuar mais tarde.
export default function InventarioBensModal({ open, onClose, bens = [], org = {} }) {
  const { addToast } = useToast();
  const [busca, setBusca] = useState("");
  // `rascunho` é a última contagem guardada; `contagens` é o que está no ecrã.
  // Fechar sem guardar devolve o ecrã ao rascunho.
  const [rascunho, setRascunho] = useState(lerRascunho);
  const [contagens, setContagens] = useState(lerRascunho);
  const [guardando, setGuardando] = useState(false);

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const base = bens.filter((b) => {
      if (!termo) return true;
      return [b.codigo, b.nome, b.categoria, b.localizacao, b.responsavel_guarda, b.proprietario]
        .join(" ")
        .toLowerCase()
        .includes(termo);
    });
    return [...base].sort((a, b) => String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt"));
  }, [bens, busca]);

  const resumo = useMemo(() => {
    let confirmados = 0;
    let falta = 0;
    let valor = 0;
    for (const b of lista) {
      valor += toNum(b.valor_aquisicao);
      const c = contagens[b.id];
      if (c === "ok") confirmados += 1;
      if (c === "falta") falta += 1;
    }
    return { confirmados, falta, contados: confirmados + falta, valor };
  }, [lista, contagens]);

  const setContagem = (id, valor) => setContagens((p) => ({ ...p, [id]: valor }));

  const fechar = () => {
    setContagens(rascunho);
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
    if (resumo.contados === 0) return;
    setGuardando(true);
    try {
      try {
        window.localStorage.setItem(
          CHAVE_RASCUNHO,
          JSON.stringify({ contagens, guardadoEm: new Date().toISOString() })
        );
      } catch {
        // sem localStorage disponível, a contagem mantém-se em memória
      }
      setRascunho(contagens);
      addToast("Contagem do inventário guardada", "success");
      return true;
    } catch {
      addToast("Erro ao guardar a contagem do inventário", "error");
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const kpis = [
    { label: "Bens", valor: String(lista.length), icon: "category" },
    { label: "Confirmados", valor: String(resumo.confirmados), icon: "fact_check" },
    { label: "Em falta", valor: String(resumo.falta), icon: "warning" },
    { label: "Valor", valor: formatKz(resumo.valor), icon: "payments" },
  ];

  return (
    <Modal
      open={open}
      onClose={fechar}
      title="Inventário físico"
      description="Confirme cada bem que encontra na contagem. Pode guardar o rascunho e continuar mais tarde."
      icon="inventory"
      size="full"
      footer={
        <>
          <Button variant="outline" onClick={() => gerarInventarioPdf(lista, org, contagens)}>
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
              <p className="mt-1 text-lg font-semibold tabular-nums tracking-tight text-foreground">{k.valor}</p>
            </div>
          ))}
        </div>

        <p className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          <Icon name="info" className="mt-0.5 shrink-0 text-base" />
          A contagem só fica guardada quando carregar em &quot;Guardar rascunho&quot;. Se fechar sem guardar, a contagem volta ao último rascunho.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground" />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className={`${inputCls} pl-9`}
              placeholder="Pesquisar por código, descrição, categoria ou localização..."
              aria-label="Pesquisar no inventário"
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {lista.length} de {bens.length} bens
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-3 py-2 font-semibold">Código</th>
                <th className="px-3 py-2 font-semibold">Bem</th>
                <th className="px-3 py-2 font-semibold">Categoria</th>
                <th className="px-3 py-2 font-semibold">Localização</th>
                <th className="px-3 py-2 text-right font-semibold">Valor</th>
                <th className="px-3 py-2 font-semibold">Contagem</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((b) => {
                const c = contagens[b.id] || "";
                return (
                  <tr key={b.id} className="border-b border-border/60 last:border-0">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs tabular-nums">{b.codigo || `BEM-${b.id}`}</td>
                    <td className="max-w-64 px-3 py-2">
                      <p className="truncate font-medium text-foreground">{b.nome || "Bem sem descrição"}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {b.propriedade === "terceiro" ? "De terceiro" : b.propriedade === "estado" ? "Do Estado" : "Próprio (empresa)"}
                        {b.propriedade !== "proprio" && b.proprietario ? ` (${b.proprietario})` : ""}
                        {" · "}
                        {b.posse === "colaborador" ? "Com colaborador" : b.posse === "terceiro" ? "Com terceiro" : "Na empresa"}
                        {" · "}
                        {b.responsavel_guarda || "—"}
                      </p>
                    </td>
                    <td className="px-3 py-2 text-xs uppercase text-muted-foreground">{b.categoria || "—"}</td>
                    <td className="max-w-48 px-3 py-2">
                      <span className="block truncate text-muted-foreground">{b.localizacao || "—"}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {formatKz(toNum(b.valor_aquisicao))}
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={c}
                        onChange={(e) => setContagem(b.id, e.target.value)}
                        aria-label={`Contagem de ${b.nome || b.codigo || "bem"}`}
                        className={`${inputCls} h-8 w-36 ${c === "falta" ? "text-error-ink" : c === "ok" ? "text-success-ink" : ""}`}
                      >
                        {OPCOES.map((o) => (
                          <option key={o.valor} value={o.valor}>{o.label}</option>
                        ))}
                      </select>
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
            <p className="text-sm font-medium text-foreground">Sem bens para mostrar</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {bens.length === 0 ? "Ainda não há bens registados no património." : "Nenhum bem corresponde à pesquisa."}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
