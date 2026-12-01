"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import { Button } from "@/components/ui/Button";
import MaquinaForm from "@/components/maquinas/MaquinaForm";
import useEstoque from "@/hooks/useEstoque";
import { criar } from "@/services/maquinas";
import { blankMaquina, camposNumericosMaquina } from "@/lib/maquinas";
import { useToast } from "@/components/Toast";

export default function NovaMaquinaPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const { categorias, fornecedores, carregando } = useEstoque();
  const [form, setForm] = useState(blankMaquina);
  const [salvando, setSalvando] = useState(false);

  const aoSubmeter = async (e) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const dadosNum = { ...form, categoria_id: Number(form.categoria_id) || null };
      camposNumericosMaquina.forEach((k) => { dadosNum[k] = Number(dadosNum[k]) || 0; });
      await criar(dadosNum);
      addToast("Máquina registada com sucesso", "success");
      router.push("/maquinas");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao registar máquina", "error");
    } finally { setSalvando(false); }
  };

  return (
    <div className="space-y-5">
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/maquinas")}
            aria-label="Voltar à maquinária"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors shrink-0"
          >
            <Icon name="arrow_back" className="text-base" />
          </button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Nova máquina</h1>
            <p className="text-sm text-muted-foreground">Registar nova máquina no parque industrial.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => router.push("/maquinas")}>Cancelar</Button>
          <Button type="submit" form="form-maquina" loading={salvando}>
            <Icon name="save" className="text-base" /> Guardar máquina
          </Button>
        </div>
      </div>

      <div className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] overflow-hidden">
        <div className="p-5 sm:p-6">
          {carregando && categorias.length === 0 ? (
            <div className="space-y-3" aria-label="A carregar formulário">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 bg-muted rounded-lg" />
              ))}
            </div>
          ) : (
            <MaquinaForm
              formId="form-maquina"
              form={form}
              onChange={(campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))}
              onSubmit={aoSubmeter}
              categorias={categorias}
              fornecedores={fornecedores}
            />
          )}
        </div>
      </div>
    </div>
  );
}
