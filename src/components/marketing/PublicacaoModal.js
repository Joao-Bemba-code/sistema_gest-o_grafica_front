"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/estoque";
import PassosIndicador from "./PassosIndicador";

const PLATAFORMAS = [
  { valor: "instagram", label: "Instagram" },
  { valor: "facebook", label: "Facebook" },
  { valor: "linkedin", label: "LinkedIn" },
  { valor: "tiktok", label: "TikTok" },
  { valor: "x", label: "X (Twitter)" },
  { valor: "outro", label: "Outro" },
];
const ESTADOS = [
  { valor: "agendada", label: "Agendada" },
  { valor: "publicada", label: "Publicada" },
  { valor: "cancelada", label: "Cancelada" },
];

const PASSOS = [
  "Identificação da publicação",
  "Alcance e tráfego pago",
  "Conteúdo e checklist",
];

// Lê a imagem escolhida, redimensiona (máx. 1280px) e devolve um data URL JPEG.
function prepararImagem(ficheiro) {
  return new Promise((resolve, reject) => {
    if (!ficheiro || !ficheiro.type.startsWith("image/")) {
      reject(new Error("Escolha um ficheiro de imagem (PNG, JPG ou WEBP)."));
      return;
    }
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Imagem inválida."));
      img.onload = () => {
        const max = 1280;
        const escala = Math.min(1, max / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * escala));
        const h = Math.max(1, Math.round((img.height || 1) * escala));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        } catch {
          reject(new Error("Não foi possível preparar a imagem."));
        }
      };
      img.src = String(leitor.result || "");
    };
    leitor.readAsDataURL(ficheiro);
  });
}

export default function PublicacaoModal({ open, onClose, publicacao, campanhas = [], onConfirm }) {
  const [form, setForm] = useState(() => ({
    plataforma: publicacao?.plataforma || "instagram",
    campanha_id: publicacao?.campanha_id ? String(publicacao.campanha_id) : "",
    data_publicacao: publicacao?.data_publicacao || new Date().toISOString().slice(0, 10),
    hora_publicacao: publicacao?.hora_publicacao || "",
    conteudo: publicacao?.conteudo || "",
    imagem: publicacao?.imagem || "",
    cta: publicacao?.cta || "",
    estado: publicacao?.estado || "agendada",
    alcance_meta: publicacao?.alcance_meta ?? "",
    alcance: publicacao?.alcance ?? "",
    visualizacoes: publicacao?.visualizacoes ?? "",
    visualizadores: publicacao?.visualizadores ?? "",
    link: publicacao?.link || "",
    verba_paga: publicacao?.verba_paga ?? "",
    ordem_pagamento: publicacao?.ordem_pagamento || "",
    aprovado_por: publicacao?.aprovado_por || "",
    checklist: publicacao?.checklist || "",
    responsavel: publicacao?.responsavel || "",
    observacoes: publicacao?.observacoes || "",
  }));
  const [erro, setErro] = useState("");
  const [submetendo, setSubmetendo] = useState(false);
  const [passo, setPasso] = useState(1);
  const [aPrepararImagem, setAPrepararImagem] = useState(false);

  const escolherImagem = async (e) => {
    const ficheiro = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!ficheiro) return;
    setErro("");
    setAPrepararImagem(true);
    try {
      const dataUrl = await prepararImagem(ficheiro);
      set("imagem", dataUrl);
    } catch (err) {
      setErro(err.message || "Erro ao carregar a imagem");
    } finally {
      setAPrepararImagem(false);
    }
  };

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const valida = () => {
    if (!String(form.conteudo || "").trim()) { setErro("Informe o conteúdo da publicação"); return false; }
    if (!form.data_publicacao) { setErro("Informe a data da publicação"); return false; }
    return true;
  };

  const confirmar = async () => {
    setErro("");
    if (!valida()) return;
    setSubmetendo(true);
    const ok = await onConfirm(form);
    setSubmetendo(false);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={publicacao ? "Editar Publicação" : "Nova Publicação"}
      icon="share"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={() => (passo === 1 ? onClose() : setPasso((p) => p - 1))}>
            {passo === 1 ? "Cancelar" : "Anterior"}
          </Button>
          {passo < 3 ? (
            <Button onClick={() => setPasso((p) => Math.min(3, p + 1))}>
              Próximo <Icon name="arrow_forward" className="text-lg" />
            </Button>
          ) : (
            <Button onClick={confirmar} loading={submetendo}>
              <Icon name="check" className="text-lg" /> Guardar Publicação
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <PassosIndicador titulos={PASSOS} passo={passo} setPasso={setPasso} />
        {passo === 1 && (
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            1. Identificação da publicação
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Código da Peça" hint="Gerado automaticamente (SOC-AAAA-0000).">
              <input value={publicacao?.codigo || ""} readOnly disabled className={inputCls} placeholder="Automático" />
            </FormField>
            <FormField label="Plataforma" obrigatorio>
              <select value={form.plataforma} onChange={(e) => set("plataforma", e.target.value)} className={inputCls}>
                {PLATAFORMAS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Campanha Associada">
              <select value={form.campanha_id} onChange={(e) => set("campanha_id", e.target.value)} className={inputCls}>
                <option value="">Sem campanha</option>
                {campanhas.map((c) => (
                  <option key={c.id} value={c.id}>{c.codigo ? `${c.codigo} — ` : ""}{c.nome}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Estado">
              <select value={form.estado} onChange={(e) => set("estado", e.target.value)} className={inputCls}>
                {ESTADOS.map((o) => <option key={o.valor} value={o.valor}>{o.label}</option>)}
              </select>
            </FormField>
            <FormField label="Data Programada" obrigatorio>
              <input type="date" value={form.data_publicacao} onChange={(e) => set("data_publicacao", e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Hora">
              <input type="time" value={form.hora_publicacao} onChange={(e) => set("hora_publicacao", e.target.value)} className={inputCls} />
            </FormField>
            <FormField label="Responsável pela Execução">
              <input value={form.responsavel} onChange={(e) => set("responsavel", e.target.value)} className={inputCls} placeholder="Responsável" />
            </FormField>
            <FormField label="Aprovado Por">
              <input value={form.aprovado_por} onChange={(e) => set("aprovado_por", e.target.value)} className={inputCls} placeholder="Aprovação (Bandeja 01)" />
            </FormField>
          </div>
        </section>
        )}

        {passo === 2 && (
        <section className="space-y-3">
          <h3 className="border-b border-border pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            2. Alcance e tráfego pago
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Alcance Pretendido" hint="Meta de contas a alcançar.">
              <input type="number" min="0" value={form.alcance_meta} onChange={(e) => set("alcance_meta", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Alcance Alcançado" hint="Nº real das estatísticas.">
              <input type="number" min="0" value={form.alcance} onChange={(e) => set("alcance", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Verba Paga (Kz)">
              <input type="number" min="0" value={form.verba_paga} onChange={(e) => set("verba_paga", e.target.value)} className={inputCls} placeholder="0,00" />
            </FormField>
            <FormField label="Ordem de Pagamento">
              <input value={form.ordem_pagamento} onChange={(e) => set("ordem_pagamento", e.target.value)} className={inputCls} placeholder="Ex.: KSCP-TES-F03/____" />
            </FormField>
          </div>
          <FormField label="Link da Publicação" hint="Cole o link do Facebook, Instagram ou TikTok. Depois use «Atualizar estatísticas» na lista para buscar visualizações, visualizadores, gostos e comentários.">
            <input type="url" value={form.link} onChange={(e) => set("link", e.target.value)} className={inputCls} placeholder="https://www.instagram.com/p/..." />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Visualizações" hint="Preencha à mão se a Meta bloquear a leitura automática.">
              <input type="number" min="0" value={form.visualizacoes} onChange={(e) => set("visualizacoes", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
            <FormField label="Visualizadores" hint="Número de contas únicas que viram a publicação.">
              <input type="number" min="0" value={form.visualizadores} onChange={(e) => set("visualizadores", e.target.value)} className={inputCls} placeholder="0" />
            </FormField>
          </div>
          {(publicacao?.visualizacoes != null || publicacao?.visualizadores != null || publicacao?.estatisticas_em) && (
            <p className="text-[11px] text-muted-foreground">
              Última leitura: {publicacao?.estatisticas_em ? new Date(publicacao.estatisticas_em).toLocaleString("pt-AO") : "—"}
              {" · "}Visualizações: {publicacao?.visualizacoes != null ? Number(publicacao.visualizacoes).toLocaleString("pt-AO") : "—"}
              {" · "}Visualizadores: {publicacao?.visualizadores != null ? Number(publicacao.visualizadores).toLocaleString("pt-AO") : "—"}
            </p>
          )}
        </section>
        )}

        {passo === 3 && (
        <div className="space-y-5">
        <FormField label="Imagem da Publicação" hint="PNG, JPG ou WEBP. A imagem aparece na lista de publicações.">
          {form.imagem ? (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.imagem} alt="Pré-visualização da publicação" className="max-h-56 w-auto max-w-full rounded-lg border border-border object-contain" />
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="pub-imagem" className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                  <Icon name="upload" className="text-base" /> Trocar imagem
                </label>
                <button type="button" onClick={() => set("imagem", "")} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted">
                  <Icon name="delete" className="text-base" /> Remover
                </button>
              </div>
            </div>
          ) : (
            <label htmlFor="pub-imagem" className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 px-4 py-6 text-center transition-colors hover:bg-muted/60">
              <Icon name="add_photo_alternate" className="text-2xl text-muted-foreground" />
              <span className="text-xs font-medium text-foreground">{aPrepararImagem ? "A preparar imagem..." : "Clique para inserir a imagem da publicação"}</span>
              <span className="text-[11px] text-muted-foreground">PNG, JPG ou WEBP</span>
            </label>
          )}
          <input id="pub-imagem" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={escolherImagem} disabled={aPrepararImagem} />
        </FormField>
        <FormField label="Conteúdo / Legenda Oficial" obrigatorio>
          <textarea rows={4} value={form.conteudo} onChange={(e) => set("conteudo", e.target.value)} className={`${inputCls} resize-y`} placeholder="Escreva o conteúdo da publicação..." />
        </FormField>
        <FormField label="Chamada para Ação (CTA)">
          <input value={form.cta} onChange={(e) => set("cta", e.target.value)} className={inputCls} placeholder="Ex.: WhatsApp 937 240 155 | comercial@kamatambu.com" />
        </FormField>
        <FormField label="Checklist antes de Publicar">
          <textarea rows={2} value={form.checklist} onChange={(e) => set("checklist", e.target.value)} className={`${inputCls} resize-y`} placeholder="Arte final aprovada na Bandeja 01; logótipo discreto; domínio e telefone conferidos." />
        </FormField>
        <FormField label="Observações">
          <textarea rows={2} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} className={`${inputCls} resize-y`} placeholder="Notas internas..." />
        </FormField>
        </div>
        )}

        {erro && (
          <p role="alert" className="flex items-center gap-2 text-xs font-semibold text-destructive bg-destructive/10 rounded-xl px-3 py-2.5">
            <Icon name="error" className="text-base" /> {erro}
          </p>
        )}
      </div>
    </Modal>
  );
}
