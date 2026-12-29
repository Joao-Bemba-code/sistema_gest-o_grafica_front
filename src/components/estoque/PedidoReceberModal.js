"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import Icon from "@/components/Icon";
import NumeroInput from "@/components/ui/NumeroInput";
import { inputCls, toNum } from "@/lib/estoque";

function kz(v) {
  return toNum(v).toLocaleString("pt-AO", { maximumFractionDigits: 2 });
}

// Receção de uma encomenda: dá entrada do material recebido no Stock e mostra
// o stock actual e o stock depois da entrada. Mostra o número da encomenda e o
// estado do pagamento (feito pelo Financeiro).
export default function PedidoReceberModal({ open, pedido, onClose, onConfirm }) {
  const itens = (pedido?.itens || []).filter((i) => toNum(i.quantidade_recebida) < toNum(i.quantidade));
  const [qtds, setQtds] = useState(() => {
    const mapa = {};
    itens.forEach((i) => {
      mapa[i.id] = String(toNum(i.quantidade) - toNum(i.quantidade_recebida));
    });
    return mapa;
  });
  const [lote, setLote] = useState("");
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);

  const recebendo = itens.some((i) => toNum(qtds[i.id]) > 0);
  const totalEncomenda = toNum(pedido?.total);
  const valorPago = toNum(pedido?.valor_pago);
  const saldo = Math.max(0, totalEncomenda - valorPago);
  const pago = totalEncomenda > 0 && saldo <= 0.005;
  const parcelar = valorPago > 0 && !pago;

  const confirmar = async () => {
    setErro("");
    const corpo = itens
      .filter((i) => toNum(qtds[i.id]) > 0)
      .map((i) => {
        const pedida = toNum(i.quantidade);
        const ja = toNum(i.quantidade_recebida);
        const q = Math.min(toNum(qtds[i.id]), Math.max(0, pedida - ja));
        return { id: i.id, quantidade: String(q), lote: lote || null };
      })
      .filter((i) => toNum(i.quantidade) > 0);
    if (!corpo.length) { setErro("Indique a quantidade recebida de pelo menos um material"); return; }
    setSubmetendo(true);
    const ok = await onConfirm(corpo);
    setSubmetendo(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Receber encomenda ${pedido?.numero || ""}`}
      description="Confirme as quantidades que chegaram. A entrada vai directamente para o Stock."
      icon="inventory_2"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={confirmar} loading={submetendo} disabled={!recebendo}>
            <Icon name="download" className="text-lg" /> Registar entrada no Stock
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/60 bg-muted/40 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Encomenda / Fornecedor</p>
            <p className="mt-0.5 text-sm font-bold text-foreground">{pedido?.numero || "—"} · {pedido?.fornecedor_nome || "—"}</p>
            {pedido?.data_envio && (
              <p className="mt-0.5 text-xs text-muted-foreground">Enviada em {new Date(pedido.data_envio).toLocaleDateString("pt-AO")}</p>
            )}
          </div>
          <div className={`rounded-xl border p-3 ${pago ? "border-success/30 bg-success/10" : "border-warning/30 bg-warning/10"}`}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Pagamento</p>
            <p className={`mt-0.5 text-sm font-bold ${pago ? "text-success-ink" : "text-warning-ink"}`}>
              {pago
                ? `Pago${pedido?.conta_bancaria_nome ? ` · ${pedido.conta_bancaria_nome}` : ""}`
                : parcelar
                  ? `Parcial — falta ${kz(saldo)} Kz`
                  : `Por pagar — ${kz(saldo)} Kz`}
            </p>
            {totalEncomenda > 0 && (
              <p className="mt-0.5 text-xs text-muted-foreground">Total {kz(totalEncomenda)} Kz · pago {kz(valorPago)} Kz</p>
            )}
          </div>
        </div>

        <p className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
          pedido?.compra_direta
            ? "border-border/60 bg-muted/40 text-muted-foreground"
            : "border-info/30 bg-info/10 text-info-ink"
        }`}>
          <Icon name={pedido?.compra_direta ? "info" : "inventory_2"} className="mt-px text-base shrink-0" />
          <span>
            {pedido?.compra_direta
              ? "Compra directa/serviço: esta receção confirma a entrega/conferência, sem movimentar stock."
              : "O Stock só aumenta pelas quantidades confirmadas aqui. Cada item gera uma entrada no estoque com o número desta encomenda."}
          </span>
        </p>

        {itens.length === 0 ? (
          <p className="rounded-xl border border-success/30 bg-success/10 px-3 py-2.5 text-xs font-semibold text-success-ink">
            Todos os materiais desta encomenda já foram recebidos.
          </p>
        ) : (
          <div className="rounded-xl border border-border/60 overflow-hidden divide-y divide-border/60">
            <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 bg-muted/40 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="col-span-5">Material</span>
              <span className="col-span-2 text-right">Stock actual</span>
              <span className="col-span-3">Qtd recebida agora</span>
              <span className="col-span-2 text-right">Stock depois</span>
            </div>
            {itens.map((i) => {
              const pendente = toNum(i.quantidade) - toNum(i.quantidade_recebida);
              const stockAtual = toNum(i.stock_atual);
              const recebendoAgora = Math.min(toNum(qtds[i.id]) || 0, pendente);
              const stockDepois = pedido?.compra_direta ? stockAtual : stockAtual + recebendoAgora;
              return (
                <div key={i.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 px-4 py-3 items-end">
                  <div className="sm:col-span-5">
                    <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">{i.codigo || "Material"}</span>
                    <p className="text-sm font-bold text-foreground truncate">{i.nome}</p>
                    <Badge variant="outline" className="mt-1">pendente {kz(pendente)} {i.unidade}</Badge>
                    <span className="ml-1 text-[11px] font-mono text-muted-foreground">/ {kz(i.quantidade)}</span>
                  </div>
                  <div className="sm:col-span-2 sm:text-right">
                    <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5 sm:hidden">Stock actual</span>
                    <span className="text-sm font-semibold tabular-nums text-muted-foreground">{kz(stockAtual)} {i.unidade}</span>
                  </div>
                  <div className="sm:col-span-3">
                    <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5">Qtd recebida agora</span>
                    <NumeroInput
                      value={qtds[i.id]}
                      onChange={(e) => setQtds((m) => ({ ...m, [i.id]: e.target.value }))}
                      className={inputCls}
                      placeholder="0"
                    />
                  </div>
                  <div className="sm:col-span-2 sm:text-right">
                    <span className="text-[10px] font-semibold text-muted-foreground tracking-wider block mb-1.5 sm:hidden">Stock depois</span>
                    <span className={`text-sm font-bold tabular-nums ${stockDepois > stockAtual ? "text-success-ink" : "text-muted-foreground"}`}>
                      {kz(stockDepois)} {i.unidade}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div>
          <span className="text-xs font-medium text-muted-foreground tracking-wider block mb-1.5">Lote (aplicado a todas as quantidades)</span>
          <input value={lote} onChange={(e) => setLote(e.target.value)} className={inputCls} placeholder="Ex: LOTE-2026-01" />
        </div>

        {erro && (
          <p role="alert" className="flex items-center gap-2 text-xs font-semibold text-destructive bg-destructive/10 rounded-xl px-3 py-2.5">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}
