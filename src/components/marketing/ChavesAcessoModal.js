"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import { buscarConfiguracaoMarketing, guardarConfiguracaoMarketing } from "@/services/marketing";

// Chaves de acesso às redes sociais da própria organização. Os tokens já
// guardados nunca chegam ao browser: mostram-se apenas mascarados.
export default function ChavesAcessoModal({ open, onClose, onGuardado }) {
  const [estado, setEstado] = useState(null);
  const [form, setForm] = useState({ meta_access_token: "", ig_user_id: "", tiktok_access_token: "" });
  const [apagar, setApagar] = useState({ meta: false, tiktok: false });
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    let activo = true;
    (async () => {
      setCarregando(true);
      try {
        const d = await buscarConfiguracaoMarketing();
        if (!activo) return;
        setEstado(d);
        setForm((f) => ({ ...f, ig_user_id: d.ig_user_id || "" }));
      } catch (e) {
        if (activo) setErro(e.response?.data?.erro || "Erro ao ler as chaves de acesso");
      } finally {
        if (activo) setCarregando(false);
      }
    })();
    return () => { activo = false; };
  }, [open]);

  const guardar = async () => {
    setErro("");
    setGuardando(true);
    try {
      const dados = {
        ig_user_id: form.ig_user_id,
        apagar_meta: apagar.meta,
        apagar_tiktok: apagar.tiktok,
      };
      if (form.meta_access_token.trim()) dados.meta_access_token = form.meta_access_token.trim();
      if (form.tiktok_access_token.trim()) dados.tiktok_access_token = form.tiktok_access_token.trim();
      const novo = await guardarConfiguracaoMarketing(dados);
      setEstado(novo);
      setForm({ meta_access_token: "", ig_user_id: novo.ig_user_id || "", tiktok_access_token: "" });
      setApagar({ meta: false, tiktok: false });
      if (onGuardado) onGuardado();
      onClose();
    } catch (e) {
      setErro(e.response?.data?.erro || "Erro ao guardar as chaves de acesso");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chaves de acesso às redes sociais"
      icon="key"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={guardar} loading={guardando} disabled={carregando}>
            <Icon name="check" className="text-lg" /> Guardar chaves
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Estas chaves são só da sua organização. As visualizações e os visualizadores lidos
          vêm sempre das contas donas destas chaves.
        </p>

        <FormField
          label="Token do Facebook / Instagram (Meta)"
          hint={
            estado?.meta_definido
              ? `Guardado: ${estado.meta_final}. Deixe vazio para manter.`
              : "Page access token da sua Página, com a permissão read_insights."
          }
        >
          <input
            type="password"
            value={form.meta_access_token}
            onChange={(e) => setForm((f) => ({ ...f, meta_access_token: e.target.value }))}
            className={inputCls}
            placeholder={estado?.meta_definido ? "••••••••" : "Cole aqui o token da Meta"}
            autoComplete="off"
          />
        </FormField>
        {estado?.meta_definido && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={apagar.meta} onChange={(e) => setApagar((a) => ({ ...a, meta: e.target.checked }))} />
            Apagar o token da Meta guardado
          </label>
        )}

        <FormField label="ID da conta do Instagram" hint="Conta profissional ligada à mesma Página. Ex.: 17841400000000000.">
          <input
            value={form.ig_user_id}
            onChange={(e) => setForm((f) => ({ ...f, ig_user_id: e.target.value }))}
            className={inputCls}
            placeholder="ID da conta profissional"
          />
        </FormField>

        <FormField
          label="Token do TikTok"
          hint={
            estado?.tiktok_definido
              ? `Guardado: ${estado.tiktok_final}. Deixe vazio para manter.`
              : "Token com o escopo video.list. Só é preciso para publicações do TikTok."
          }
        >
          <input
            type="password"
            value={form.tiktok_access_token}
            onChange={(e) => setForm((f) => ({ ...f, tiktok_access_token: e.target.value }))}
            className={inputCls}
            placeholder={estado?.tiktok_definido ? "••••••••" : "Cole aqui o token do TikTok"}
            autoComplete="off"
          />
        </FormField>
        {estado?.tiktok_definido && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={apagar.tiktok} onChange={(e) => setApagar((a) => ({ ...a, tiktok: e.target.checked }))} />
            Apagar o token do TikTok guardado
          </label>
        )}

        {erro && (
          <p role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-3 py-2.5 text-xs font-semibold text-destructive">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}
