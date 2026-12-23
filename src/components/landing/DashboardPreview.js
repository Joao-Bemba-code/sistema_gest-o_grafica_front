// Screenshot real do painel KAMGEST (/painel), emoldurado como uma janela de
// browser. A imagem é estática: não faz pedidos nem precisa de JavaScript.
import { LuLock } from "react-icons/lu";

const LARGURA = 1039;
const ALTURA = 657;

export default function DashboardPreview() {
  return (
    <div className="relative overflow-hidden rounded-[1.5rem] bg-card shadow-[0_50px_110px_-45px_rgba(0,0,0,0.6)]">
      <div
        aria-hidden="true"
        className="flex items-center gap-3 border-b border-border bg-muted/60 px-4 py-2.5"
      >
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
          <span className="h-2.5 w-2.5 rounded-full bg-border" />
        </div>
        <div className="mx-auto flex max-w-[18rem] flex-1 items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 py-1 font-mono text-[10px] text-muted-foreground">
          <LuLock className="h-2.5 w-2.5" />
          app.kamgest.ao/painel
        </div>
        <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground sm:flex">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[8px] font-semibold text-brand-foreground">
            K
          </span>
          KAMGEST
        </span>
      </div>

      <img
        src="/landing/painel.png"
        alt="Painel do KAMGEST com indicadores de faturação, ordens de produção, stock, faturação mensal e estado da produção."
        width={LARGURA}
        height={ALTURA}
        fetchPriority="high"
        decoding="async"
        className="block h-auto w-full"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[1.5rem] ring-1 ring-inset ring-foreground/[0.06]"
      />
    </div>
  );
}
