"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import MaterialForm from "@/components/estoque/MaterialForm";
import useEstoque from "@/hooks/useEstoque";
import { blankItem, formatKz, toNum, tiposEstoque, tipoChaveDe } from "@/lib/estoque";

const ICONE_GRUPO = {
  materia_prima: "inventory",
  artigo: "inventory_2",
  produto_acabado: "inventory_2",
  servico: "home_repair_service",
  maquina: "precision_manufacturing",
};

function PreviewLinha({ label, valor, acento }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium truncate text-right ${acento || "text-foreground"}`}>{valor || "—"}</span>
    </div>
  );
}

export default function NovoMaterialPage() {
  const router = useRouter();
  const { categorias, fornecedores, formatos, materiais, carregando, salvarMaterial } = useEstoque();
  const [form, setForm] = useState(blankItem);
  const [salvando, setSalvando] = useState(false);

  const aoSubmeter = async (e) => {
    e.preventDefault();
    setSalvando(true);
    const ok = await salvarMaterial(form, null);
    setSalvando(false);
    if (ok) router.push("/estoque");
  };

  const espec = form.especificacoes || {};
  const categoriaNome = espec.categoria || "—";
  const iconeCategoria = ICONE_GRUPO[tipoChaveDe(espec.grupo)] || "category";
  const custoTotal = toNum(form.custo_unit) * toNum(form.estoque_max);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/estoque")}
            aria-label="Voltar ao estoque"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <Icon name="arrow_back" className="text-base" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Novo material</h1>
            <p className="text-sm text-muted-foreground">Registar novo material no inventário.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => router.push("/estoque")}>Cancelar</Button>
          <Button type="submit" form="form-material" loading={salvando}>
            <Icon name="save" className="text-base" /> Guardar material
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 items-start">
        <div className="lg:col-span-2">
          <div className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
            <div className="p-5 sm:p-6">
              {carregando && categorias.length === 0 ? (
                <div className="space-y-3" aria-label="A carregar formulário">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-10 bg-muted rounded-lg" />
                  ))}
                </div>
              ) : (
                <MaterialForm
                  formId="form-material"
                  form={form}
                  onChange={(campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))}
                  onSubmit={aoSubmeter}
                  categorias={categorias}
                  fornecedores={fornecedores}
                  formatos={formatos}
                  materiais={materiais}
                />
              )}
            </div>
          </div>
        </div>

        <aside className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] p-5 lg:sticky lg:top-24 space-y-4" aria-label="Pré-visualização do material">
          <p className="text-sm font-semibold text-muted-foreground">Pré-visualização</p>

          <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-border bg-muted mx-auto">
            <Icon name={iconeCategoria} className="text-3xl text-muted-foreground" />
          </div>

          <div className="text-center">
            <p className="text-base font-semibold text-foreground truncate">{form.nome || "Novo material"}</p>
            <p className="text-xs text-muted-foreground">{form.codigo || "A gerar"}</p>
          </div>

          <div>
            <PreviewLinha label="Categoria" valor={categoriaNome} />
            <PreviewLinha label="Família" valor={espec.familia} />
            <PreviewLinha label="Grupo" valor={espec.grupo} />
            <PreviewLinha label="Subfamília" valor={espec.subfamilia} />
            <PreviewLinha label="Unidade" valor={form.unidade} />
            <PreviewLinha label="Formato" valor={form.formato} />
            <PreviewLinha label="Gramagem" valor={form.gramagem ? `${form.gramagem} g/m²` : ""} />
            <PreviewLinha label="Tipo de estoque" valor={tiposEstoque.find((t) => t === form.tipo_estoque)} />
            <PreviewLinha label="Custo unitário" valor={formatKz(form.custo_unit)} />
            <PreviewLinha label="Valor máx. stock" valor={formatKz(custoTotal)} acento="text-foreground font-semibold" />
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
            <Icon name="info" className="text-sm" />
            {form.controla_lote ? "Rastreabilidade por lote ativa" : "Sem controlo de lotes"}
            {" • "}
            {toNum(form.percentual_quebra) > 0 ? `Quebra ${form.percentual_quebra}%` : "Sem quebra técnica"}
          </div>
        </aside>
      </div>
    </div>
  );
}
