"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/Toast";
import { inputCls } from "@/lib/estoque";
import OrcamentoForm, {
  blankForm,
  blankItem,
  blankMaterial,
  blankServico,
  custoUnitItem,
  totalQuantidadeItem,
  recalcularServico,
} from "@/components/orcamentos/OrcamentoForm";
import {
  listar as listarOrcamentos,
  buscarPorId,
  criar,
  atualizar,
  saldoCliente as consultarSaldoCliente,
} from "@/services/orcamentos";
import { getUsuario } from "@/services/auth";
import { pedirDesbloqueioCredito } from "@/services/tesouraria";
import { listar as listarClientes } from "@/services/clientes";
import { listar as listarMateriais } from "@/services/materiais";
import { listar as listarServicos } from "@/services/servicos";
import { buscarOrganizacao } from "@/services/configuracoes";

function formatKz(v) {
  return `Kz ${Number(v || 0).toLocaleString("pt-AO")}`;
}

function PreviewLinha({ label, valor, acento }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium truncate text-right ${acento || "text-foreground"}`}>{valor || "—"}</span>
    </div>
  );
}

function NovoOrcamentoInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idParam = searchParams.get("id");
  const editandoId = idParam ? String(idParam) : null;
  const { addToast } = useToast();

  const [clientes, setClientes] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [servicosCatalogo, setServicosCatalogo] = useState([]);
  const [valorHoraServicos, setValorHoraServicos] = useState(0);
  const [limiteInfo, setLimiteInfo] = useState(null);
  const [motivoPedido, setMotivoPedido] = useState("");
  const [pedindo, setPedindo] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({ ...blankForm, itens: [{ ...blankItem, materiais: [{ ...blankMaterial }] }], servicos: [{ ...blankServico }] });

  useEffect(() => {
    let ativo = true;
    (async () => {
      setCarregando(true);
      try {
        const [cliData, matData, srvData, orgData] = await Promise.all([
          listarClientes({ tipo: "cliente" }),
          listarMateriais().catch(() => []),
          listarServicos().catch(() => []),
          buscarOrganizacao().catch(() => null),
        ]);
        if (!ativo) return;
        setClientes(Array.isArray(cliData) ? cliData : cliData?.data ?? []);
        setMateriais(Array.isArray(matData) ? matData : matData?.data ?? []);
        setServicosCatalogo(Array.isArray(srvData) ? srvData : srvData?.data ?? []);
        setValorHoraServicos(Number(orgData?.valor_hora_servicos) || 0);
        if (editandoId) {
          let clienteEdicao = null;
          try {
            const o = await buscarPorId(editandoId);
            if (!ativo || !o) return;
            clienteEdicao = o.cliente_id;
            setForm({
              cliente_id: o.cliente_id ? String(o.cliente_id) : "",
              cliente: o.cliente?.nome || "", empresa: o.cliente?.empresa || "", nif: o.cliente?.nif || "",
              telefone: o.cliente?.telefone || "", email: o.cliente?.email || "",
              itens: (Array.isArray(o.itens) && o.itens.length ? o.itens : [blankItem]).map((it) => {
                const qtdItem = Number(it.quantidade) || 1;
                const materiais = (it.materiais || []).map((m) => {
                  const pecasPorFolha = Number(m.pecas_por_folha) || 1;
                  const usar_parcial = Boolean(m.usar_parcial);
                  const qtdFolhas = Number(m.quantidade_folhas) || Number(m.quantidade) || 0;
                  const qtdPorUnidade = usar_parcial && pecasPorFolha > 1
                    ? (Number(m.quantidade_pecas) || (qtdFolhas * pecasPorFolha))
                    : qtdFolhas;
                  return {
                    material_id: m.material_id ? String(m.material_id) : "",
                    descricao: m.descricao || "",
                    unidade: m.unidade || "un",
                    quantidade: String(Number((qtdPorUnidade * qtdItem).toFixed(4)) || ""),
                    preco_venda: Number(m.preco_folha) || Number(m.custo_unit) || 0,
                    custo_total: Number(((Number(m.custo_total) || 0) * qtdItem).toFixed(2)),
                    mover_estoque: Boolean(m.mover_estoque),
                    usar_parcial: usar_parcial,
                    formato_final: m.formato_final || "",
                    largura_final: m.largura_final != null ? String(m.largura_final) : "",
                    altura_final: m.altura_final != null ? String(m.altura_final) : "",
                    pecas_por_folha: pecasPorFolha,
                    preco_folha: Number(m.preco_folha) || Number(m.custo_unit) || 0,
                    formato: m.formato || "",
                    largura_mm: m.largura_mm != null ? m.largura_mm : "",
                    altura_mm: m.altura_mm != null ? m.altura_mm : "",
                    especificacoes: m.especificacoes || {},
                  };
                });
                const item = {
                  descricao: it.descricao || "",
                  quantidade: String(it.quantidade ?? ""),
                  valorUnitario: String(it.valorUnitario ?? ""),
                  materiais,
                };
                return { ...item, total: totalQuantidadeItem(item) };
              }),
              servicos: (Array.isArray(o.servicos) && o.servicos.length ? o.servicos : [blankServico]).map((sv) => ({
                servico_id: sv.servico_id || "",
                descricao: sv.descricao || "",
                mob: Number(sv.mob) || 1,
                prazoExecucao: Number(sv.prazoExecucao || sv.prazo_execucao) || 1,
                prazoUnidade: sv.prazoUnidade || sv.prazo_unidade || "dias",
                valorHora: Number(sv.valorHora || sv.valor_hora) || 0,
                duracaoHoras: Number(sv.duracaoHoras || sv.duracao_horas) || 8,
                total: Number(sv.total) || 0,
              })),
              iva: String(o.iva ?? ""), descontoPercentual: String(o.descontoPercentual ?? ""), prazoExecucao: o.prazoExecucao || "",
              condicoesPagamento: o.condicoesPagamento || "", observacoes: o.observacoes || "",
            });
          } catch {
            if (ativo) addToast("Orçamento não encontrado", "error");
          }
          if (clienteEdicao) {
            consultarSaldoCliente(clienteEdicao)
              .then((info) => { if (ativo) setLimiteInfo(info); })
              .catch(() => {});
          }
        }
      } catch (err) {
        if (ativo) addToast(err.response?.data?.erro || "Erro ao carregar dados", "error");
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editandoId]);

  const setField = (name, val) => setForm((p) => ({ ...p, [name]: val }));

  const ehAdmin = getUsuario()?.perfil === "admin";

  const handleClienteSelect = async (e) => {
    const id = e.target.value;
    setLimiteInfo(null);
    setMotivoPedido("");
    if (!id) {
      setForm((p) => ({ ...p, cliente_id: "", cliente: "", empresa: "", nif: "", telefone: "", email: "" }));
      return;
    }
    const cli = clientes.find((c) => String(c.id) === id);
    if (cli) {
      setForm((p) => ({
        ...p,
        cliente_id: id,
        cliente: cli.nome || cli.razao_social || "",
        empresa: cli.empresa || "",
        nif: cli.nif || "",
        telefone: cli.telefone || "",
        email: cli.email || "",
      }));
    }
    try {
      setLimiteInfo(await consultarSaldoCliente(id));
    } catch {
      setLimiteInfo(null);
    }
  };

  const pedirAutorizacao = async () => {
    if (!form.cliente_id) return;
    const motivo = motivoPedido.trim();
    if (!motivo) {
      addToast("Indique o motivo do pedido de autorização", "error");
      return;
    }
    setPedindo(true);
    try {
      await pedirDesbloqueioCredito(form.cliente_id, motivo);
      addToast("Pedido de autorização enviado à Administração", "success");
      setMotivoPedido("");
      const info = await consultarSaldoCliente(form.cliente_id).catch(() => null);
      if (info) setLimiteInfo(info);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao enviar o pedido", "error");
    } finally {
      setPedindo(false);
    }
  };

  const atualizarEstadoCredito = async () => {
    if (!form.cliente_id) return;
    setPedindo(true);
    try {
      const info = await consultarSaldoCliente(form.cliente_id).catch(() => null);
      if (info) setLimiteInfo(info);
    } finally {
      setPedindo(false);
    }
  };

  const subtotalCalc = form.itens.reduce((s, it) => s + (Number(it.total) || 0), 0) + (form.servicos || []).reduce((s, sv) => s + (Number(sv.total) || 0), 0);
  const descontoPct = Number(form.descontoPercentual) || 0;
  const descontoCalc = subtotalCalc * (descontoPct / 100);
  const ivaCalc = Number(form.iva) || 0;
  const totalCalc = subtotalCalc - descontoCalc + ivaCalc;

  const aoSubmeter = async (e) => {
    e.preventDefault();
    if (!editandoId && limiteInfo?.bloqueado && !ehAdmin) {
      addToast(limiteInfo.mensagem || "Cliente atingiu o limite de dívida", "error");
      return;
    }
    if (!editandoId && limiteInfo?.pedidoEstado === "pendente" && !ehAdmin) {
      addToast("O pedido de autorização deste cliente está pendente de decisão da Administração", "error");
      return;
    }
    setSalvando(true);
    const dados = {
      cliente_id: form.cliente_id,
      cliente: { nome: form.cliente, empresa: form.empresa, nif: form.nif, telefone: form.telefone, email: form.email },
      itens: form.itens.map((it) => {
        const qtdItem = Number(it.quantidade) || 1;
        const materiais = [
            ...(it.materiais || [])
              .map((m) => {
                const pecasPorFolha = Number(m.pecas_por_folha) || 1;
                const qtdPecasTotal = Number(m.quantidade) || 0;
                const qtdFolhasTotal = m.usar_parcial && pecasPorFolha > 1
                  ? Math.ceil(qtdPecasTotal / pecasPorFolha)
                  : qtdPecasTotal;
                // A interface mostra totais do serviço; aqui guarda por unidade do item.
                const qtdFolhas = Number((qtdFolhasTotal / qtdItem).toFixed(4));
                const qtdPecas = Number((qtdPecasTotal / qtdItem).toFixed(4));
                return {
                  material_id: m.material_id,
                  descricao: m.descricao,
                  unidade: m.unidade || "un",
                  quantidade: qtdFolhas,
                  custo_unit: Number(m.preco_venda) || 0,
                  custo_total: Number(((Number(m.custo_total) || 0) / qtdItem).toFixed(4)),
                  mover_estoque: Boolean(m.mover_estoque),
                  usar_parcial: Boolean(m.usar_parcial),
                  formato_final: m.formato_final || "",
                  largura_final: m.largura_final || "",
                  altura_final: m.altura_final || "",
                  pecas_por_folha: pecasPorFolha,
                  preco_folha: Number(m.preco_folha) || Number(m.preco_venda) || 0,
                  formato: m.formato || "",
                  largura_mm: m.largura_mm || "",
                  altura_mm: m.altura_mm || "",
                  quantidade_folhas: qtdFolhas,
                  quantidade_pecas: m.usar_parcial && pecasPorFolha > 1 ? qtdPecas : 0,
                };
              })
              .filter((m) => m.material_id),
        ];
        const valorUnitario = Number(it.valorUnitario) || 0;
        const total = totalQuantidadeItem({ ...it, materiais });
        return {
          descricao: it.descricao,
          quantidade: Number(it.quantidade),
          valorUnitario,
          total,
          composto: materiais.length > 0,
          margem: 0,
          materiais,
        };
      }),
      servicos: (form.servicos || []).map((sv) => {
        const calc = recalcularServico(sv);
        return {
          servico_id: sv.servico_id || null,
          descricao: sv.descricao,
          mob: Number(sv.mob) || 1,
          prazoExecucao: Number(sv.prazoExecucao) || 1,
          prazo_unidade: sv.prazoUnidade || "dias",
          duracaoHoras: calc.duracaoHoras,
          valor_hora: Number(sv.valorHora) || 0,
          total: calc.total,
        };
      }).filter((sv) => sv.descricao),
      subtotal: subtotalCalc,
      desconto: descontoCalc,
      desconto_percentual: descontoPct,
      iva: ivaCalc,
      prazoExecucao: form.prazoExecucao,
      condicoesPagamento: form.condicoesPagamento,
      observacoes: form.observacoes,
    };
    try {
      if (editandoId) {
        await atualizar(editandoId, dados);
        addToast("Orçamento atualizado com sucesso", "success");
      } else {
        await criar(dados);
        addToast("Orçamento criado com sucesso", "success");
      }
      router.push("/orcamentos");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro na operação", "error");
      setSalvando(false);
    }
  };

  const primeiroItem = form.itens[0];

  return (
    <div className="space-y-5">
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/orcamentos")}
            aria-label="Voltar aos orçamentos"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors shrink-0"
          >
            <Icon name="arrow_back" className="text-base" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{editandoId ? "Editar orçamento" : "Novo orçamento"}</h1>
            <p className="text-sm text-muted-foreground">
              {editandoId ? `Atualizar orçamento #${editandoId}` : "Criar orçamento para cliente"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/orcamentos")}>Cancelar</Button>
          <Button type="submit" form="form-orcamento" loading={salvando}>
            <Icon name="save" className="text-base" /> Guardar orçamento
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2">
          {limiteInfo?.bloqueado && !ehAdmin && (
            <div className="mb-4 space-y-3 rounded-[14px] border border-warning/40 bg-warning/10 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-warning-ink">
                <Icon name="lock" className="text-base" /> Cliente com crédito bloqueado
              </p>
              <p className="text-xs text-foreground/80">{limiteInfo.mensagem}</p>
              {limiteInfo.pedidoEstado === "pendente" ? (
                <div className="space-y-2">
                  <p className="flex items-center gap-2 text-xs font-medium text-warning-ink">
                    <Icon name="hourglass_top" className="text-base" /> Pedido de autorização enviado — a aguardar decisão da Administração.
                  </p>
                  <Button variant="outline" onClick={atualizarEstadoCredito} loading={pedindo}>
                    <Icon name="refresh" className="text-base" /> Verificar estado
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">
                    Motivo do pedido de autorização
                  </label>
                  <textarea
                    rows={2}
                    value={motivoPedido}
                    onChange={(e) => setMotivoPedido(e.target.value)}
                    className={`${inputCls} resize-y`}
                    placeholder="Explique por que este orçamento deve ser autorizado..."
                  />
                  <Button variant="outline" onClick={pedirAutorizacao} loading={pedindo}>
                    <Icon name="send" className="text-base" /> Pedir autorização à Administração
                  </Button>
                </div>
              )}
            </div>
          )}
          <div className="rounded-[14px] border border-border bg-card shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6">
              {carregando ? (
                <div className="space-y-3" aria-label="A carregar formulário">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-8 bg-muted rounded-lg" />
                  ))}
                </div>
              ) : (
                <OrcamentoForm
                  formId="form-orcamento"
                  form={form}
                  setField={setField}
                  setForm={setForm}
                  onSubmit={aoSubmeter}
                  onClienteSelect={handleClienteSelect}
                  clientes={clientes}
materiais={materiais}
                      servicosCatalogo={servicosCatalogo}
                      valorHoraServicos={valorHoraServicos}
                      limiteInfo={limiteInfo}
                    />
              )}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-1 rounded-[14px] border border-border bg-card shadow-sm p-5 lg:sticky lg:top-24 space-y-4" aria-label="Pré-visualização do orçamento">
          <p className="text-xs font-semibold text-muted-foreground">Pré-visualização</p>

          <div className="flex h-20 w-20 items-center justify-center rounded-[14px] border border-border bg-muted mx-auto">
            <Icon name="request_quote" className="text-3xl text-muted-foreground" />
          </div>

          <div className="text-center">
            <p className="text-base font-semibold text-foreground truncate">{primeiroItem?.descricao || "Novo orçamento"}</p>
            <p className="text-xs text-muted-foreground">{form.cliente || "Sem cliente"}</p>
          </div>

          <div>
            <PreviewLinha label="Empresa" valor={form.empresa} />
            <PreviewLinha label="NIF" valor={form.nif} />
            <PreviewLinha label="Telefone" valor={form.telefone} />
            {form.itens.map((it, i) => (
              <PreviewLinha key={i} label={`Item ${i + 1}`} valor={`${it.descricao || "—"} · ${it.quantidade || 0}× ${formatKz(it.valorUnitario)} = ${formatKz(it.total || 0)}`} />
            ))}
            {(form.servicos || []).filter((sv) => sv.descricao).map((sv, i) => (
              <PreviewLinha key={`sv-${i}`} label={`Serviço ${i + 1}`} valor={`${sv.descricao} · ${sv.mob || 1}×${sv.duracaoHoras || 8}h · ${formatKz(sv.total || 0)}`} />
            ))}
            <PreviewLinha label="Subtotal" valor={formatKz(subtotalCalc)} />
            {descontoCalc > 0 && <PreviewLinha label="Desconto" valor={`-${formatKz(descontoCalc)}`} />}
            {ivaCalc > 0 && <PreviewLinha label="IVA" valor={formatKz(ivaCalc)} />}
            <PreviewLinha label="Total" valor={formatKz(totalCalc)} acento="text-primary" />
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border/40 flex-wrap">
            <Icon name="bolt" className="text-sm text-warning-ink" />
            {form.prazoExecucao ? `Prazo: ${form.prazoExecucao}` : "Sem prazo definido"}
            {" • "}
            Custo mat.: {formatKz(form.itens.reduce((s, it) => s + custoUnitItem(it), 0))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function NovoOrcamentoPage() {
  return (
    <Suspense fallback={<div className="space-y-3" aria-label="A carregar">{Array.from({ length: 6 }).map((_, i) => (<div key={i} className="h-8 bg-muted rounded-lg" />))}</div>}>
      <NovoOrcamentoInner />
    </Suspense>
  );
}
