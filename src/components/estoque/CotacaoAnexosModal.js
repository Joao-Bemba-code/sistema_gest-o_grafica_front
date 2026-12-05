"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { anexarFicheiros, abrirAnexo, removerAnexo } from "@/services/cotacoes";

export default function CotacaoAnexosModal({ cotacao, open, onClose, onMudou }) {
  const [ficheiros, setFicheiros] = useState([]);
  const [aEnviar, setAEnviar] = useState(false);
  const [erro, setErro] = useState("");

  const enviar = async () => {
    if (!cotacao || !ficheiros.length) return;
    setAEnviar(true); setErro("");
    try {
      await anexarFicheiros(cotacao.id, ficheiros);
      setFicheiros([]);
      await onMudou?.();
    } catch (e) {
      setErro(e?.response?.data?.erro || "Erro ao anexar ficheiros");
    } finally {
      setAEnviar(false);
    }
  };

  const apagar = async (anexoId) => {
    setErro("");
    try { await removerAnexo(anexoId); await onMudou?.(); }
    catch (e) { setErro(e?.response?.data?.erro || "Erro ao remover anexo"); }
  };

  const anexos = cotacao?.anexos || [];

  return (
    <Modal open={open} onClose={onClose} title={cotacao ? `Anexos — ${cotacao.numero}` : "Anexos"} icon="attach_file" footer={<Button type="button" variant="secondary" onClick={onClose}>Fechar</Button>}>
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">Ficheiros da cotação (PDF/imagem). Guardados no sistema.</p>
        <div className="space-y-2">
          {anexos.length === 0 && <p className="text-sm text-muted-foreground">Sem anexos.</p>}
          {anexos.map((a) => (
            <div key={a.id} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
              <button type="button" className="flex min-w-0 items-center gap-2 text-left text-sm text-foreground hover:underline" onClick={() => abrirAnexo(a.id)}>
                <Icon name="description" className="text-base text-muted-foreground" />
                <span className="truncate">{a.nome_original}</span>
              </button>
              <button type="button" className="text-xs text-error-ink hover:underline" onClick={() => apagar(a.id)}>Remover</button>
            </div>
          ))}
        </div>
        <div className="space-y-2 border-t border-border pt-3">
          <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" className="block w-full text-sm" onChange={(e) => setFicheiros(Array.from(e.target.files || []))} />
          <Button type="button" onClick={enviar} loading={aEnviar} disabled={!ficheiros.length}>Anexar ficheiros</Button>
        </div>
        {erro && <p className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error-ink">{erro}</p>}
      </div>
    </Modal>
  );
}
