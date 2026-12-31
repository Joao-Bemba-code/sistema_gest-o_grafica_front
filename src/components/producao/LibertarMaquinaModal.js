"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import { FormField } from "@/components/ui/FormField";
import SeletorColaboradorSghr from "@/components/SeletorColaboradorSghr";

function agoraLocal(offsetMin = 0) {
  const d = new Date(Date.now() + offsetMin * 60000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function LibertarMaquinaModal({ open, op, maquinas, onClose, onConfirm, nomeUsuario }) {
  const [maquinaNome, setMaquinaNome] = useState("");
  const [operador, setOperador] = useState(nomeUsuario || "");
  const [operadorSghr, setOperadorSghr] = useState(null);
  const [inicio, setInicio] = useState(() => agoraLocal());
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  const operacionais = (Array.isArray(maquinas) ? maquinas : []).filter((m) => m.estado === "operacional");

  const confirmar = async () => {
    if (!maquinaNome) {
      setErro("Selecione o operacional para a produção");
      return;
    }
    setErro("");
    setSubmetendo(true);
    const ok = await onConfirm({
      maquina: maquinaNome,
      operador: operador.trim() || null,
      operador_sghr_id: operadorSghr?.id || null,
      data_inicio: inicio || new Date().toISOString(),
    });
    setSubmetendo(false);
    if (ok) {
      onClose();
      setMaquinaNome("");
      setOperador(nomeUsuario || "");
      setOperadorSghr(null);
      setInicio(agoraLocal());
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Libertar para o operacional"
      icon="print"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo}>
            <Icon name="rocket_launch" className="text-lg" /> Libertar para produção
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="bg-muted/50 rounded-[14px] p-4 space-y-1 border border-border/60 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">OP #{op?.id}</p>
            <Badge variant="success">Materiais libertados</Badge>
          </div>
          <p className="text-base font-bold text-foreground">{op?.produto || "—"}</p>
          <p className="text-xs text-muted-foreground">
            Cliente: <strong>{op?.cliente || "—"}</strong> • Quantidade: <strong>{op?.quantidade || "—"}</strong>
          </p>
        </div>

        <FormField label="Operacional">
          <select value={maquinaNome} onChange={(e) => setMaquinaNome(e.target.value)} className={inputCls}>
            <option value="">Seleccionar operacional disponível...</option>
            {operacionais.map((m) => (
              <option key={m.id} value={m.nome_comum}>{m.nome_comum}{m.localizacao ? ` — ${m.localizacao}` : ""}</option>
            ))}
          </select>
          {operacionais.length === 0 && (
            <p className="text-xs text-warning-ink">
              Nenhum operacional disponível. Registe a máquina no parque de máquinas.
            </p>
          )}
        </FormField>

        <FormField label="Operador">
          <SeletorColaboradorSghr
            selecionado={operadorSghr}
            nomeManual={operador}
            onSelecionar={(c) => {
              setOperadorSghr(c);
              setOperador(c.nome_completo || "");
            }}
            onLimparSelecao={() => setOperadorSghr(null)}
            onNomeManual={(nome) => {
              setOperadorSghr(null);
              setOperador(nome);
            }}
            placeholder="Pesquisar operador do RH (ou escrever)"
          />
        </FormField>

        <FormField label="Início previsto">
          <input type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} className={inputCls} />
        </FormField>

        {erro && (
          <p role="alert" className="flex items-center gap-2 text-xs font-semibold text-error-ink bg-error/10 rounded-[14px] border border-error/25 px-3 py-3">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}