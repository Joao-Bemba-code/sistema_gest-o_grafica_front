"use client";

import { useEffect, useMemo, useState } from "react";
import { alertasDividas, desbloquearCredito, bloquearCredito } from "@/services/tesouraria";
import { guardarSistema } from "@/services/configuracoes";
import { getUsuario } from "@/services/auth";
import Icon from "@/components/Icon";
import { Card, CardContent } from "@/components/ui/Card";
import KpiCard from "@/components/ui/KpiCard";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Modal from "@/components/Modal";
import NumeroInput from "@/components/ui/NumeroInput";
import { StatusBadge, LedgerEmpty } from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";
import { inputCls } from "@/lib/estoque";
import { ListSkeleton } from "@/components/Skeleton";

const NIVEL = {
  bloqueado: { label: "Bloqueado", tom: "error" },
  atencao: { label: "Atenção", tom: "warning" },
  vencido: { label: "Vencido", tom: "error" },
  normal: { label: "Em dia", tom: "success" },
};

function formatKz(v) { return `Kz ${Number(v || 0).toLocaleString("pt-AO")}`; }

export default function DividasClientesTab() {
  const { addToast } = useToast();
  const [info, setInfo] = useState({ parametros: {}, resumo: {}, clientes: [] });
  const [carregando, setCarregando] = useState(true);
  const [termo, setTermo] = useState("");
  const [acaoAndando, setAcaoAndando] = useState(null);

  // Configuração do limite de crédito (global).
  const [configAberta, setConfigAberta] = useState(false);
  const [configSalvando, setConfigSalvando] = useState(false);
  const [configForm, setConfigForm] = useState({ limite_divida_cliente: 0 });

  const ehAdmin = getUsuario()?.perfil === "admin";

  const carregar = () => alertasDividas()
    .then((d) => setInfo(d || { parametros: {}, resumo: {}, clientes: [] }))
    .catch((e) => {
      addToast?.(e?.response?.data?.erro || "Erro ao carregar dívidas dos clientes", "error");
      setInfo({ parametros: {}, resumo: {}, clientes: [] });
    })
    .finally(() => setCarregando(false));

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clientes = useMemo(() => {
    const t = termo.trim().toLowerCase();
    const lista = Array.isArray(info.clientes) ? info.clientes : [];
    if (!t) return lista;
    return lista.filter((c) => `${c.nome || ""} ${c.empresa || ""}`.toLowerCase().includes(t));
  }, [info.clientes, termo]);

  const resumo = info.resumo || {};
  const limite = Number(info.parametros?.limite) || 0;

  const abrirConfig = () => {
    setConfigForm({ limite_divida_cliente: limite });
    setConfigAberta(true);
  };

  const guardarConfig = async () => {
    setConfigSalvando(true);
    try {
      await guardarSistema({ limite_divida_cliente: Math.max(0, Number(configForm.limite_divida_cliente) || 0) });
      addToast?.("Limite de crédito guardado", "success");
      setConfigAberta(false);
      await carregar();
    } catch (e) {
      addToast?.(e?.response?.data?.erro || "Erro ao guardar limite", "error");
    } finally {
      setConfigSalvando(false);
    }
  };

  const alternarBloqueio = async (cliente) => {
    if (!cliente?.clienteId) return;
    setAcaoAndando(cliente.clienteId);
    try {
      if (cliente.creditoDesbloqueado) {
        await bloquearCredito(cliente.clienteId);
        addToast?.("Bloqueio de crédito reposto", "success");
      } else {
        await desbloquearCredito(cliente.clienteId);
        addToast?.("Crédito desbloqueado para o cliente", "success");
      }
      await carregar();
    } catch (e) {
      addToast?.(e?.response?.data?.erro || "Erro ao alterar o crédito do cliente", "error");
    } finally {
      setAcaoAndando(null);
    }
  };

  if (carregando) return <ListSkeleton count={5} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <KpiCard icon="credit_score" label="Limite de Crédito" value={formatKz(limite)} iconVariant="primary"
          badge={limite > 0 ? "Global para todos os clientes" : "Sem bloqueio (0)"} />
        <KpiCard icon="account_balance_wallet" label="Total em Dívida" value={formatKz(resumo.saldoFinalTotal)} iconVariant="info"
          badge={`${resumo.clientesComDivida || 0} cliente(s) com dívida`} />
        <KpiCard icon="block" label="Bloqueados" value={String(resumo.bloqueados || 0)} iconVariant="error"
          badge="Atingiram o limite de crédito" />
        <KpiCard icon="event_busy" label="Vencidos" value={String(resumo.vencidos || 0)} iconVariant="warning"
          badge="Com faturas em atraso" />
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">Dívidas dos Clientes</p>
              <p className="text-[11px] text-muted-foreground">
                Saldo em dívida por cliente (faturas validadas e não pagas). A Administração pode desbloquear o crédito sem o cliente pagar.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                className={`${inputCls} h-9 max-w-56 text-xs`}
                placeholder="Procurar cliente..."
              />
              <Button variant="outline" size="sm" onClick={abrirConfig}>
                <Icon name="settings" className="text-sm" /> Limite de crédito
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] text-muted-foreground">
                  <th className="px-2 py-2 font-medium">Cliente</th>
                  <th className="px-2 py-2 font-medium text-right">Dívida</th>
                  <th className="px-2 py-2 font-medium text-right">Juro</th>
                  <th className="px-2 py-2 font-medium text-right">Atraso</th>
                  <th className="px-2 py-2 font-medium">Situação</th>
                  <th className="px-2 py-2 font-medium">Crédito</th>
                  {ehAdmin && <th className="px-2 py-2 font-medium text-right">Ação</th>}
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => {
                  const cfg = NIVEL[c.nivel] || NIVEL.normal;
                  return (
                    <tr key={c.clienteId || c.nome} className="border-b border-border/60 last:border-0">
                      <td className="px-2 py-2 max-w-52">
                        <span className="block truncate font-medium text-foreground">{c.nome || "Cliente não identificado"}</span>
                        {c.empresa && c.empresa !== c.nome && <span className="block text-[11px] text-muted-foreground truncate">{c.empresa}</span>}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-right">
                        <span className="block text-sm font-medium text-primary tabular-nums">{formatKz(c.saldoFinal)}</span>
                        {Number(c.desconto) > 0 && <span className="block text-[11px] text-success tabular-nums">Desconto disp. {formatKz(c.desconto)}</span>}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap text-right tabular-nums">{formatKz(c.juro)}</td>
                      <td className="px-2 py-2 whitespace-nowrap text-right tabular-nums">
                        {c.diasAtrasoMax > 0 ? `${c.diasAtrasoMax} dia(s)` : "—"}
                      </td>
                      <td className="px-2 py-2"><StatusBadge tom={cfg.tom}>{cfg.label}</StatusBadge></td>
                      <td className="px-2 py-2">
                        {c.creditoDesbloqueado
                          ? <StatusBadge tom="success">Desbloqueado</StatusBadge>
                          : <StatusBadge tom={c.bloqueado ? "error" : "neutral"}>{c.bloqueado ? "Bloqueado" : "Normal"}</StatusBadge>}
                      </td>
                      {ehAdmin && (
                        <td className="px-2 py-2 text-right">
                          {c.creditoDesbloqueado ? (
                            <Button variant="outline" size="sm" loading={acaoAndando === c.clienteId} onClick={() => alternarBloqueio(c)}>
                              <Icon name="lock" className="text-sm" /> Bloquear
                            </Button>
                          ) : (
                            <Button variant="outline" size="sm" loading={acaoAndando === c.clienteId} onClick={() => alternarBloqueio(c)}>
                              <Icon name="lock_open" className="text-sm" /> Desbloquear
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {clientes.length === 0 && (
              <LedgerEmpty icone="check_circle">Nenhum cliente com dívida</LedgerEmpty>
            )}
          </div>
        </CardContent>
      </Card>

      <Modal
        open={configAberta}
        onClose={() => setConfigAberta(false)}
        title="Limite de crédito"
        icon="settings"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfigAberta(false)}>Cancelar</Button>
            <Button onClick={guardarConfig} loading={configSalvando}>
              <Icon name="save" className="text-sm" /> Guardar
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground rounded-lg bg-muted/50 border border-border/60 px-3 py-2">
            Limite único para todos os clientes. Ao atingi-lo, novos orçamentos ficam bloqueados (exceto para a Administração, que pode desbloquear o cliente). 0 desactiva o bloqueio.
          </p>
          <FormField label="Limite de crédito (Kz)" hint="0 desactiva o bloqueio de orçamentos.">
            <NumeroInput value={configForm.limite_divida_cliente} onChange={(e) => setConfigForm((p) => ({ ...p, limite_divida_cliente: e.target.value }))} className={inputCls} placeholder="0,00" />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}