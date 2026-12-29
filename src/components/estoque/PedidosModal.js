"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { inputCls, toNum } from "@/lib/estoque";

const ESTADOS = {
  pendente: { label: "Aguarda aprovação", classe: "bg-warning/15 text-warning-ink" },
  aprovado: { label: "Aprovada (OC)", classe: "bg-success/15 text-success-ink" },
  enviado: { label: "Enviada ao fornecedor", classe: "bg-info/15 text-info-ink" },
  recebido: { label: "Recebida", classe: "bg-success/15 text-success-ink" },
  rejeitado: { label: "Rejeitada", classe: "bg-error/15 text-error-ink" },
  cancelado: { label: "Cancelada", classe: "bg-muted text-muted-foreground" },
};

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

function kz(v) {
  return toNum(v).toLocaleString("pt-AO", { maximumFractionDigits: 2 });
}

// Pedidos de compra do módulo Stock: ver o estado, enviar ao fornecedor,
// baixar a Ordem de Compra (PDF para o fornecedor), baixar a Requisição
// (PDF interno) e registar a entrada no Stock.
export default function PedidosModal({
  open,
  onClose,
  pedidos = [],
  carregando = false,
  podeEditar = false,
  onNovo,
  onPdfFornecedor,
  onPdfRequisicao,
  onEnviar,
  onReceber,
  onCancelar,
  ocupadoId = null,
}) {
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? pedidos.filter(
        (p) =>
          String(p.numero || "").toLowerCase().includes(termo) ||
          String(p.fornecedor_nome || "").toLowerCase().includes(termo)
      )
    : pedidos;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pedidos de Compra (OC)"
      description="Envie ao fornecedor, baixe o PDF do pedido e registe a entrada no Stock."
      icon="shopping_cart"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          {onNovo && (
            <Button onClick={onNovo}>
              <Icon name="add" className="text-lg" /> Novo Pedido
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="relative">
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className={`${inputCls} pl-10`}
            placeholder="Procurar por nº ou fornecedor..."
          />
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-lg pointer-events-none" />
        </div>

        {carregando && pedidos.length === 0 ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-muted" />
            ))}
          </div>
        ) : filtrados.length === 0 ? (
          <div className="text-center py-10 space-y-2">
            <Icon name="shopping_cart" className="text-4xl text-muted-foreground block mx-auto" />
            <p className="text-sm font-semibold text-foreground">Nenhum pedido encontrado</p>
            <p className="text-xs text-muted-foreground">
              {pedidos.length === 0 ? "Crie o primeiro pedido de compra ao fornecedor." : "Ajuste a pesquisa."}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtrados.map((p) => {
              const st = ESTADOS[p.estado] || ESTADOS.pendente;
              const totalPedido = toNum(p.total);
              const pago = !!p.pago;
              const ocupado = ocupadoId === p.id;
              const podeReceber = ["aprovado", "enviado"].includes(p.estado);
              const podeEnviar = p.estado === "aprovado";
              const podeCancelar = ["pendente", "aprovado", "enviado"].includes(p.estado);
              return (
                <div key={p.id} className="rounded-xl border border-border/60 bg-muted/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <Icon name="receipt_long" className="text-xl text-primary" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground">
                          {p.numero}
                          <span className="ml-1 font-medium text-muted-foreground">· {dataStr(p.data_pedido)}</span>
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          Fornecedor: <strong className="text-foreground">{p.fornecedor_nome || "—"}</strong>
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {(p.itens || []).length} {(p.itens || []).length === 1 ? "item" : "itens"}
                          {totalPedido > 0 && <> · Total <strong className="text-foreground">{kz(totalPedido)} Kz</strong></>}
                          {totalPedido > 0 && (
                            <> · {pago ? "Pago" : `Em falta ${kz(p.saldo)} Kz`}</>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.classe}`}>{st.label}</span>
                      {totalPedido > 0 && (
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${pago ? "bg-success/15 text-success-ink" : "bg-warning/15 text-warning-ink"}`}>
                          {pago ? "Pago" : "Por pagar"}
                        </span>
                      )}
                    </div>
                  </div>

                  {(p.itens || []).length > 0 && (
                    <div className="rounded-lg border border-border/40 bg-background/50 px-3 py-2 text-[11px] text-muted-foreground space-y-0.5">
                      {(p.itens || []).slice(0, 4).map((i) => (
                        <p key={i.id} className="truncate">
                          <span className="font-mono">{kz(i.quantidade)} {i.unidade}</span> · {i.nome}
                          {toNum(i.quantidade_recebida) > 0 && (
                            <span className="ml-1 text-success-ink">(recebido {kz(i.quantidade_recebida)})</span>
                          )}
                        </p>
                      ))}
                      {(p.itens || []).length > 4 && <p>… e mais {(p.itens || []).length - 4} item(ns)</p>}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => onPdfFornecedor?.(p)}>
                      <Icon name="picture_as_pdf" className="text-base" /> Ordem de Compra (fornecedor)
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onPdfRequisicao?.(p)}>
                      <Icon name="description" className="text-base" /> Requisição (interna)
                    </Button>
                    {podeEditar && podeEnviar && (
                      <Button size="sm" onClick={() => onEnviar?.(p)} loading={ocupado}>
                        <Icon name="send" className="text-base" /> Enviar ao fornecedor
                      </Button>
                    )}
                    {podeEditar && podeReceber && (
                      <Button size="sm" onClick={() => onReceber?.(p)} disabled={ocupado}>
                        <Icon name="download" className="text-base" /> Registar entrada no Stock
                      </Button>
                    )}
                    {podeEditar && podeCancelar && (
                      <Button size="sm" variant="destructive" onClick={() => onCancelar?.(p)} disabled={ocupado}>
                        <Icon name="block" className="text-base" /> Anular
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
