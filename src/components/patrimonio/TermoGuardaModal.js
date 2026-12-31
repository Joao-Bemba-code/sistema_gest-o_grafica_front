"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { inputCls, toNum } from "@/lib/estoque";
import SeletorColaboradorSghr from "@/components/SeletorColaboradorSghr";
import { colaboradorParaVinculo } from "@/services/colaboradoresSghr";

const ESTADOS_ENTREGA = [
  { valor: "novo", label: "Novo" },
  { valor: "bom", label: "Bom" },
  { valor: "com_marcas", label: "Com marcas de uso" },
];

export default function TermoGuardaModal({ open, bem, guardando, onClose, onConfirm }) {
  const [form, setForm] = useState(() => ({
    colaborador_sghr_id: "",
    colaborador_nome: "",
    colaborador_numero: "",
    colaborador_cargo: "",
    colaborador_departamento: "",
    acessorios: "",
    valor_referencia: bem?.valor_aquisicao ?? "",
    estado_entrega: "bom",
    data_entrega: new Date().toISOString().slice(0, 10),
    entregue_por: "",
    observacoes: "",
  }));
  const [colaborador, setColaborador] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const ligadoRh = !!form.colaborador_sghr_id;
  // Só bloqueia os campos que o RH realmente preencheu: se o SGHR não tiver
  // departamento/unidade (ou outro campo) preenchido, o utilizador pode
  // completá-lo à mão sem desligar o colaborador do RH.
  const bloqueadoPeloRh = (valor) => ligadoRh && !!String(valor || "").trim();

  const selecionarColaborador = (c) => {
    const v = colaboradorParaVinculo(c);
    if (!v) return;
    setColaborador(c);
    setForm((f) => ({
      ...f,
      colaborador_sghr_id: v.sghr_id,
      colaborador_nome: v.nome_completo,
      colaborador_numero: v.numero_colaborador,
      colaborador_cargo: v.cargo,
      colaborador_departamento: v.departamento,
    }));
  };

  const limparSelecao = () => {
    setColaborador(null);
    setForm((f) => ({
      ...f,
      colaborador_sghr_id: "",
      colaborador_nome: "",
      colaborador_numero: "",
      colaborador_cargo: "",
      colaborador_departamento: "",
    }));
  };

  const definirNomeManual = (nome) => {
    setColaborador(null);
    setForm((f) => ({ ...f, colaborador_sghr_id: "", colaborador_nome: nome }));
  };

  const submeter = (e) => {
    e.preventDefault();
    if (!form.colaborador_nome.trim()) return;
    onConfirm({
      ...form,
      colaborador_sghr_id: form.colaborador_sghr_id || null,
      colaborador_nome: form.colaborador_nome.trim(),
      valor_referencia: toNum(form.valor_referencia),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Termo de responsabilidade de guarda"
      description={bem ? `${bem.codigo || `BEM-${bem.id}`} · ${bem.nome}` : ""}
      icon="assignment_ind"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="termo-guarda-form" loading={guardando}>
            Emitir termo
          </Button>
        </>
      }
    >
      <form id="termo-guarda-form" onSubmit={submeter} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">
            Colaborador (fiel depositário)
          </span>
          <SeletorColaboradorSghr
            selecionado={colaborador}
            nomeManual={form.colaborador_nome}
            onSelecionar={selecionarColaborador}
            onLimparSelecao={limparSelecao}
            onNomeManual={definirNomeManual}
            placeholder="Pesquisar colaborador do RH (nome, nº, cargo...)"
            required
          />
          <span className="text-[11px] text-muted-foreground">
            Escolha o colaborador no cadastro do RH para preencher automaticamente o número,
            o cargo e o departamento. Os campos que o RH não tiver preenchidos ficam editáveis
            para completar à mão. Se não existir no RH, pode escrever o nome manualmente.
          </span>
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Nº de funcionário</span>
          <input
            className={`${inputCls} ${bloqueadoPeloRh(form.colaborador_numero) ? "bg-muted/50 text-muted-foreground" : ""}`}
            value={form.colaborador_numero}
            onChange={(e) => set("colaborador_numero", e.target.value)}
            readOnly={bloqueadoPeloRh(form.colaborador_numero)}
            placeholder="Ex.: 042"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Cargo / função</span>
          <input
            className={`${inputCls} ${bloqueadoPeloRh(form.colaborador_cargo) ? "bg-muted/50 text-muted-foreground" : ""}`}
            value={form.colaborador_cargo}
            onChange={(e) => set("colaborador_cargo", e.target.value)}
            readOnly={bloqueadoPeloRh(form.colaborador_cargo)}
            placeholder="Ex.: Operador de impressão"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Departamento / unidade</span>
          <input
            className={`${inputCls} ${bloqueadoPeloRh(form.colaborador_departamento) ? "bg-muted/50 text-muted-foreground" : ""}`}
            value={form.colaborador_departamento}
            onChange={(e) => set("colaborador_departamento", e.target.value)}
            readOnly={bloqueadoPeloRh(form.colaborador_departamento)}
            placeholder="Ex.: Produção"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Data de entrega</span>
          <input type="date" className={inputCls} value={form.data_entrega} onChange={(e) => set("data_entrega", e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Acessórios incluídos</span>
          <input className={inputCls} value={form.acessorios} onChange={(e) => set("acessorios", e.target.value)} placeholder="Ex.: Cabo de alimentação, pedal, manual" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Estado na entrega</span>
          <select className={inputCls} value={form.estado_entrega} onChange={(e) => set("estado_entrega", e.target.value)}>
            {ESTADOS_ENTREGA.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Valor de referência (Kz)</span>
          <input type="number" min="0" step="0.01" className={inputCls} value={form.valor_referencia} onChange={(e) => set("valor_referencia", e.target.value)} placeholder="0" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Entregue por (Património)</span>
          <input className={inputCls} value={form.entregue_por} onChange={(e) => set("entregue_por", e.target.value)} placeholder="Deixe vazio para usar o utilizador atual" />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Observações</span>
          <textarea rows={3} className={inputCls} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} placeholder="Notas adicionais..." />
        </label>
      </form>
    </Modal>
  );
}
