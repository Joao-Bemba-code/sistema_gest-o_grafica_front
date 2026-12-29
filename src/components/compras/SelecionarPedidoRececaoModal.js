"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { inputCls, toNum } from "@/lib/estoque";

function dataStr(v) {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-AO");
}

function kz(v) {
  return toNum(v).toLocaleString("pt-AO", { maximumFractionDigits: 2 });
}

// "Nova Receção": lista as encomendas aprovadas ou enviadas que ainda têm
// material por receber. Ao escolher uma, abre o ecrã de receção (que dá
// entrada no Stock ou confirma a entrega, no caso da compra directa).
export default function SelecionarPedidoRececaoModal({ open, onClose, pedidos = [], onEscolher }) {
  const [busca, setBusca] = useState("");

  // Só entram no Stock as encomendas já pagas pelo Financeiro.
  const porReceber = useMemo(
    () =>
      (pedidos || []).filter(
        (p) =>
          ["aprovado", "enviado"].includes(p.estado) &&
          (p.itens || []).some((i) => toNum(i.quantidade_recebida) < toNum(i.quantidade))
      ),
    [pedidos]
  );
  const pendentes = useMemo(
    () => porReceber.filter((p) => p.pago || toNum(p.total) <= 0),
    [porReceber]
  );
  const porPagar = porReceber.length - pendentes.length;

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? pendentes.filter((p) =>
        `${p.numero} ${p.fornecedor_nome || ""} ${p.solicitado_por || ""}`.toLowerCase().includes(termo)
      )
    : pendentes;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nova Receção"
      description="Escolha a encomenda já paga que chegou. A entrada é registada no Stock (excepto compra directa)."
      icon="inventory_2"
      size="lg"
      footer={<Button variant="outline" onClick={onClose}>Fechar</Button>}
    >
      <div className="space-y-3">
        <div className="relative">
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className={`${inputCls} pl-10`}
            placeholder="Procurar por nº, fornecedor ou solicitante..."
          />
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-lg pointer-events-none" />
        </div>

        {porPagar > 0 && (
          <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning-ink">
            <Icon name="hourglass_top" className="mt-px text-base shrink-0" />
            <span>
              {porPagar} encomenda(s) ainda não estão pagas. O Financeiro deve registar o pagamento em Tesouraria › Pagamentos a fornecedores. Só depois aparecem aqui para dar entrada.
            </span>
          </p>
        )}

        {filtrados.length === 0 ? (
          <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-8 text-center space-y-1">
            <Icon name="inventory_2" className="text-3xl text-muted-foreground block mx-auto" />
            <p className="text-sm font-semibold text-foreground">
              {pendentes.length === 0 ? "Não há encomendas por receber" : "Nenhuma encomenda corresponde à pesquisa"}
            </p>
            <p className="text-xs text-muted-foreground">
              {pendentes.length === 0
                ? "As encomendas aparecem aqui depois de aprovadas (OC), enviadas ao fornecedor e pagas pelo Financeiro."
                : "Ajuste a pesquisa."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60 rounded-xl border border-border/60 overflow-hidden">
            {filtrados.map((p) => {
              const itensPendentes = (p.itens || []).filter((i) => toNum(i.quantidade_recebida) < toNum(i.quantidade));
              const pago = !!p.pago;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-card">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">
                      {p.numero}
                      <span className="ml-1 font-medium text-muted-foreground">· {dataStr(p.data_pedido)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      Fornecedor: <strong className="text-foreground">{p.fornecedor_nome || "—"}</strong>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {itensPendentes.length} item(ns) por receber
                      {toNum(p.total) > 0 && <> · Total {kz(p.total)} Kz</>}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${pago ? "bg-success/15 text-success-ink" : "bg-warning/15 text-warning-ink"}`}>
                        {toNum(p.total) <= 0 ? "Sem valor" : pago ? "Pago" : `Por pagar — ${kz(p.saldo)} Kz`}
                      </span>
                      {p.compra_direta && (
                        <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          Compra directa (sem Stock)
                        </span>
                      )}
                      {p.estado === "aprovado" && (
                        <span className="inline-flex rounded-full bg-info/15 px-2 py-0.5 text-[10px] font-semibold text-info-ink">
                          Aprovada (OC)
                        </span>
                      )}
                    </div>
                  </div>
                  <Button size="sm" onClick={() => onEscolher?.(p)}>
                    <Icon name="download" className="text-base" /> Dar entrada
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
