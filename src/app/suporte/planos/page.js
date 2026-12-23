"use client";

import { useCallback, useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/formClasses";
import { MODULOS } from "@/lib/permissoes";
import {
  Badge,
  Frame,
  FramePanel,
  BotaoPrimario,
  BotaoVariante,
  IconeBotao,
} from "@/components/suporte/ui";
import {
  listarPlanos,
  criarPlano,
  atualizarPlano,
  removerPlano,
} from "@/services/suporte";
import { LuPlus, LuPencil, LuPower, LuLayers, LuCheck } from "react-icons/lu";

const TODOS_MODULOS = MODULOS.map((m) => m.valor);

const FORM_VAZIO = {
  nome: "",
  subtitulo: "",
  descricao: "",
  preco_mensal: "",
  duracao_dias: 30,
  max_utilizadores: "",
  funcionalidades: "",
  modulos: [...TODOS_MODULOS],
  destaque: false,
  activo: true,
};

function formatarKz(valor) {
  const n = Number(valor) || 0;
  if (n <= 0) return "Sob consulta";
  try {
    return `${n.toLocaleString("pt-PT")} Kz`;
  } catch {
    return `${n} Kz`;
  }
}

function rotuloModulo(valor) {
  return MODULOS.find((m) => m.valor === valor)?.label || valor;
}

export default function SuportePlanosPage() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(FORM_VAZIO);
  const [enviando, setEnviando] = useState(false);
  const [erroModal, setErroModal] = useState(null);

  const carregar = useCallback(async () => {
    try {
      const data = await listarPlanos();
      setItens(data.itens || []);
      setErro(null);
    } catch (e) {
      setErro(e?.response?.data?.erro || "Não foi possível carregar os planos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const abrirNovo = () => {
    setEditando(null);
    setForm({ ...FORM_VAZIO, modulos: [...TODOS_MODULOS] });
    setErroModal(null);
    setModal(true);
  };

  const abrirEdicao = (plano) => {
    setEditando(plano);
    setForm({
      nome: plano.nome || "",
      subtitulo: plano.subtitulo || "",
      descricao: plano.descricao || "",
      preco_mensal: plano.preco_mensal ?? "",
      duracao_dias: plano.duracao_dias ?? 30,
      max_utilizadores: plano.max_utilizadores ?? "",
      funcionalidades: (plano.funcionalidades || []).join("\n"),
      modulos: Array.isArray(plano.modulos) ? [...plano.modulos] : [...TODOS_MODULOS],
      destaque: !!plano.destaque,
      activo: plano.activo !== false,
    });
    setErroModal(null);
    setModal(true);
  };

  const alternarModulo = (valor) => {
    setForm((f) => {
      const actual = new Set(f.modulos || []);
      if (actual.has(valor)) actual.delete(valor);
      else actual.add(valor);
      return { ...f, modulos: TODOS_MODULOS.filter((m) => actual.has(m)) };
    });
  };

  const todosSelecionados = (form.modulos || []).length === TODOS_MODULOS.length;

  const alternarTodos = () => {
    setForm((f) => ({
      ...f,
      modulos: todosSelecionados ? [] : [...TODOS_MODULOS],
    }));
  };

  const submeter = async (e) => {
    e.preventDefault();
    if (enviando) return;
    setErroModal(null);
    if (!form.nome.trim()) {
      setErroModal("Indique o nome do plano.");
      return;
    }
    if ((form.modulos || []).length === 0) {
      setErroModal("Selecione pelo menos um módulo para o plano.");
      return;
    }
    setEnviando(true);
    try {
      const payload = {
        nome: form.nome.trim(),
        subtitulo: form.subtitulo.trim(),
        descricao: form.descricao.trim(),
        preco_mensal: Number(form.preco_mensal) || 0,
        duracao_dias: Number(form.duracao_dias) || 30,
        max_utilizadores:
          form.max_utilizadores === "" || form.max_utilizadores === null
            ? null
            : Number(form.max_utilizadores),
        funcionalidades: form.funcionalidades
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean),
        modulos: form.modulos,
        destaque: !!form.destaque,
        activo: !!form.activo,
      };
      if (editando) await atualizarPlano(editando.id, payload);
      else await criarPlano(payload);
      setModal(false);
      await carregar();
    } catch (err) {
      setErroModal(err?.response?.data?.erro || "Não foi possível guardar o plano.");
    } finally {
      setEnviando(false);
    }
  };

  const desactivar = async (plano) => {
    if (!window.confirm(`Desactivar o plano "${plano.nome}"? Deixa de aparecer na landing page.`)) return;
    try {
      await removerPlano(plano.id);
      await carregar();
    } catch (err) {
      setErro(err?.response?.data?.erro || "Não foi possível desactivar o plano.");
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <Frame
        titulo="Planos"
        descricao="Planos comerciais da landing page e módulos permitidos às organizações"
        label="Planos"
        acao={
          <BotaoPrimario onClick={abrirNovo}>
            <LuPlus className="size-4" />
            Novo plano
          </BotaoPrimario>
        }
      >
        {erro && (
          <FramePanel className="flex items-center gap-2 border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <Icon name="error" className="shrink-0 text-base" />
            {erro}
          </FramePanel>
        )}

        <FramePanel className="overflow-hidden shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left align-middle text-sm text-foreground">
              <thead>
                <tr>
                  <th className="border-b border-border px-3 py-2 text-sm font-medium text-muted-foreground">Plano</th>
                  <th className="border-b border-border px-3 py-2 text-sm font-medium text-muted-foreground">Preço</th>
                  <th className="border-b border-border px-3 py-2 text-sm font-medium text-muted-foreground">Módulos</th>
                  <th className="border-b border-border px-3 py-2 text-sm font-medium text-muted-foreground">Estado</th>
                  <th className="border-b border-border px-3 py-2 text-right text-sm font-medium text-muted-foreground">Acções</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  [...Array(4)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5} className="border-b border-border px-3 py-2 last:border-0">
                        <div className="h-5 rounded bg-muted" />
                      </td>
                    </tr>
                  ))
                ) : itens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-16 text-center">
                      <LuLayers className="mx-auto mb-3 size-10 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">Ainda não há planos definidos.</p>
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
                      <td className="px-3 py-2.5 align-top">
                        <div className="flex items-center gap-2 font-medium text-foreground">
                          {p.nome}
                          {p.destaque && <Badge variant="info">Destaque</Badge>}
                        </div>
                        {p.subtitulo && (
                          <p className="mt-0.5 max-w-xs text-xs text-muted-foreground">{p.subtitulo}</p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="font-medium">{formatarKz(p.preco_mensal)}</div>
                        <div className="text-xs text-muted-foreground">
                          {p.duracao_dias} dias
                          {p.max_utilizadores ? ` · ${p.max_utilizadores} utilizadores` : " · utilizadores ilimitados"}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        {Array.isArray(p.modulos) ? (
                          <div className="flex max-w-md flex-wrap gap-1">
                            {p.modulos.length === 0 ? (
                              <span className="text-xs text-muted-foreground">Nenhum módulo</span>
                            ) : (
                              p.modulos.map((m) => (
                                <span
                                  key={m}
                                  className="rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
                                >
                                  {rotuloModulo(m)}
                                </span>
                              ))
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">Todos os módulos</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <Badge variant={p.activo ? "success" : "invert"}>
                          {p.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div className="flex justify-end gap-1">
                          <IconeBotao onClick={() => abrirEdicao(p)} title="Editar plano" aria-label={`Editar ${p.nome}`}>
                            <LuPencil className="size-4" />
                          </IconeBotao>
                          {p.activo && (
                            <IconeBotao
                              onClick={() => desactivar(p)}
                              title="Desactivar plano"
                              aria-label={`Desactivar ${p.nome}`}
                            >
                              <LuPower className="size-4" />
                            </IconeBotao>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </FramePanel>
      </Frame>

      <Modal
        open={modal}
        onClose={() => !enviando && setModal(false)}
        title={editando ? "Editar plano" : "Novo plano"}
        description="Define o preço, os benefícios e os módulos a que a organização terá acesso."
        size="md"
        footer={
          <>
            <BotaoVariante onClick={() => setModal(false)} disabled={enviando}>
              Cancelar
            </BotaoVariante>
            <BotaoPrimario type="submit" form="form-plano" disabled={enviando}>
              {enviando ? <span className="spinner" /> : <><LuCheck className="size-4" /> Guardar plano</>}
            </BotaoPrimario>
          </>
        }
      >
        <form id="form-plano" onSubmit={submeter} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-medium text-foreground">
                Nome do plano <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={form.nome}
                onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
                placeholder="Ex.: Essencial"
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-medium text-foreground">Subtítulo</label>
              <input
                type="text"
                value={form.subtitulo}
                onChange={(e) => setForm((f) => ({ ...f, subtitulo: e.target.value }))}
                placeholder="Para a gráfica que quer sair das folhas de cálculo."
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Preço mensal (Kz)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={form.preco_mensal}
                onChange={(e) => setForm((f) => ({ ...f, preco_mensal: e.target.value }))}
                placeholder="0 = sob consulta"
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Duração (dias)</label>
              <input
                type="number"
                min="1"
                value={form.duracao_dias}
                onChange={(e) => setForm((f) => ({ ...f, duracao_dias: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">Máx. utilizadores</label>
              <input
                type="number"
                min="1"
                value={form.max_utilizadores}
                onChange={(e) => setForm((f) => ({ ...f, max_utilizadores: e.target.value }))}
                placeholder="Vazio = ilimitados"
                className={inputCls}
              />
            </div>
            <div className="flex items-end gap-4 pb-1">
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={!!form.destaque}
                  onChange={(e) => setForm((f) => ({ ...f, destaque: e.target.checked }))}
                />
                Destaque
              </label>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={!!form.activo}
                  onChange={(e) => setForm((f) => ({ ...f, activo: e.target.checked }))}
                />
                Activo
              </label>
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-medium text-foreground">Descrição</label>
              <textarea
                rows={2}
                value={form.descricao}
                onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-medium text-foreground">
                Funcionalidades <span className="font-normal text-muted-foreground">(uma por linha)</span>
              </label>
              <textarea
                rows={4}
                value={form.funcionalidades}
                onChange={(e) => setForm((f) => ({ ...f, funcionalidades: e.target.value }))}
                placeholder={"3 utilizadores\nOrçamentos e encomendas"}
                className={inputCls}
              />
            </div>
          </div>

          <div className="rounded-lg border border-border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-foreground">Módulos permitidos</p>
                <p className="text-xs text-muted-foreground">
                  Os utilizadores da organização só acedem aos módulos aqui seleccionados, mesmo que o perfil deles permita mais.
                </p>
              </div>
              <button
                type="button"
                onClick={alternarTodos}
                className="shrink-0 text-xs font-medium text-primary hover:underline"
              >
                {todosSelecionados ? "Limpar" : "Seleccionar todos"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {MODULOS.map((m) => (
                <label key={m.valor} className="flex items-center gap-2 rounded-md px-1.5 py-1 text-sm text-foreground hover:bg-muted">
                  <input
                    type="checkbox"
                    checked={(form.modulos || []).includes(m.valor)}
                    onChange={() => alternarModulo(m.valor)}
                  />
                  {m.label}
                </label>
              ))}
            </div>
          </div>

          {erroModal && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/15 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
              <Icon name="error" className="shrink-0 text-base" />
              {erroModal}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
