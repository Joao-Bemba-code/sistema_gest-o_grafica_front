"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { getUsuario } from "@/services/auth";
import { pedirPermissaoNotificacoes, permissaoNotificacoes } from "@/lib/notificacoesNavegador";

const CHAVE = "sigraf-avisos-pergunta";

function chavePergunta() {
  const org = getUsuario()?.organizacao_id;
  return org != null ? `${CHAVE}-org-${org}` : CHAVE;
}

// Ao entrar (login), pergunta uma vez se o utilizador quer receber avisos no
// navegador. Se já respondeu, ou se o navegador já tem permissão, não pergunta.
export default function AvisosNavegador() {
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (permissaoNotificacoes() !== "default") return;
      try {
        if (window.localStorage.getItem(chavePergunta()) === "1") return;
      } catch {
        // sem armazenamento: pergunta na mesma
      }
      setAberto(true);
    }, 1500);
    return () => window.clearTimeout(t);
  }, []);

  const responder = async (permitir) => {
    try {
      window.localStorage.setItem(chavePergunta(), "1");
    } catch {
      // ignora
    }
    if (permitir) await pedirPermissaoNotificacoes();
    setAberto(false);
  };

  return (
    <Modal
      open={aberto}
      onClose={() => responder(false)}
      title="Avisos do sistema"
      icon="notifications"
      size="sm"
      centralizado
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => responder(false)}>
            Agora não
          </Button>
          <Button type="button" onClick={() => responder(true)}>
            <Icon name="check" className="text-lg" /> Permitir
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon name="notifications" className="text-xl" />
        </span>
        <div className="min-w-0 flex-1 space-y-2 pt-1">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Quer receber um aviso no ecrã quando algo acontece no sistema?
          </p>
          <p className="text-xs text-muted-foreground">
            Recebe apenas avisos dos módulos que tem permissão de ver. Pode mudar isto no sino, no topo.
          </p>
        </div>
      </div>
    </Modal>
  );
}
