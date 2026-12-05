"use client";

import { useState, useEffect, useCallback } from "react";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import Modal from "@/components/Modal";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { ListSkeleton } from "@/components/Skeleton";
import { inputCls } from "@/lib/estoque";
import {
  listarUnidadesNegocio,
  criarUnidadeNegocio,
  atualizarUnidadeNegocio,
  removerUnidadeNegocio,
} from "@/services/unidadesNegocio";

export default function UnidadesNegocioPage() {
  const { addToast } = useToast();
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [modal, setModal] = useState({ aberto: false, id: null });
  const [form, setForm] = useState({ nome: "", descricao: "", ativo: true });
  const [salvando, setSalvando] = useState(false);
  const [eliminar, setEliminar] = useState(null);
  const [deletando, setDeletando] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setLista(await listarUnidadesNegocio());
    } catch {
      addToast?.("Erro ao carregar unidades de negócio", "error");
    } finally {
      setCarregando(false);
    }
  }, [addToast]);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const dados = await listarUnidadesNegocio();
        if (ativo) setLista(dados);
      } catch {
        if (ativo) addToast?.("Erro ao carregar unidades de negócio", "error");
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => { ativo = false; };
  }, [addToast]);

  const abrirNova = () => {
    setModal({ aberto: true, id: null });
    setForm({ nome: "", descricao: "", ativo: true });
  };
  const abrirEdicao = (u) => {
    setModal({ aberto: true, id: u.id });
    setForm({ nome: u.nome || "", descricao: u.descricao || "", ativo: u.ativo !== false });
  };

  const aoSubmeter = async (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return addToast?.("Nome é obrigatório", "error");
    if (salvando) return;
    setSalvando(true);
    try {
      const payload = { nome: form.nome.trim(), descricao: form.descricao.trim(), ativo: form.ativo };
      if (modal.id) await atualizarUnidadeNegocio(modal.id, payload);
      else await criarUnidadeNegocio(payload);
      addToast?.(modal.id ? "Unidade actualizada" : "Unidade criada", "success");
      setModal({ aberto: false, id: null });
      await carregar();
    } catch (err) {
      addToast?.(err.response?.data?.erro || "Erro na operação", "error");
    } finally {
      setSalvando(false);
    }
  };

  const confirmarEliminacao = async () => {
    if (!eliminar) return;
    setDeletando(true);
    try {
      await removerUnidadeNegocio(eliminar.id);
      setLista((prev) => prev.filter((u) => u.id !== eliminar.id));
      addToast?.("Unidade removida", "success");
      setEliminar(null);
    } catch (err) {
      addToast?.(err.response?.data?.erro || "Erro ao remover", "error");
    } finally {
      setDeletando(false);
    }
  };

  if (carregando) return <ListSkeleton count={4} />;

  return (
    <div className="space-y-6">
      <div className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Unidades de Negócio</h1>
          <p className="mt-1 text-sm text-muted-foreground">Crie e gira as unidades de negócio da sua empresa. Cada empresa tem as suas próprias unidades.</p>
        </div>
        <Button onClick={abrirNova}>
          <Icon name="add" className="text-lg" /> Nova Unidade
        </Button>
      </div>

      {lista.length === 0 ? (
        <div className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] p-10 text-center">
          <Icon name="business" className="text-4xl text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Ainda não existem unidades de negócio. Crie a primeira.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {lista.map((u) => (
            <div key={u.id} className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] p-5 space-y-3 transition-colors hover:bg-muted/30">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">{u.nome}</h3>
                  {u.descricao && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{u.descricao}</p>}
                </div>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${u.ativo !== false ? "bg-success/15 text-success-ink" : "bg-muted text-muted-foreground"}`}>
                  {u.ativo !== false ? "Activa" : "Inactiva"}
                </span>
              </div>
              <div className="flex justify-end gap-1 pt-2 border-t border-border">
                <Button variant="outline" size="sm" onClick={() => abrirEdicao(u)}>
                  <Icon name="edit" className="text-sm" /> Editar
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setEliminar(u)} className="text-destructive">
                  <Icon name="delete" className="text-sm" /> Remover
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal.aberto} onClose={() => setModal({ aberto: false, id: null })} title={modal.id ? "Editar Unidade" : "Nova Unidade de Negócio"} icon="business" size="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setModal({ aberto: false, id: null })}>Cancelar</Button>
            <Button type="submit" form="form-unidade" loading={salvando}>
              <Icon name="save" className="text-lg" /> Guardar
            </Button>
          </>
        }>
        <form id="form-unidade" onSubmit={aoSubmeter} className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">Nome *</span>
            <input required value={form.nome} onChange={(e) => setForm((p) => ({ ...p, nome: e.target.value }))} className={inputCls} placeholder="Ex.: Artes Gráficas" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">Descrição</span>
            <textarea value={form.descricao} onChange={(e) => setForm((p) => ({ ...p, descricao: e.target.value }))} className={`${inputCls} min-h-[60px]`} placeholder="Descrição da unidade..." />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.ativo} onChange={(e) => setForm((p) => ({ ...p, ativo: e.target.checked }))} className="w-4 h-4 accent-primary" />
            <span className="text-foreground">Activa</span>
          </label>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(eliminar)} onClose={() => setEliminar(null)} onConfirm={confirmarEliminacao} loading={deletando} title="Remover unidade"
        description={eliminar ? `Remover a unidade "${eliminar.nome}"?` : ""} />
    </div>
  );
}