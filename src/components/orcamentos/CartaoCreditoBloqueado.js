"use client";

import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { textareaCls } from "@/lib/formClasses";

// Aviso único de crédito bloqueado, usado na página de novo orçamento e no
// modal de vendas. Mostra o motivo com um campo de texto legível e a acção
// certa para cada perfil: a Administração autoriza, o Comercial pede.
export default function CartaoCreditoBloqueado({
  limiteInfo,
  ehAdmin,
  motivo = "",
  setMotivo,
  onPedir,
  onAutorizar,
  onVerificar,
  loading = false,
  idPrefix = "credito",
}) {
  if (!limiteInfo?.bloqueado) return null;

  const pedidoPendente = limiteInfo.pedidoEstado === "pendente";
  const idMotivo = `${idPrefix}-motivo`;

  return (
    <section
      aria-labelledby={`${idPrefix}-aviso`}
      className="mb-4 overflow-hidden rounded-[14px] border border-warning/40 bg-card shadow-sm"
    >
      <div className="flex items-start gap-3 border-b border-warning/25 bg-warning/10 px-4 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-warning/30 bg-warning/15 text-warning-ink">
          <Icon name="lock" className="text-base" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${idPrefix}-aviso`} className="text-sm font-semibold tracking-tight text-foreground">
            Cliente com crédito bloqueado
          </h2>
          <p className="mt-1 text-xs leading-5 text-foreground/80">{limiteInfo.mensagem}</p>
        </div>
        <span className="ml-auto shrink-0 rounded-md border border-warning/30 bg-card px-2 py-0.5 text-[11px] font-semibold text-warning-ink">
          Bloqueado
        </span>
      </div>

      <div className="space-y-3 px-4 py-4">
        {ehAdmin ? (
          <>
            <div className="space-y-1.5">
              <label htmlFor={idMotivo} className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                Motivo da autorização
                <span className="font-normal text-muted-foreground">(opcional)</span>
              </label>
              <textarea
                id={idMotivo}
                rows={3}
                value={motivo}
                onChange={(e) => setMotivo?.(e.target.value)}
                className={`${textareaCls} min-h-[84px]`}
                placeholder="Ex.: Cliente com pagamento previsto para 30/12; orçamento aprovado pela direção."
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Como Administração, pode autorizar este orçamento. O cliente fica desbloqueado para novos orçamentos.
            </p>
            <div className="flex justify-end">
              <Button type="button" onClick={onAutorizar} loading={loading}>
                <Icon name="lock_open" className="text-base" /> Autorizar este orçamento
              </Button>
            </div>
          </>
        ) : pedidoPendente ? (
          <>
            <p className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/10 px-3 py-2 text-xs font-medium text-warning-ink">
              <Icon name="hourglass_top" className="mt-0.5 shrink-0 text-base" />
              Pedido de autorização enviado — a aguardar decisão da Administração.
            </p>
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={onVerificar} loading={loading}>
                <Icon name="refresh" className="text-base" /> Verificar estado
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <label htmlFor={idMotivo} className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                Motivo do pedido de autorização
                <span className="font-normal text-destructive" aria-hidden="true">*</span>
              </label>
              <textarea
                id={idMotivo}
                rows={3}
                required
                value={motivo}
                onChange={(e) => setMotivo?.(e.target.value)}
                className={`${textareaCls} min-h-[84px]`}
                placeholder="Ex.: Encomenda urgente de 500 cartões; cliente regular com pagamento em atraso."
              />
              <p className="text-[11px] text-muted-foreground">O motivo segue para a Administração junto com o pedido.</p>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={onPedir} loading={loading}>
                <Icon name="send" className="text-base" /> Pedir autorização à Administração
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
