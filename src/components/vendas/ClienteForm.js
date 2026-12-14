"use client";

import { useMemo, useState } from "react";
import Icon from "@/components/Icon";
import SugestaoSelect from "@/components/ui/SugestaoSelect";
import { inputCls } from "@/lib/estoque";
import {
  SETORES,
  PROVINCIAS,
  MUNICIPIOS_POR_PROVINCIA,
  MUNICIPIOS_TODOS,
} from "@/lib/clienteReferencias";

const TABS = [
  { key: "identificacao", label: "01 Identificação do Cliente", icon: "person" },
  { key: "contactos", label: "02 Contactos e Localização", icon: "phone" },
  { key: "classificacao", label: "03 Classificação e Controlo", icon: "groups" },
  { key: "observacoes", label: "04 Observações & Documentos", icon: "attach_file" },
];

const TIPOS_CLIENTE = [
  "Pessoa singular", "Empresa privada", "Instituição pública", "ONG",
  "Associação/Fundação", "Organismo internacional", "Outro",
];
const UNIDADES_NEGOCIO = [
  "UN-01 Artes Gráficas",
  "UN-02 Formação Profissional",
  "UN-03 Soluções Digitais",
];
const REGIMES_CREDITO = [
  "Instituição Pública (B2G)",
  "Empresa Privada (B2B)",
  "ONG / Associação",
  "Pessoa Singular",
];

function Campo({ label, children, obrigatorio }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium leading-5 text-foreground">
        {label} {obrigatorio && <span className="text-destructive" aria-hidden="true">*</span>}
      </span>
      {children}
    </label>
  );
}

function formatBytes(n) {
  const v = Number(n || 0);
  if (!v) return "0 B";
  if (v < 1024) return `${v} B`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
  return `${(v / (1024 * 1024)).toFixed(1)} MB`;
}

function formatKz(n) {
  return `${Number(n || 0).toLocaleString("pt-AO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Kz`;
}

export default function ClienteForm({
  formId = "form-cliente",
  form,
  onChange,
  existentes = [],
  unidadesNegocio = [],
  ficheiros = [],
  onFicheiros,
  limiteCredito = 0,
}) {
  const [tab, setTab] = useState("identificacao");
  const id = (sufixo) => `${formId}-${sufixo}`;

  const sugestoesTodas = useMemo(() => {
    const fundir = (lista, campo) => {
      const mapa = new Map();
      const adicionar = (valor) => {
        const texto = String(valor || "").trim();
        if (texto) mapa.set(texto.toLowerCase(), texto);
      };
      lista.forEach(adicionar);
      for (const c of existentes) adicionar(c[campo]);
      return [...mapa.values()].sort((a, b) => a.localeCompare(b, "pt"));
    };
    // Os municípios sugeridos seguem a província escolhida.
    const municipiosDaProvincia = form.provincia
      ? MUNICIPIOS_POR_PROVINCIA[form.provincia] || []
      : MUNICIPIOS_TODOS;
    return {
      tipos: fundir(TIPOS_CLIENTE, "tipo_cliente"),
      unidades: fundir([...UNIDADES_NEGOCIO, ...unidadesNegocio.map((u) => u.nome || u)], "unidade_negocio"),
      provincias: fundir(PROVINCIAS, "provincia"),
      municipios: fundir(municipiosDaProvincia, "municipio"),
      setores: fundir(SETORES, "setor_atividade"),
    };
  }, [existentes, form.provincia, unidadesNegocio]);

  const opcoesRegime = useMemo(() => {
    const opcoes = REGIMES_CREDITO.map((rotulo) => ({
      valor: rotulo,
      rotulo: `${rotulo} — Teto Auto: ${formatKz(limiteCredito)}`,
    }));
    const atual = String(form.categoria || "").trim();
    if (atual && !opcoes.some((o) => o.valor === atual)) {
      opcoes.unshift({ valor: atual, rotulo: `${atual} — Teto Auto: ${formatKz(limiteCredito)}` });
    }
    return opcoes;
  }, [form.categoria, limiteCredito]);

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Secções do cliente" className="flex gap-1 flex-wrap bg-muted/50 border-border p-1 rounded-lg">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            aria-controls={`${formId}-painel-${t.key}`}
            id={id(`tab-${t.key}`)}
            onClick={() => setTab(t.key)}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 ${tab === t.key ? "border border-border bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/60 hover:text-foreground"}`}
          >
            <Icon name={t.icon} className="text-base" />
            <span className="hidden md:inline">{t.label}</span>
          </button>
        ))}
      </div>

      {/* O painel lateral controla o scroll; esta área acompanha o conteúdo. */}
      <div role="tabpanel" id={`${formId}-painel-${tab}`} aria-labelledby={id(`tab-${tab}`)} className="min-h-[220px] rounded-[14px] border border-border bg-card p-4 shadow-sm">
        {tab === "identificacao" && (
          <div className="flex flex-col gap-3">
            <Campo label="Código do Cliente">
              <input
                value={form.codigo || ""}
                readOnly
                disabled
                className={`${inputCls} bg-muted/60 cursor-not-allowed`}
                placeholder="Gerado automaticamente (KCLI-0001)"
              />
            </Campo>
            <Campo label="Tipo de Cliente">
              <SugestaoSelect
                id={id("tipo-cliente")}
                value={form.tipo_cliente || ""}
                opcoes={sugestoesTodas.tipos}
                onChange={(valor) => onChange("tipo_cliente", valor)}
                placeholder="Selecionar ou escrever..."
                icon="person"
              />
            </Campo>
            <Campo label="Nome / Designação Social" obrigatorio>
              <input required aria-required="true" value={form.nome || ""} onChange={(e) => onChange("nome", e.target.value)} className={inputCls} placeholder="Ex.: Gráfica Esperança, Lda." />
            </Campo>
            <Campo label="Empresa">
              <input value={form.empresa || ""} onChange={(e) => onChange("empresa", e.target.value)} className={inputCls} placeholder="Ex.: Gráfica Esperança, Lda." />
              <p className="mt-1 text-xs text-muted-foreground">
                Preencha quando o cliente é uma pessoa e a empresa é diferente do nome. Nos documentos aparecem os dois.
              </p>
            </Campo>
            <Campo label="NIF" obrigatorio>
              <input required aria-required="true" value={form.nif || ""} onChange={(e) => onChange("nif", e.target.value)} className={inputCls} placeholder="Ex.: 541236987" />
            </Campo>
            <Campo label="Categoria & Regime de Crédito" obrigatorio>
              <select
                required
                aria-required="true"
                value={form.categoria || ""}
                onChange={(e) => onChange("categoria", e.target.value)}
                className={inputCls}
              >
                <option value="">Selecionar categoria e regime...</option>
                {opcoesRegime.map((o) => (
                  <option key={o.valor} value={o.valor}>{o.rotulo}</option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                Teto automático definido em Tesouraria › Dívidas / Limites de crédito.
              </p>
            </Campo>
          </div>
        )}

        {tab === "contactos" && (
          <div className="flex flex-col gap-3">
            <Campo label="Telefone Principal" obrigatorio>
              <input required aria-required="true" value={form.telefone || ""} onChange={(e) => onChange("telefone", e.target.value)} className={inputCls} placeholder="Ex.: +244 923 456 789" />
            </Campo>
            <Campo label="Correio Electrónico">
              <input type="email" value={form.email || ""} onChange={(e) => onChange("email", e.target.value)} className={inputCls} placeholder="Ex.: contato@empresa.ao" />
            </Campo>
            <Campo label="Província">
              <SugestaoSelect
                id={id("provincia")}
                value={form.provincia || ""}
                opcoes={sugestoesTodas.provincias}
                onChange={(valor) => onChange("provincia", valor)}
                placeholder="Selecionar ou escrever..."
                icon="pin_drop"
              />
            </Campo>
            <div className="flex flex-col gap-3">
              <Campo label="Município">
                <SugestaoSelect
                  id={id("municipio")}
                  value={form.municipio || ""}
                  opcoes={sugestoesTodas.municipios}
                  onChange={(valor) => onChange("municipio", valor)}
                  placeholder="Selecionar ou escrever..."
                  icon="pin_drop"
                />
              </Campo>
              <Campo label="Morada">
                <input value={form.endereco || ""} onChange={(e) => onChange("endereco", e.target.value)} className={inputCls} placeholder="Ex.: Rua Major Kanhangulo, 145" />
              </Campo>
            </div>
          </div>
        )}

        {tab === "classificacao" && (
          <div className="flex flex-col gap-3">
            <Campo label="Sector de Actividade">
              <SugestaoSelect
                id={id("setor")}
                value={form.setor_atividade || ""}
                opcoes={sugestoesTodas.setores}
                onChange={(valor) => onChange("setor_atividade", valor)}
                placeholder="Selecionar ou escrever..."
                icon="factory"
              />
            </Campo>
            <Campo label="Unidade de Negócio">
              <SugestaoSelect
                id={id("unidade-negocio")}
                value={form.unidade_negocio || ""}
                opcoes={sugestoesTodas.unidades}
                onChange={(valor) => onChange("unidade_negocio", valor)}
                placeholder="Selecionar ou escrever..."
                icon="factory"
              />
            </Campo>
            <Campo label="Limite de Crédito Próprio (Kz)">
              <input
                type="number"
                min="0"
                value={form.limite_credito ?? ""}
                onChange={(e) => onChange("limite_credito", e.target.value)}
                className={inputCls}
                placeholder="0,00"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Limite individual deste cliente. 0 usa o limite global da empresa.
              </p>
            </Campo>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium leading-5 text-foreground">Estado do Cadastro</span>
              <div className="flex gap-3 pt-1">
                {[
                  { valor: true, rotulo: "Activo" },
                  { valor: false, rotulo: "Inactivo" },
                ].map((o) => (
                  <label key={o.rotulo} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name={`${formId}-estado`}
                      checked={o.valor ? form.ativo !== false : form.ativo === false}
                      onChange={() => onChange("ativo", o.valor)}
                      className="w-4 h-4 accent-primary"
                    />
                    <span className={o.valor ? "text-foreground font-medium" : "text-muted-foreground"}>{o.rotulo}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "observacoes" && (
          <div className="flex flex-col gap-3">
            <Campo label="Observações">
              <textarea
                rows={3}
                value={form.observacoes || ""}
                onChange={(e) => onChange("observacoes", e.target.value)}
                className={`${inputCls} resize-y`}
                placeholder="Notas internas sobre o cliente..."
              />
            </Campo>
            <Campo label="Documentos">
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={(e) => {
                  const novos = Array.from(e.target.files || []);
                  if (novos.length) onFicheiros?.([...ficheiros, ...novos]);
                  e.target.value = "";
                }}
                className={inputCls}
              />
              {ficheiros.length > 0 && (
                <ul className="mt-1 space-y-1">
                  {ficheiros.map((f, i) => (
                    <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/40 px-2.5 py-1.5 text-xs shadow-sm">
                      <span className="min-w-0 truncate text-foreground">
                        <Icon name="attach_file" className="mr-1.5 text-sm align-[-2px] text-muted-foreground" />
                        {f.name}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-muted-foreground">{formatBytes(f.size)}</span>
                        <button
                          type="button"
                          onClick={() => onFicheiros?.(ficheiros.filter((_, j) => j !== i))}
                          className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-error/10 hover:text-error-ink"
                          title="Remover ficheiro"
                        >
                          <Icon name="close" className="text-sm" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                PDF ou imagem, até 10 MB cada. Os documentos são anexados ao guardar o cliente.
              </p>
            </Campo>
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground">* Campos de preenchimento obrigatório</p>
    </div>
  );
}
