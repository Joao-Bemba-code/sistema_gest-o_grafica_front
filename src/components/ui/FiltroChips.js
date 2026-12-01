"use client";

import Icon from "@/components/Icon";

export default function FiltroChips({ titulo, icon, opcoes = [], valor = [], onChange, limparLabel = "Todas" }) {
  const alternar = (v) => onChange(valor.includes(v) ? valor.filter((x) => x !== v) : [...valor, v]);

  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground mb-2">
        <Icon name={icon} className="text-sm" />
        {titulo}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange([])}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm transition-colors ${
            valor.length === 0
              ? "border-border bg-muted text-foreground font-medium"
              : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Icon name="close" className="text-xs" />
          {limparLabel}
        </button>
        {opcoes.map((o) => {
          const ativo = valor.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => alternar(o.value)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm transition-colors ${
                ativo
                  ? "border-border bg-muted text-foreground font-medium"
                  : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon name={o.icon || "circle"} className="text-[13px] shrink-0" />
              {o.label}
              {typeof o.count === "number" && <span className="font-mono text-[10px]">{o.count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}