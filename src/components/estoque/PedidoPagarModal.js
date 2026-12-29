"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls, toNum } from "@/lib/estoque";
import { FormField } from "@/components/ui/FormField";
import { listarContas } from "@/services/contasBancarias";

const METODOS = [
  { value: "transferencia", label: "Transferência" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "deposito", label: "Depósito" },
  { value: "ordem_saida", label: "Ordem de Saque" },
  { value: "multicaixa", label: "Multicaixa" },
  { value: "referencia", label: "Referência" },
  { value: "cheque", label: "Cheque" },
  { value: "tpa", label: "TPA" },
];

function hojeISO() {
  return new Date().toISOString().slice(0, 10);
}

function kz(v) {
  return toNum(v).toLocaleString("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Registo de pagamento de uma encomenda (ação do Financeiro). O pagamento gera
// sempre uma saída na Tesouraria e baixa o saldo da conta/banca escolhida.
export default function PedidoPagarModal({ open, pedido, onClose, onConfirm }) {
  const saldo = Math.max(0, toNum(pedido?.total) - toNum(pedido?.valor_pago));
  const [form, setForm] = useState(() => ({
    valor: String(saldo || ""),
    data_pagamento: hojeISO(),
    conta_bancaria_id: "",
    metodo_pagamento: "transferencia",
    referencia: "",
    observacoes: "",
  }));
  const [contas, setContas] = useState([]);
  const [carregandoContas, setCarregandoContas] = useState(false);
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  useEffect(() => {
    if (!open || !pedido) return;
    const restante = Math.max(0, toNum(pedido.total) - toNum(pedido.valor_pago));
    setForm({
      valor: String(restante || ""),
      data_pagamento: hojeISO(),
      conta_bancaria_id: pedido.conta_bancaria_id ? String(pedido.conta_bancaria_id) : "",
      metodo_pagamento: pedido.metodo_pagamento || "transferencia",
      referencia: "",
      observacoes: "",
    });
    setErro("");
    setCarregandoContas(true);
    listarContas({ ativo: "true" })
      .then((d) => {
        const lista = Array.isArray(d) ? d : d?.data ?? [];
        const activas = lista.filter((c) => c.ativo !== false);
        setContas(activas);
        // Se só existe uma conta activa, fica já selecionada.
        if (activas.length === 1) {
          setForm((p) => (p.conta_bancaria_id ? p : { ...p, conta_bancaria_id: String(activas[0].id) }));
        }
      })
      .catch(() => setContas([]))
      .finally(() => setCarregandoContas(false));
  }, [open, pedido]);

  const contaSel = contas.find((c) => String(c.id) === String(form.conta_bancaria_id)) || null;
  const valorNum = toNum(form.valor);
  const saldoDepois = contaSel ? toNum(contaSel.saldo_atual) - valorNum : null;

  const confirmar = async () => {
    setErro("");
    if (!(valorNum > 0)) { setErro("Informe um valor maior que zero"); return; }
    if (valorNum > saldo + 0.005) { setErro(`O pagamento não pode ultrapassar ${kz(saldo)} Kz (valor em falta)`); return; }
    if (!form.conta_bancaria_id) { setErro("Escolha o banco/conta de onde sai o pagamento"); return; }
    if (!form.data_pagamento) { setErro("Informe a data do pagamento"); return; }
    setSubmetendo(true);
    const ok = await onConfirm({
      valor: valorNum,
      data_pagamento: form.data_pagamento,
      conta_bancaria_id: Number(form.conta_bancaria_id),
      metodo_pagamento: form.metodo_pagamento,
      referencia: form.referencia,
      observacoes: form.observacoes,
    });
    setSubmetendo(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Registar pagamento — ${pedido?.numero || "Encomenda"}`}
      description="Ação do Financeiro. A saída entra na Tesouraria e baixa o saldo do banco escolhido."
      icon="payments"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo} disabled={carregandoContas || contas.length === 0}>
            <Icon name="check" className="text-lg" /> Confirmar pagamento
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Total da compra</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">{kz(pedido?.total)} Kz</p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Já pago</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-success-ink">{kz(pedido?.valor_pago)} Kz</p>
          </div>
          <div className="rounded-xl border border-warning/30 bg-warning/10 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-warning-ink">Em falta</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-warning-ink">{kz(saldo)} Kz</p>
          </div>
        </div>

        <div className="rounded-xl border border-border/60 bg-muted/40 p-3 space-y-0.5">
          <p className="text-xs font-medium text-muted-foreground">Fornecedor</p>
          <p className="text-sm font-bold text-foreground">{pedido?.fornecedor_nome || "—"}</p>
          {pedido?.data_vencimento && (
            <p className="text-xs text-muted-foreground">Crédito com vencimento em {new Date(pedido.data_vencimento).toLocaleDateString("pt-AO")}</p>
          )}
        </div>

        {!carregandoContas && contas.length === 0 && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-error/30 bg-error/10 px-3 py-2.5 text-xs font-semibold text-error-ink">
            <Icon name="error" className="mt-px text-base shrink-0" />
            Não há contas bancárias activas. Registe/active uma conta em Tesouraria › Contas Bancárias antes de pagar.
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Banco / conta de onde sai o dinheiro *" obrigatorio full>
            <select
              value={form.conta_bancaria_id}
              onChange={(e) => setForm((p) => ({ ...p, conta_bancaria_id: e.target.value }))}
              className={inputCls}
            >
              <option value="">Escolher banco/conta...</option>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.banco_nome} — {c.numero_conta || c.iban || `#${c.id}`} · saldo {kz(c.saldo_atual)} Kz
                </option>
              ))}
            </select>
          </FormField>

          {contaSel && (
            <p className="sm:col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-info/30 bg-info/10 px-3 py-2 text-xs text-info-ink">
              <span><b>Saldo actual:</b> {kz(contaSel.saldo_atual)} Kz</span>
              <span><b>Depois do pagamento:</b> {kz(saldoDepois)} Kz</span>
              <span className="inline-flex items-center gap-1"><Icon name="account_balance" className="text-sm" /> {contaSel.banco_nome}</span>
            </p>
          )}

          <FormField label="Valor a pagar (Kz) *" obrigatorio>
            <NumeroInput value={form.valor} onChange={(e) => setForm((p) => ({ ...p, valor: e.target.value }))} className={inputCls} />
          </FormField>
          <FormField label="Data do pagamento *" obrigatorio>
            <input type="date" value={form.data_pagamento} onChange={(e) => setForm((p) => ({ ...p, data_pagamento: e.target.value }))} className={inputCls} />
          </FormField>
          <FormField label="Método de pagamento">
            <select value={form.metodo_pagamento} onChange={(e) => setForm((p) => ({ ...p, metodo_pagamento: e.target.value }))} className={inputCls}>
              {METODOS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </FormField>
          <FormField label="Documento / referência">
            <input
              value={form.referencia}
              onChange={(e) => setForm((p) => ({ ...p, referencia: e.target.value }))}
              className={inputCls}
              placeholder="Nº da transferência, cheque, depósito..."
            />
          </FormField>
          <FormField label="Observações" full>
            <input value={form.observacoes} onChange={(e) => setForm((p) => ({ ...p, observacoes: e.target.value }))} className={inputCls} placeholder="Notas para a Tesouraria" />
          </FormField>
        </div>

        <p className="flex items-start gap-2 rounded-xl border border-border/60 bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
          <Icon name="info" className="mt-px text-base shrink-0" />
          Este registo cria uma saída na Tesouraria e actualiza o saldo da conta. Não registe outra vez em Tesouraria › Movimentos.
        </p>

        {erro && (
          <p role="alert" className="flex items-center gap-2 text-xs font-semibold text-destructive bg-destructive/10 rounded-xl px-3 py-2.5">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}
