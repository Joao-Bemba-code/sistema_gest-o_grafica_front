"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import { inputCls } from "@/lib/formClasses";
import CredenciaisModal from "@/components/suporte/CredenciaisModal";
import {
  Badge,
  Frame,
  FramePanel,
  BotaoPrimario,
  BotaoVariante,
  IconeBotao,
  Paginacao,
} from "@/components/suporte/ui";
import {
  listarPedidosDemonstracao,
  listarPlanos,
  converterPedidoDemonstracao,
} from "@/services/suporte";
import { LuX, LuInbox, LuListFilter, LuUserPlus, LuArrowRight } from "react-icons/lu";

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

function varianteEstado(estado) {
  const e = String(estado || "novo").toLowerCase();
  if (e === "convertido") return "success";
  if (e === "contactado") return "warning";
  if (e === "fechado") return "destructive";
  return "info";
}

export default function SuportePedidosPage() {
  const router = useRouter();
  const [itens, setItens] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(25);
  const [busca, setBusca] = useState("");
  const [buscaInput, setBuscaInput] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const [planos, setPlanos] = useState([]);
  const [pedidoConverter, setPedidoConverter] = useState(null);
  const [form, setForm] = useState({ nome_organizacao: "", nome_admin: "", email_admin: "", plano_id: "", dias: "7" });
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState(null);
  const [credenciais, setCredenciais] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setBusca(buscaInput.trim());
      setPagina(1);
    }, 350);
    return () => clearTimeout(t);
  }, [buscaInput]);

  useEffect(() => {
    listarPlanos()
      .then((d) => setPlanos((d.itens || []).filter((p) => p.activo)))
      .catch(() => {});
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const data = await listarPedidosDemonstracao({
        pagina,
        limite,
        ...(busca ? { busca } : {}),
      });
      setItens(data.itens || []);
      setTotal(data.total || 0);
      setErro(null);
    } catch (e) {
      setErro(e?.response?.data?.erro || "Não foi possível carregar os pedidos.");
      setItens([]);
      setTotal(0);
    } finally {
      setCarregando(false);
    }
  }, [pagina, limite, busca]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const abrirConverter = (p) => {
    const teste = planos.find((pl) => /teste|demonstra/i.test(pl.nome || ""));
    const planoPadrao = teste || planos.find((pl) => pl.destaque) || planos[0];
    setForm({
      nome_organizacao: p.empresa || "",
      nome_admin: p.nome || "",
      email_admin: p.email || "",
      plano_id: planoPadrao ? String(planoPadrao.id) : "",
      dias: "7",
    });
    setErroModal(null);
    setPedidoConverter(p);
  };

  const submeterConversao = async (e) => {
    e.preventDefault();
    if (enviando || !pedidoConverter) return;
    setErroModal(null);
    if (!form.nome_organizacao.trim()) {
      setErroModal("Indique o nome da organização.");
      return;
    }
    if (!form.nome_admin.trim() || !form.email_admin.trim()) {
      setErroModal("Indique o nome e o email do administrador.");
      return;
    }
    setEnviando(true);
    try {
      const data = await converterPedidoDemonstracao(pedidoConverter.id, {
        nome_organizacao: form.nome_organizacao.trim(),
        nome_admin: form.nome_admin.trim(),
        email_admin: form.email_admin.trim(),
        dias: Number(form.dias) || 7,
        ...(form.plano_id ? { plano_id: form.plano_id } : {}),
      });
      setPedidoConverter(null);
      setCredenciais(
        data.credenciais
          ? { ...data.credenciais, data_fim: data.subscricao?.data_fim || null, dias: data.subscricao?.dias }
          : null
      );
      await carregar();
    } catch (err) {
      setErroModal(err?.response?.data?.erro || "Não foi possível criar a conta do cliente.");
    } finally {
      setEnviando(false);
    }
  };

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
            <table className="w-full min-w-[1060px] border-separate border-spacing-0 text-left align-middle text-sm font-normal text-foreground">
              <thead>
                <tr>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Data</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Nome</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Empresa</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Email</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Telefone</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Mensagem</th>
                  <th className="relative h-8 border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground">Estado</th>
                  <th className="relative h-8 border-b border-border px-2 text-right align-middle text-sm font-medium text-muted-foreground">Acções</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  [...Array(8)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={8} className="border-b border-border px-2 py-1.5 last:border-0">
                        <div className="h-5 rounded bg-muted" />
                      </td>
                    </tr>
                  ))
                ) : itens.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-16 text-center">
                      <LuInbox className="mx-auto mb-3 size-10 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">
                        {temFiltro
                          ? "Nenhum pedido corresponde aos filtros."
                          : "Ainda não há pedidos de demonstração."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  itens.map((p, idx) => {
                    const convertido = p.estado === "convertido" || !!p.organizacao_id;
                    return (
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
                          <Badge variant={varianteEstado(p.estado)}>
                            {p.estado || "novo"}
                          </Badge>
                        </td>
                        <td className="px-2 py-1.5 align-middle">
                          <div className="flex justify-end">
                            {convertido ? (
                              p.organizacao_id ? (
                                <BotaoVariante onClick={() => router.push(`/suporte/organizacoes/${p.organizacao_id}`)}>
                                  Ver organização
                                  <LuArrowRight className="size-3.5" />
                                </BotaoVariante>
                              ) : (
                                <span className="text-xs text-muted-foreground">Conta criada</span>
                              )
                            ) : (
                              <BotaoPrimario onClick={() => abrirConverter(p)}>
                                <LuUserPlus className="size-4" />
                                Criar conta
                              </BotaoPrimario>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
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

      {/* Modal: criar conta a partir do pedido */}
      <Modal
        open={Boolean(pedidoConverter)}
        onClose={() => setPedidoConverter(null)}
        title="Criar conta do cliente"
        description="Cria a organização e o administrador com senha automática."
        icon="person_add"
        size="md"
        footer={
          <>
            <BotaoVariante onClick={() => setPedidoConverter(null)} disabled={enviando}>
              Cancelar
            </BotaoVariante>
            <BotaoPrimario type="submit" form="form-converter" disabled={enviando}>
              {enviando ? <span className="spinner" /> : <><LuUserPlus className="size-4" /> Criar conta</>}
            </BotaoPrimario>
          </>
        }
      >
        <form id="form-converter" onSubmit={submeterConversao} className="space-y-4">
          <div className="flex flex-col gap-3">
            {[
              { campo: "nome_organizacao", rotulo: "Nome da organização", placeholder: "Ex.: Gráfica Kwanzas" },
              { campo: "nome_admin", rotulo: "Nome do administrador", placeholder: "Nome completo" },
              { campo: "email_admin", rotulo: "Email do administrador", placeholder: "admin@empresa.co.ao" },
            ].map((f) => (
              <div key={f.campo} className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  {f.rotulo}<span className="text-destructive"> *</span>
                </label>
                <input
                  type={f.campo === "email_admin" ? "email" : "text"}
                  placeholder={f.placeholder}
                  value={form[f.campo] || ""}
                  onChange={(e) => setForm((v) => ({ ...v, [f.campo]: e.target.value }))}
                  className={inputCls}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Plano <span className="font-normal text-muted-foreground">(módulos a que a organização tem acesso)</span>
            </label>
            <select
              value={form.plano_id || ""}
              onChange={(e) => setForm((v) => ({ ...v, plano_id: e.target.value }))}
              className={inputCls}
            >
              <option value="">Sem plano definido (todos os módulos)</option>
              {planos.map((pl) => (
                <option key={pl.id} value={pl.id}>{pl.nome}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Dias de teste
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={form.dias}
              onChange={(e) => setForm((v) => ({ ...v, dias: e.target.value }))}
              className={inputCls}
            />
            <p className="text-xs text-muted-foreground">
              Por omissão 7 dias. Quando o teste terminar, o acesso do cliente é bloqueado até o suporte reactivar.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground">
            A senha do administrador é gerada automaticamente e mostrada apenas uma vez no final.
          </div>

          {erroModal && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/15 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
              <Icon name="error" className="shrink-0 text-base" />
              {erroModal}
            </div>
          )}
        </form>
      </Modal>

      <CredenciaisModal
        open={!!credenciais}
        onClose={() => setCredenciais(null)}
        credenciais={credenciais}
        titulo="Conta criada — credenciais"
      />
    </div>
  );
}
