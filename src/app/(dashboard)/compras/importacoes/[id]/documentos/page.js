"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Icon from "@/components/Icon";
import PageHeader from "@/components/ui/PageHeader";
import { CardSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { podeAtual } from "@/lib/permissoes";
import { DOCUMENTOS_IMPORTACAO } from "@/lib/importacaoDocumentos";
import * as servicoImportacoes from "@/services/importacoes";

export default function DocumentosImportacaoPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id;
  const { addToast } = useToast();
  const podeEditar = podeAtual("compras", "editar");

  const [processo, setProcesso] = useState(null);
  const [ficheiros, setFicheiros] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviandoDoc, setEnviandoDoc] = useState("");

  const carregar = useCallback(async () => {
    try {
      const [p, docs] = await Promise.all([
        servicoImportacoes.buscar(id),
        servicoImportacoes.listarDocumentos(id),
      ]);
      setProcesso(p);
      setFicheiros(Array.isArray(docs) ? docs : []);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao carregar os documentos", "error");
      router.push("/compras?tab=importacao");
    } finally {
      setCarregando(false);
    }
  }, [id, addToast, router]);

  useEffect(() => {
    if (id) carregar();
  }, [id, carregar]);

  const enviarDoc = async (tipo, ficheiro) => {
    if (!ficheiro) return;
    setEnviandoDoc(tipo);
    try {
      await servicoImportacoes.anexarDocumento(id, tipo, ficheiro);
      const docs = await servicoImportacoes.listarDocumentos(id);
      setFicheiros(Array.isArray(docs) ? docs : []);
      addToast("Documento enviado", "success");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao enviar o documento", "error");
    } finally {
      setEnviandoDoc("");
    }
  };

  const abrirDoc = async (docId) => {
    try {
      await servicoImportacoes.abrirDocumento(docId);
    } catch {
      addToast("Erro ao abrir o documento", "error");
    }
  };

  const removerDoc = async (docId) => {
    try {
      await servicoImportacoes.removerDocumento(docId);
      setFicheiros((lista) => lista.filter((f) => f.id !== docId));
      addToast("Documento removido", "success");
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao remover o documento", "error");
    }
  };

  const enviados = DOCUMENTOS_IMPORTACAO.filter((d) =>
    ficheiros.some((f) => f.tipo === d.chave)
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => router.push("/compras?tab=importacao")}
          aria-label="Voltar à importação"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Icon name="arrow_back" className="text-base" />
        </button>
        <PageHeader
          titulo="Documentos da importação"
          descricao={
            processo
              ? `${processo.numero} · ${processo.fornecedor_internacional || "—"} · ${enviados} de ${DOCUMENTOS_IMPORTACAO.length} enviados`
              : "Ficheiros do dossier de importação"
          }
        />
      </div>

      <div className="rounded-[14px] border border-border bg-card p-4 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] sm:p-5">
        {carregando ? (
          <CardSkeleton lines={6} />
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Envie o PDF de cada documento. Um novo envio substitui o ficheiro anterior do mesmo documento.
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DOCUMENTOS_IMPORTACAO.map((d) => {
                const ficheiro = ficheiros.find((f) => f.tipo === d.chave);
                return (
                  <div key={d.chave} className="space-y-1.5 rounded-lg border border-border px-3 py-2 text-sm text-foreground">
                    <p className="font-medium">{d.label}</p>
                    {ficheiro ? (
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="max-w-48 truncate text-muted-foreground" title={ficheiro.nome_original}>
                          {ficheiro.nome_original}
                        </span>
                        <button type="button" onClick={() => abrirDoc(ficheiro.id)}
                          className="font-medium text-brand-ink hover:underline">
                          Ver
                        </button>
                        {podeEditar && (
                          <button type="button" onClick={() => removerDoc(ficheiro.id)}
                            className="font-medium text-error-ink hover:underline">
                            Remover
                          </button>
                        )}
                      </div>
                    ) : (
                      <div>
                        <input type="file" accept="application/pdf"
                          disabled={!podeEditar || enviandoDoc === d.chave}
                          onChange={(e) => {
                            const arq = e.target.files?.[0];
                            if (arq) enviarDoc(d.chave, arq);
                            e.target.value = "";
                          }}
                          className="block w-full text-xs text-muted-foreground file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-2 file:py-1 file:text-xs file:font-medium file:text-foreground" />
                        {enviandoDoc === d.chave && (
                          <p className="mt-1 text-xs text-muted-foreground">A enviar...</p>
                        )}
                        {!podeEditar && (
                          <p className="mt-1 text-xs text-muted-foreground">Sem permissão para enviar ficheiros.</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
