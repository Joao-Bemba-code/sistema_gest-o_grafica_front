"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

// Paleta de apoio aos gráficos de relatórios. Cores distintas e legíveis nos
// dois temas, para a leitura não depender de tons de cinzento.
export const CORES_GRAFICO = [
  "#6366f1",
  "#06b6d4",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#0ea5e9",
];

export function corDoIndice(i) {
  return CORES_GRAFICO[i % CORES_GRAFICO.length];
}

const MESES = /^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/i;

// Uma série de meses lê-se melhor em barras; as restantes ganham com pizza.
export function serieTemporal(serie = []) {
  if (!serie.length) return false;
  const temporais = serie.filter((d) => MESES.test(String(d.label || ""))).length;
  return temporais >= Math.ceil(serie.length / 2);
}

function TooltipDonut({ active, payload, formato, total }) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0];
  const valor = Number(d.value) || 0;
  const pct = total > 0 ? Math.round((valor / total) * 100) : 0;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
      <p className="font-semibold text-foreground">{d.name}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-muted-foreground">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.payload?.color }} />
        <span className="font-mono font-bold text-foreground">{formato ? formato(valor) : valor}</span>
        <span>· {pct}%</span>
      </p>
    </div>
  );
}

// Donut com legenda: cada fatia mostra o nome, o valor e a percentagem.
export default function DonutRelatorio({
  dados = [],
  centro,
  formato,
  altura = 190,
  legenda = true,
  subtitulo = "total",
}) {
  const lista = dados
    .map((d, i) => ({
      name: d.name ?? d.label ?? "—",
      value: Number(d.value) || 0,
      color: d.color || corDoIndice(i),
    }))
    .filter((d) => d.value > 0);

  if (lista.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">Sem dados para apresentar.</p>
    );
  }

  const total = lista.reduce((s, d) => s + d.value, 0);

  return (
    <div
      className={
        legenda
          ? "grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
          : ""
      }
    >
      <div className="relative" style={{ height: altura }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<TooltipDonut formato={formato} total={total} />} />
            <Pie
              data={lista}
              dataKey="value"
              nameKey="name"
              innerRadius="58%"
              outerRadius="88%"
              paddingAngle={2}
              cornerRadius={5}
              strokeWidth={0}
            >
              {lista.map((d, i) => (
                <Cell key={i} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-semibold tabular-nums text-foreground">
            {centro ?? (formato ? formato(total) : total)}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{subtitulo}</span>
        </div>
      </div>

      {legenda && (
        <div className="custom-scrollbar max-h-[220px] space-y-2 overflow-y-auto pr-1">
          {lista.map((d) => (
            <div key={d.name} className="flex items-center gap-2.5 text-sm">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
              <span className="min-w-0 flex-1 truncate text-foreground">{d.name}</span>
              <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-foreground">
                {formato ? formato(d.value) : d.value}
              </span>
              <span className="w-9 shrink-0 text-right font-mono text-xs tabular-nums text-muted-foreground">
                {Math.round((d.value / total) * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
