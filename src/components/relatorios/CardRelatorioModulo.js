"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Icon from "@/components/Icon";
import { Card } from "@/components/ui/Card";
import DonutRelatorio, { serieTemporal } from "./DonutRelatorio";

function TooltipRelatorio({ active, payload, label, formato }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-[14px] border border-border bg-card px-3 py-2 text-xs shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
      <p className="font-semibold text-foreground">{label}</p>
      <p className="font-mono text-foreground">{formato ? formato(payload[0].value) : payload[0].value}</p>
    </div>
  );
}

export default function CardRelatorioModulo({ relatorio, onVer }) {
  if (!relatorio) return null;

  return (
    <Card>
      <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
            <Icon name={relatorio.icon || "description"} className="text-lg text-muted-foreground" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-foreground">{relatorio.titulo}</h3>
            <p className="truncate text-xs text-muted-foreground">{relatorio.sub}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <p className="text-lg font-semibold tabular-nums text-foreground">{relatorio.totalTexto}</p>
          {relatorio.variacao !== null && relatorio.variacao !== undefined && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${
                relatorio.variacao >= 0
                  ? "bg-success/10 text-success-ink ring-success/20"
                  : "bg-error/10 text-error-ink ring-error/20"
              }`}
            >
              <Icon name={relatorio.variacao >= 0 ? "trending_up" : "trending_down"} className="text-sm" />
              {relatorio.variacao >= 0 ? "+" : ""}
              {relatorio.variacao}%
            </span>
          )}
        </div>
      </div>

      <div className="px-4 pb-4">
        {relatorio.serie.length > 0 ? (
          serieTemporal(relatorio.serie) ? (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={relatorio.serie} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    dy={4}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                    width={48}
                    tickFormatter={relatorio.formatoAxis}
                    allowDecimals={false}
                  />
                  <Tooltip content={<TooltipRelatorio formato={relatorio.formato} />} cursor={{ fill: "var(--muted)" }} />
                  <Bar dataKey="valor" name={relatorio.titulo} radius={[6, 6, 0, 0]} maxBarSize={48} fill={relatorio.cor} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <DonutRelatorio
              dados={relatorio.serie}
              centro={relatorio.totalTexto}
              formato={relatorio.formato}
              altura={168}
              subtitulo="total"
            />
          )
        ) : (
          <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border">
            <p className="text-sm text-muted-foreground">Sem dados suficientes para este relatório.</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-2.5">
        <button
          type="button"
          onClick={() => onVer(relatorio)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted/30"
        >
          <Icon name="visibility" className="text-sm text-muted-foreground" /> Visualizar
        </button>
        <button
          type="button"
          onClick={relatorio.onExportPdf}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground"
        >
          <Icon name="picture_as_pdf" className="text-sm text-muted-foreground" /> PDF
        </button>
        <button
          type="button"
          onClick={relatorio.onExportExcel}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30 hover:text-foreground"
        >
          <Icon name="grid_on" className="text-sm text-muted-foreground" /> Excel
        </button>
      </div>
    </Card>
  );
}
