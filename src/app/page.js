import Link from "next/link";
import {
  LuArrowRight,
  LuArrowUpRight,
  LuBoxes,
  LuCheck,
  LuClock,
  LuFileCheck,
  LuLandmark,
  LuMail,
  LuMapPin,
  LuPhone,
  LuPlus,
  LuPrinter,
} from "react-icons/lu";
import Carousel from "@/components/landing/Carousel";
import LandingNav from "@/components/landing/LandingNav";
import LandingReveal from "@/components/landing/LandingReveal";
import PricingSection from "@/components/landing/PricingSection";
import DashboardPreview from "@/components/landing/DashboardPreview";
import {
  clientes,
  contacto,
  equipa,
  faq,
  funcionalidades,
  hero,
  marca,
  passos,
  resultados,
  rodape,
  ticker,
} from "@/content/landingPage";

export const metadata = {
  title: "KAMGEST — Sistema de gestão para gráficas",
  description:
    "Orçamentos, produção, stock, faturação AGT e tesouraria num só sistema. Feito para gráficas em Angola.",
  openGraph: {
    title: "KAMGEST — Sistema de gestão para gráficas",
    description:
      "Orçamentos, produção, stock, faturação AGT e tesouraria num só sistema. Feito para gráficas em Angola.",
    type: "website",
    locale: "pt_AO",
    siteName: marca.nome,
  },
};

const ICONES = {
  producao: LuPrinter,
  faturacao: LuFileCheck,
  stock: LuBoxes,
  tesouraria: LuLandmark,
};

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const etiqueta = "font-mono text-[11px] uppercase tracking-[0.22em] text-brand-ink";
const tituloSeccao =
  "mt-3 text-balance font-display text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-foreground sm:text-5xl";
const cartao =
  "rounded-3xl border border-border bg-card/80 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[var(--shadow-card-hover)]";

export default function InicioPage() {
  return (
    <div className="landing relative min-h-dvh overflow-x-clip bg-background text-foreground">
      <noscript>
        <style>{`.landing-reveal{opacity:1!important;transform:none!important}`}</style>
      </noscript>

      <a
        href="#conteudo"
        className="sr-only rounded-full bg-brand px-4 py-2 text-sm font-medium text-brand-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]"
      >
        Saltar para o conteúdo
      </a>

      <LandingNav />

      <main id="conteudo">
        {/* Hero */}
        <section className="relative isolate overflow-hidden border-b border-border">
          <div
            aria-hidden="true"
            className="landing-glow pointer-events-none absolute inset-x-0 -top-56 -z-10 h-[46rem] animate-landing-lamp"
          />
          <div
            aria-hidden="true"
            className="landing-grid pointer-events-none absolute inset-0 -z-10 opacity-70"
          />

          <div className={`${container} relative pb-16 pt-16 sm:pt-24 lg:pt-28`}>
            <div className="mx-auto max-w-4xl text-center">
              <h1 className="animate-landing-rise text-balance font-display text-[clamp(2.85rem,1.3rem+6.1vw,5.4rem)] font-semibold leading-[0.94] tracking-[-0.035em] text-foreground [animation-delay:80ms]">
                {hero.titulo}{" "}
                <span className="relative inline-block text-brand-ink">
                  {hero.destaque}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-0 h-[0.09em] w-full rounded-full bg-brand/60"
                  />
                </span>
              </h1>

              <p className="animate-landing-rise mx-auto mt-7 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg [animation-delay:140ms]">
                {hero.descricao}
              </p>

              <div className="animate-landing-rise mt-9 flex flex-col items-center justify-center gap-2 sm:flex-row [animation-delay:200ms]">
                <a
                  href={hero.ctaPrimario.href}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-auto"
                >
                  {hero.ctaPrimario.rotulo}
                  <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={hero.ctaSecundario.href}
                  className="inline-flex h-11 w-full items-center justify-center rounded-full border border-border bg-background/60 px-6 text-sm font-medium text-foreground outline-none backdrop-blur transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-auto"
                >
                  {hero.ctaSecundario.rotulo}
                </a>
              </div>

              <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {hero.prova}
              </p>
            </div>

            <div className="relative mx-auto mt-14 max-w-5xl animate-landing-rise [animation-delay:280ms]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-12 -top-10 h-32 rounded-[100%] bg-brand/20 blur-3xl"
              />
              <DashboardPreview />
            </div>
          </div>

          <div className="border-t border-border bg-muted/40">
            <div className={`${container} grid gap-6 py-7 sm:grid-cols-3`}>
              {hero.destaques.map((item) => (
                <div key={item.rotulo} className="flex items-baseline gap-3">
                  <span className="font-display text-3xl font-semibold tracking-[-0.04em] text-foreground">
                    {item.valor}
                  </span>
                  <span className="text-xs leading-snug text-muted-foreground">
                    {item.rotulo}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Marquee de módulos */}
        <section
          aria-label="Módulos incluídos no KAMGEST"
          className="landing-marquee-group overflow-hidden border-b border-border bg-brand-subtle/60 py-5"
        >
          <div className="[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <div className="landing-marquee items-center">
              {[0, 1].map((duplicado) => (
                <div
                  key={duplicado}
                  aria-hidden={duplicado === 1 ? "true" : undefined}
                  className="flex shrink-0 items-center gap-10 pr-10"
                >
                  {ticker.map((item) => (
                    <span
                      key={`${duplicado}-${item}`}
                      className="flex items-center gap-3 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
                    >
                      <span className="h-1 w-1 rounded-full bg-brand-ink" aria-hidden="true" />
                      {item}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Clientes */}
        <LandingReveal
          as="section"
          aria-label={clientes.etiqueta}
          className="border-b border-border"
        >
          <div className={`${container} py-12 sm:py-16`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <p className={etiqueta}>{clientes.etiqueta}</p>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                {clientes.titulo}
              </p>
            </div>
            <Carousel
              ariaLabel={clientes.etiqueta}
              className="mt-10"
              itemClassName="w-[264px] sm:w-[320px] lg:w-[360px]"
            >
              {clientes.itens.map((cliente) => {
                const iniciais = cliente.nome
                  .split(" ")
                  .filter((palavra) => palavra.length > 2)
                  .slice(0, 2)
                  .map((palavra) => palavra[0])
                  .join("");

                return (
                  <article
                    key={cliente.nome}
                    className="group relative flex h-full items-center gap-4 overflow-hidden rounded-3xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-colors duration-300 hover:border-brand/60 hover:shadow-[var(--shadow-card-hover)]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-brand/25 blur-2xl"
                    />
                    <span
                      aria-hidden="true"
                      className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-brand/30 bg-brand-subtle font-display text-lg font-semibold tracking-[-0.02em] text-brand-ink"
                    >
                      {iniciais}
                    </span>
                    <div className="relative min-w-0">
                      <p className="truncate text-base font-semibold text-foreground">
                        {cliente.nome}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{cliente.cidade}</p>
                      <span className="mt-2 inline-block rounded-full border border-border bg-background/70 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                        {cliente.segmento}
                      </span>
                    </div>
                  </article>
                );
              })}
            </Carousel>
          </div>
        </LandingReveal>

        {/* Como funciona */}
        <LandingReveal
          as="section"
          id="como-funciona"
          className="landing-seam relative scroll-mt-24 border-b border-border"
        >
          <div className={`${container} py-20 sm:py-28`}>
            <div className="max-w-2xl">
              <p className={etiqueta}>{passos.etiqueta}</p>
              <h2 className={tituloSeccao}>{passos.titulo}</h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {passos.descricao}
              </p>
            </div>

            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {passos.itens.map((passo) => (
                <li key={passo.numero} className={`${cartao} flex flex-col`}>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-4xl font-semibold tracking-[-0.05em] text-brand-ink/70">
                      {passo.numero}
                    </span>
                    <span className="rounded-full border border-border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      {passo.etiqueta}
                    </span>
                  </div>
                  <h3 className="mt-8 font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                    {passo.titulo}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {passo.texto}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </LandingReveal>

        {/* Funcionalidades */}
        <LandingReveal
          as="section"
          id="funcionalidades"
          className="landing-seam relative scroll-mt-24 border-b border-border bg-muted/30"
        >
          <div className={`${container} py-20 sm:py-28`}>
            <div className="max-w-2xl">
              <p className={etiqueta}>{funcionalidades.etiqueta}</p>
              <h2 className={tituloSeccao}>{funcionalidades.titulo}</h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {funcionalidades.descricao}
              </p>
            </div>

            <div className="mt-12 grid gap-4 lg:grid-cols-2">
              {funcionalidades.itens.map((item) => {
                const Icone = ICONES[item.icone] || LuCheck;
                return (
                  <article key={item.titulo} className={`${cartao} group relative overflow-hidden`}>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/10 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <div className="flex items-start justify-between gap-4">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-subtle text-brand-ink ring-1 ring-brand/20">
                        <Icone className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        {item.metrica}
                      </span>
                    </div>
                    <h3 className="mt-6 font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                      {item.titulo}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {item.texto}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </LandingReveal>

        {/* Antes / depois */}
        <LandingReveal
          as="section"
          className="landing-seam relative border-b border-border"
        >
          <div className={`${container} py-20 sm:py-28`}>
            <div className="max-w-2xl">
              <p className={etiqueta}>{resultados.etiqueta}</p>
              <h2 className={tituloSeccao}>{resultados.titulo}</h2>
            </div>

            <div className="mt-12 grid gap-4 lg:grid-cols-2">
              <div className="rounded-3xl border border-border bg-card/60 p-7">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Sem sistema
                </p>
                <ul className="mt-7 space-y-5">
                  {resultados.itens.map((item) => (
                    <li key={item.antes} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-border"
                      />
                      {item.antes}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-brand/30 bg-brand-subtle/50 p-7 ring-1 ring-brand/10">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brand-ink">
                  Com KAMGEST
                </p>
                <ul className="mt-7 space-y-5">
                  {resultados.itens.map((item) => (
                    <li key={item.depois} className="flex items-start gap-3 text-sm font-medium text-foreground">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
                        <LuCheck className="h-3 w-3" aria-hidden="true" />
                      </span>
                      {item.depois}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </LandingReveal>

        {/* Preços */}
        <LandingReveal
          as="section"
          id="precos"
          className="landing-seam relative scroll-mt-24 border-b border-border"
        >
          <div className={`${container} py-20 sm:py-28`}>
            <PricingSection />
          </div>
        </LandingReveal>

        {/* FAQ */}
        <section
          id="faq"
          className="landing-seam relative scroll-mt-24 border-b border-border bg-muted/30"
        >
          <div className={`${container} grid gap-10 py-20 sm:py-28 lg:grid-cols-[0.8fr_1.2fr]`}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className={etiqueta}>{faq.etiqueta}</p>
              <h2 className={tituloSeccao}>{faq.titulo}</h2>
              <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">
                Não encontrou a resposta? Falamos com a sua equipa antes de qualquer compromisso.
              </p>
              <a
                href="#contacto"
                className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-4 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                Falar connosco
                <LuArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="space-y-3">
              {faq.itens.map((item) => (
                <details
                  key={item.pergunta}
                  className="group rounded-2xl border border-border bg-card/80 px-5 transition-colors open:border-brand/40 open:bg-card"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-medium text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                    {item.pergunta}
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-open:border-brand group-open:bg-brand group-open:text-brand-foreground">
                      <LuPlus
                        className="h-4 w-4 transition-transform duration-200 group-open:rotate-45"
                        aria-hidden="true"
                      />
                    </span>
                  </summary>
                  <p className="pb-5 pr-10 text-sm leading-relaxed text-muted-foreground">
                    {item.resposta}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Equipa */}
        <LandingReveal
          as="section"
          id="equipa"
          aria-label={equipa.etiqueta}
          className="landing-seam relative scroll-mt-24 border-b border-border"
        >
          <div className={`${container} py-16 sm:py-20`}>
            <div className="max-w-2xl">
              <p className={etiqueta}>{equipa.etiqueta}</p>
              <h2 className={tituloSeccao}>{equipa.titulo}</h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                {equipa.descricao}
              </p>
            </div>

            {equipa.membros.length === 1 ? (
              (() => {
                const membro = equipa.membros[0];
                return (
                  <div className="mt-12 grid gap-8 border-t border-border pt-10 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-12">
                    <div className="relative mx-auto shrink-0 sm:mx-0">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-brand/25 blur-xl"
                      />
                      <img
                        src={membro.foto}
                        alt={`Retrato de ${membro.nome}`}
                        width={160}
                        height={160}
                        loading="lazy"
                        className="relative h-36 w-36 rounded-[1.75rem] border border-border object-cover shadow-lg sm:h-40 sm:w-40"
                      />
                    </div>

                    <div className="min-w-0 text-center sm:text-left">
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                        {membro.nota}
                      </p>
                      <p className="mt-1.5 font-display text-3xl font-semibold tracking-[-0.035em] text-foreground">
                        {membro.nome}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-brand-ink">{membro.funcao}</p>
                      {membro.citacao && (
                        <blockquote className="mx-auto mt-4 max-w-xl border-brand/60 text-base leading-relaxed text-muted-foreground sm:mx-0 sm:border-l-2 sm:pl-5">
                          &ldquo;{membro.citacao}&rdquo;
                        </blockquote>
                      )}
                    </div>
                  </div>
                );
              })()
            ) : (
              <Carousel
                ariaLabel={equipa.etiqueta}
                className="mt-8"
                itemClassName="w-full sm:w-[560px]"
              >
                {equipa.membros.map((membro) => (
                  <article
                    key={membro.nome}
                    className="flex h-full flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8"
                  >
                    <div className="relative shrink-0">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-brand/25 blur-xl"
                      />
                      <img
                        src={membro.foto}
                        alt={`Retrato de ${membro.nome}`}
                        width={128}
                        height={128}
                        loading="lazy"
                        className="relative h-28 w-28 rounded-[1.6rem] border border-border object-cover shadow-lg sm:h-32 sm:w-32"
                      />
                    </div>
                    <div className="min-w-0 text-center sm:text-left">
                      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                        {membro.nota}
                      </p>
                      <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.03em] text-foreground">
                        {membro.nome}
                      </p>
                      <p className="text-sm font-medium text-brand-ink">{membro.funcao}</p>
                      {membro.citacao && (
                        <blockquote className="mt-3 border-brand/60 text-sm leading-relaxed text-muted-foreground sm:border-l-2 sm:pl-4">
                          &ldquo;{membro.citacao}&rdquo;
                        </blockquote>
                      )}
                    </div>
                  </article>
                ))}
              </Carousel>
            )}
          </div>
        </LandingReveal>

        {/* Contacto */}
        <LandingReveal
          as="section"
          id="contacto"
          className="landing-seam relative scroll-mt-24 border-b border-border"
        >
          <div className={`${container} py-20 sm:py-28`}>
            <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
              <div>
                <p className={etiqueta}>{contacto.etiqueta}</p>
                <h2 className={tituloSeccao}>{contacto.titulo}</h2>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                  {contacto.descricao}
                </p>

                <a
                  href={`mailto:${contacto.email}?subject=Pedido%20de%20demonstra%C3%A7%C3%A3o%20KAMGEST`}
                  className="mt-8 inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  Marcar demonstração
                  <LuArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  {contacto.nota}
                </p>
              </div>

              <div className="rounded-3xl border border-border bg-card/80 p-7 backdrop-blur-sm">
                <ul className="space-y-6">
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink">
                      <LuMail className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        Email
                      </p>
                      <a
                        href={`mailto:${contacto.email}`}
                        className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        {contacto.email}
                      </a>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink">
                      <LuPhone className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        Telefone
                      </p>
                      <a
                        href={`tel:${contacto.telefoneHref}`}
                        className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
                      >
                        {contacto.telefone}
                      </a>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink">
                      <LuMapPin className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        Escritório
                      </p>
                      <p className="text-sm font-medium text-foreground">{contacto.morada}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-subtle text-brand-ink">
                      <LuClock className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        Horário
                      </p>
                      <p className="text-sm font-medium text-foreground">{contacto.horario}</p>
                    </div>
                  </li>
                </ul>

                <div className="mt-7 border-t border-border pt-5">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Já é cliente?{" "}
                    <Link
                      href="/login"
                      className="font-medium text-foreground underline underline-offset-4 hover:text-brand-ink"
                    >
                      Entrar na conta
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </LandingReveal>

        {/* CTA final */}
        <section className="relative overflow-hidden bg-stage text-stage-foreground">
          <div
            aria-hidden="true"
            className="landing-glow pointer-events-none absolute inset-0 opacity-70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-px w-[70%] -translate-x-1/2 bg-gradient-to-r from-transparent via-brand to-transparent"
          />
          <div className={`${container} relative py-24 sm:py-32`}>
            <div className="mx-auto max-w-3xl text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-brand">
                14 dias · sem cartão · cancele quando quiser
              </p>
              <h2 className="mt-5 text-balance font-display text-[clamp(2.4rem,1.3rem+4.4vw,4.6rem)] font-semibold leading-[0.98] tracking-[-0.04em]">
                Traga a operação inteira para o mesmo lugar.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-pretty text-sm leading-relaxed text-stage-foreground/70 sm:text-base">
                Veja o fluxo completo com os dados da sua gráfica antes de decidir. Uma sessão,
                sem compromisso.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-2 sm:flex-row">
                <a
                  href="#contacto"
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground outline-none transition-colors hover:bg-brand/90 focus-visible:ring-[3px] focus-visible:ring-brand/40 sm:w-auto"
                >
                  Pedir demonstração
                  <LuArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/login"
                  className="inline-flex h-11 w-full items-center justify-center rounded-full border border-stage-foreground/20 px-6 text-sm font-medium text-stage-foreground outline-none transition-colors hover:bg-stage-foreground/10 focus-visible:ring-[3px] focus-visible:ring-brand/40 sm:w-auto"
                >
                  Entrar na conta
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative overflow-hidden border-t border-border bg-background">
        <div className={`${container} py-16`}>
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground">
                  K
                </span>
                <span className="text-[15px] font-semibold tracking-tight text-foreground">
                  {marca.nome}
                </span>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {rodape.descricao}
              </p>
            </div>

            {rodape.colunas.map((coluna) => (
              <nav key={coluna.titulo} aria-label={coluna.titulo}>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  {coluna.titulo}
                </p>
                <ul className="mt-3 space-y-2">
                  {coluna.links.map((link) =>
                    link.href.startsWith("#") ? (
                      <li key={link.rotulo}>
                        <a
                          href={link.href}
                          className="rounded text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {link.rotulo}
                        </a>
                      </li>
                    ) : (
                      <li key={link.rotulo}>
                        <Link
                          href={link.href}
                          className="rounded text-sm text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {link.rotulo}
                        </Link>
                      </li>
                    )
                  )}
                </ul>
              </nav>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} {marca.nome}. Todos os direitos reservados.
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {rodape.notaFinal}
            </p>
          </div>

          <p
            aria-hidden="true"
            className="pointer-events-none mt-10 select-none text-center font-display text-[clamp(3rem,12vw,9rem)] font-semibold leading-none tracking-[-0.06em] text-foreground/[0.04]"
          >
            KAMGEST
          </p>
        </div>
      </footer>
    </div>
  );
}
