"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import { Badge, Frame, FramePanel, BotaoVariante, Paginacao } from "@/components/suporte/ui";
import { listarPedidosDemonstracao } from "@/services/suporte";
import { LuX, LuInbox, LuListFilter } from "react-icons/lu";

function formatarDataHora(valor) {
  if (!valor) return "—";
  try {
    return new Date(valor).toLocaleString("pt-PT", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function SuportePedidosPage() {
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(25);
  const [busca, setBusca] = useState("");
  const [buscaInput, setBuscaInput] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setBusca(buscaInput.trim());
      setPagina(1);
    }, 350);
    return () => clearTimeout(t);
  }, [buscaInput]);

  useEffect(() => {
    let ativo = true;

    (async () => {
      try {
        const data = await listarPedidosDemonstracao({
          pagina,
          limite,
          ...(busca ? { busca } : {}),
        });
        if (!ativo) return;
        setItens(data.itens || []);
        setTotal(data.total || 0);
        setErro(null);
      } catch (e) {
        if (!ativo) return;
        setErro(e?.response?.data?.erro || "Não foi possível carregar os pedidos.");
        setItens([]);
        setTotal(0);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();

    return () => {
      ativo = false;
    };
  }, [pagina, limite, busca]);

  const temFiltro = !!busca;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <Frame
        titulo="Pedidos de demonstração"
        descricao="Pedidos enviados através da landing page pública"
        label="Pedidos de demonstração"
      >
        <FramePanel>
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div role="group" className="flex w-fit items-stretch">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-muted-foreground">
                  <LuListFilter className="size-3.5" />
                  Nome / empresa / email
                </div>
                <div className="flex h-8 items-center rounded-lg border border-l-0 border-border bg-background px-2.5 text-sm text-muted-foreground">
                  contém
                </div>
                <div className="relative flex h-8 min-w-0 w-44 items-center rounded-lg border border-l-0 border-border bg-background">
                  <input
                    type="text"
                    placeholder="Pesquisar..."
                    value={buscaInput}
                    onChange={(e) => setBuscaInput(e.target.value)}
                    aria-label="Procurar pedidos"
                    className="h-8 w-full min-w-0 rounded-r-lg border-0 bg-transparent px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                  />
                  {buscaInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setBuscaInput("");
                        setBusca("");
                      }}
                      aria-label="Limpar pesquisa"
                      className="absolute right-0.5 flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <LuX className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {temFiltro && (
              <BotaoVariante
                onClick={() => {
                  setBuscaInput("");
                  setBusca("");
                }}
              >
                <LuX className="size-4" />
                Limpar
              </BotaoVariante>
            )}
          </div>
        </FramePanel>

        {erro && (
          <FramePanel className="flex items-center gap-2 border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <Icon name="error" className="shrink-0 text-base" />
            {erro}
          </FramePanel>
        )}

        <FramePanel className="overflow-hidden shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left align-middle text-sm font-normal text-foreground">
              <thead>
                <tr>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Data</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Nome</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Empresa</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Email</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Telefone</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Mensagem</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Estado</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="border-b border-border px-2 py-1.5 last:border-0">
                        <div className="h-5 rounded bg-muted" />
                      </td>
                    </tr>
                  ))
                ) : itens.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-16 text-center">
                      <LuInbox className="mx-auto mb-3 size-10 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">
                        {temFiltro
                          ? "Nenhum pedido corresponde aos filtros."
                          : "Ainda não há pedidos de demonstração."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  itens.map((p, idx) => (
                    <tr
                      key={p.id}
                      className={`transition-colors hover:bg-muted/40 ${
                        idx < itens.length - 1 ? "[&>td]:border-b [&>td]:border-border" : ""
                      }`}
                    >
                      <td className="truncate px-2 py-1.5 align-middle text-xs tabular-nums text-muted-foreground">
                        {formatarDataHora(p.criado_em)}
                      </td>
                      <td className="truncate px-2 py-1.5 align-middle text-xs font-semibold text-foreground">
                        {p.nome}
                      </td>
                      <td className="truncate px-2 py-1.5 align-middle text-sm text-muted-foreground">
                        {p.empresa}
                      </td>
                      <td className="truncate px-2 py-1.5 align-middle text-xs text-muted-foreground">
                        <a href={`mailto:${p.email}`} className="hover:underline">
                          {p.email}
                        </a>
                      </td>
                      <td className="truncate px-2 py-1.5 align-middle text-xs text-muted-foreground">
                        {p.telefone || "—"}
                      </td>
                      <td className="max-w-[360px] px-2 py-1.5 align-middle text-xs text-muted-foreground">
                        <span className="line-clamp-3" title={p.mensagem || ""}>
                          {p.mensagem || "—"}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 align-middle">
                        <Badge variant={p.estado === "novo" ? "info" : "default"}>
                          {p.estado || "novo"}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Paginacao
            total={total}
            pagina={pagina}
            limite={limite}
            onLimite={(v) => {
              setLimite(v);
              setPagina(1);
            }}
          />
        </FramePanel>
      </Frame>
    </div>
  );
}
