"use client";

import { useState } from "react";
import { LuArrowRight, LuCheck, LuLoaderCircle } from "react-icons/lu";
import api from "@/services/api";
import { contacto, pedidoDemonstracao } from "@/content/landingPage";

const inputCls =
  "h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-[3px] focus:ring-ring/30";

const labelCls = "flex flex-col gap-1.5 text-xs font-medium text-foreground";

function mensagemErro(err) {
  const status = err?.response?.status;
  const doBackend = err?.response?.data?.erro;
  if (status === 404) {
    return `O serviço de pedidos está temporariamente indisponível. Tente novamente ou envie um e-mail para ${contacto.email}.`;
  }
  if (status === 429) {
    return doBackend || "Enviou vários pedidos recentemente. Aguarde alguns minutos.";
  }
  if (!err?.response) {
    return "Não foi possível ligar ao servidor. Verifique a ligação à internet e tente novamente.";
  }
  return doBackend || "Não foi possível enviar o pedido. Tente novamente.";
}

export default function ContactForm() {
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (enviando) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const dados = new FormData(form);
    // Campo invisível para atrair robôs; se vier preenchido, ignora em silêncio.
    if (String(dados.get("website") || "").trim()) {
      setEnviado(true);
      return;
    }

    setErro("");
    setEnviando(true);
    try {
      await api.post("/publico/demonstracao", {
        nome: dados.get("nome"),
        empresa: dados.get("empresa"),
        email: dados.get("email"),
        telefone: dados.get("telefone") || "",
        mensagem: dados.get("mensagem"),
        consentimento: dados.get("consentimento") === "on",
        origem: "landing",
      });
      setEnviado(true);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-3xl border border-brand/30 bg-brand-subtle/40 p-8 text-center"
        role="status"
        aria-live="polite"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-brand-foreground">
          <LuCheck className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
          Pedido recebido
        </h3>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {pedidoDemonstracao.sucesso}
        </p>
        <button
          type="button"
          onClick={() => setEnviado(false)}
          className="mt-6 inline-flex h-10 items-center justify-center rounded-full border border-border bg-background px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          Enviar outro pedido
        </button>
      </div>
    );
  }

  return (
    <form
      className="landing-card-sheen relative overflow-hidden rounded-3xl border border-border p-6 text-left shadow-[var(--shadow-card)] backdrop-blur-sm sm:p-7"
      onSubmit={handleSubmit}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand to-transparent"
      />
      <p className="relative font-mono text-[10px] uppercase tracking-[0.18em] text-brand-ink">
        {pedidoDemonstracao.etiqueta}
      </p>
      <h3 className="relative mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
        {pedidoDemonstracao.titulo}
      </h3>
      <p className="relative mt-1 text-sm text-muted-foreground">{pedidoDemonstracao.descricao}</p>

      {erro && (
        <div
          className="mt-5 rounded-xl border border-error/25 bg-error/10 px-3.5 py-2.5 text-sm text-error-ink"
          role="alert"
          aria-live="assertive"
        >
          {erro}
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className={labelCls} htmlFor="pedido-nome">
          Nome completo
          <input
            id="pedido-nome"
            name="nome"
            type="text"
            placeholder="Ex.: Ana Martins"
            autoComplete="name"
            required
            minLength={2}
            maxLength={200}
            className={inputCls}
          />
        </label>
        <label className={labelCls} htmlFor="pedido-empresa">
          Empresa
          <input
            id="pedido-empresa"
            name="empresa"
            type="text"
            placeholder="Nome da sua gráfica"
            autoComplete="organization"
            required
            minLength={2}
            maxLength={200}
            className={inputCls}
          />
        </label>
        <label className={labelCls} htmlFor="pedido-email">
          E-mail profissional
          <input
            id="pedido-email"
            name="email"
            type="email"
            placeholder="nome@empresa.co.ao"
            autoComplete="email"
            required
            maxLength={200}
            className={inputCls}
          />
        </label>
        <label className={labelCls} htmlFor="pedido-telefone">
          Telefone <span className="font-normal text-muted-foreground">(opcional)</span>
          <input
            id="pedido-telefone"
            name="telefone"
            type="tel"
            placeholder="+244 9xx xxx xxx"
            autoComplete="tel"
            maxLength={50}
            className={inputCls}
          />
        </label>
      </div>

      <label className={`${labelCls} mt-4`} htmlFor="pedido-mensagem">
        O que gostaria de simplificar?
        <textarea
          id="pedido-mensagem"
          name="mensagem"
          placeholder="Conte-nos brevemente sobre a sua gráfica e as suas necessidades."
          rows={3}
          required
          minLength={8}
          maxLength={4000}
          className="min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-brand focus:ring-[3px] focus:ring-ring/30"
        />
      </label>

      <label
        className="mt-4 flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground"
        htmlFor="pedido-consentimento"
      >
        <input
          id="pedido-consentimento"
          name="consentimento"
          type="checkbox"
          required
          className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--brand)]"
        />
        <span>
          Autorizo o contacto da equipa KAMGEST sobre este pedido. Os dados são usados
          apenas para responder a este contacto.
        </span>
      </label>

      {/* Honeypot anti-spam */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />

      <button
        type="submit"
        disabled={enviando}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60 sm:w-auto"
      >
        {enviando ? (
          <>
            <LuLoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            A enviar...
          </>
        ) : (
          <>
            Pedir demonstração
            <LuArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
      <p className="mt-3 text-xs text-muted-foreground">{pedidoDemonstracao.aviso}</p>

      <p className="mt-4 text-xs text-muted-foreground">
        Prefere falar directamente?{" "}
        <a
          href={contacto.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline underline-offset-4 hover:text-brand-ink"
        >
          WhatsApp {contacto.telefone}
        </a>
      </p>
    </form>
  );
}
