"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import KpiCard from "@/components/ui/KpiCard";
import { StatusBadge } from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";

const formatKz = (v) => `Kz ${Number(v || 0).toLocaleString("pt-AO")}`;

const REGISTOS = [
  { ref: "COM-FECHO-11/26", desc: "Vanessa C. André (KSCP|A12) • Escalão 4,0%", unidade: "UN-01 / KSCP", estado: "Em Registo", tom: "warning" },
  { ref: "REG-2026/087", desc: "Lote Hospitalar • Papel Couché B2 150g", unidade: "UN-01 Gráfica", estado: "Validado", tom: "success" },
  { ref: "REG-2026/086", desc: "Plataforma Gestão Formação (TEC-02)", unidade: "UN-03 Tech", estado: "Validado", tom: "success" },
  { ref: "REG-2026/085", desc: "Aquisição Chapas Térmicas CTP B2", unidade: "KSCP-PAT", estado: "Alçada PIN", tom: "info" },
  { ref: "REG-2026/084", desc: "Livros Oficiais Registo • Cartório Luanda", unidade: "UN-01 Gráfica", estado: "Concluído", tom: "neutral" },
];

export default function ComissoesTab() {
  const { addToast } = useToast();
  const [unidade, setUnidade] = useState("Todas");
  const [mes, setMes] = useState("02/2026");

  const homologar = () => addToast?.("Comissões homologadas", "success");
  const cancelar = () => addToast?.("Operação cancelada", "info");

  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-foreground">5.5 Comissões (30% / 70%)</h2>
          <p className="text-[11px] text-muted-foreground">Unidade: {unidade} (UN-01 a UN-04)</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={unidade}
            onChange={(e) => setUnidade(e.target.value)}
            className="h-8 px-2 rounded-lg border border-border bg-card text-sm text-foreground"
          >
            <option>Todas</option>
            <option>UN-01</option>
            <option>UN-02</option>
            <option>UN-03</option>
            <option>UN-04</option>
          </select>
          <select
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="h-8 px-2 rounded-lg border border-border bg-card text-sm text-foreground"
          >
            <option>02/2026</option>
            <option>01/2026</option>
            <option>12/2025</option>
          </select>
          <span className="text-sm font-semibold text-primary">COMPOL-{mes}</span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon="trending_up" label="Indicador Operacional" value="106,4%" badge="Meta Mês" />
        <KpiCard icon="groups" label="Controlo & Pendências" value="4,0%" badge="Escalão" />
        <KpiCard icon="payments" label="Desempenho / Volume" value={formatKz(84500)} badge="Liberado" />
        <KpiCard icon="lock" label="Conformidade & Trava" value={formatKz(46800)} badge="Retido T2" tone="alert" />
      </div>

      {/* Tabela de registos */}
      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <p className="text-sm font-semibold text-foreground">Registos Operacionais Ativos — 5.5 Comissões (30% / 70%)</p>
            <span className="text-[11px] text-muted-foreground">Sincronizado KAMGEST 1.0</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-4 py-2 font-medium">REF. PROCESSO / DESCRIÇÃO</th>
                  <th className="px-4 py-2 font-medium">UNIDADE</th>
                  <th className="px-4 py-2 font-medium">ESTADO</th>
                </tr>
              </thead>
              <tbody>
                {REGISTOS.map((r) => (
                  <tr key={r.ref} className="border-b border-border/60 last:border-0">
                    <td className="px-4 py-2">
                      <span className="block font-medium text-foreground">{r.ref}</span>
                      <span className="block text-[11px] text-muted-foreground">{r.desc}</span>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">{r.unidade}</td>
                    <td className="px-4 py-2">
                      <StatusBadge tom={r.tom}>{r.estado}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Regra sistémica */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Regra Sistémica (COM-POL-02/2026):</span> Nenhum registo avança sem lastro documental validado. Alçadas: Gerência KSCP até 200.000,00 Kz | Direção Geral a partir de 200.001,00 Kz. Capacidade Offset máxima: Formato B2 (500 × 707 mm).
          </p>
        </CardContent>
      </Card>

      {/* Gaveta de registo obrigatório */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <p className="text-sm font-semibold text-foreground">GAVETA DE REGISTO OBRIGATÓRIO</p>

          <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
            <p className="text-sm font-medium text-foreground">+ Fecho Mensal Comissões & Envio SGHR</p>
            <p className="text-[11px] text-muted-foreground">COM-FECHO-11/26</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-border p-3 space-y-1">
              <p className="text-xs font-semibold text-foreground">TÉCNICA COMERCIAL</p>
              <p className="text-sm text-muted-foreground">Vanessa C. André (KSCP|A12) • Escalão 4,0%</p>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1">
              <p className="text-xs font-semibold text-foreground">PARCELAS T1 (30%) + T2 (70%)</p>
              <p className="text-sm text-muted-foreground">T1: 31.200 Kz + T2 Caixa: 43.300 Kz</p>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1">
              <p className="text-xs font-semibold text-foreground">BÓNUS SLA MARKETING</p>
              <p className="text-sm text-muted-foreground">Benvindo Luvumba (KSCP|A11) • 10.000 Kz (96,2%)</p>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-1">
              <p className="text-xs font-semibold text-foreground">CALENDÁRIO SGHR</p>
              <p className="text-sm text-muted-foreground">Fecho Dia 03 • Liquidação até Dia 08</p>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground">
            Parcelas T2 sem entrada bancária mantidas retidas. Lote pronto para exportar ao SGHR.
          </p>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={cancelar}>Cancelar</Button>
            <Button onClick={homologar}>Homologar</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
