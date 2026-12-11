"use client";

import { Suspense, useState, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/Icon";
import { cn, getInitials } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { podeAcederItem, podeAtual } from "@/lib/permissoes";
import { getUsuario } from "@/services/auth";
import { ITENS_NAVEGACAO, itemAtivo } from "@/lib/navegacao";
import { LuArrowLeft, LuChevronRight, LuX, LuPanelLeftClose, LuPanelLeft } from "react-icons/lu";

function Marca({ compacta = false, mobile = false }) {
  return (
    <div className={cn("flex items-center gap-2 overflow-hidden", compacta && "justify-center")}>
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h10" />
        </svg>
      </div>
      {!compacta && (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">KAMGEST</p>
          {!mobile && <p className="truncate text-[11px] text-muted-foreground">Sistema de gestão</p>}
        </div>
      )}
    </div>
  );
}

function ItemNav({ href, nome, Icone, ativo, colapsado, mobile, onClick, trailing }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      title={colapsado ? nome : undefined}
      aria-label={nome}
      aria-current={ativo ? "page" : undefined}
      className={cn(
        "group flex w-full items-center gap-2 overflow-hidden rounded-md px-2 py-2 text-left text-sm outline-hidden transition-colors",
        "focus-visible:ring-2 focus-visible:ring-ring/50",
        colapsado ? "justify-center" : "justify-between",
        ativo
          ? "bg-primary/5 text-foreground font-medium"
          : "text-sidebar-foreground hover:bg-primary/5 hover:text-foreground"
      )}
    >
      <span className={cn("flex min-w-0 items-center gap-2", colapsado && "justify-center")}>
        {Icone ? <Icone className="h-4 w-4 shrink-0" /> : null}
        {!colapsado && <span className="truncate">{nome}</span>}
      </span>
      {!colapsado && !mobile && trailing}
    </Link>
  );
}

function Navegacao({ itens, ativo, onNavegar, onItem, colapsado = false, mobile = false }) {
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 py-2 custom-scrollbar">
      {!colapsado && (
        <p className="px-2 pb-1 pt-2 text-xs font-medium text-muted-foreground">Workspace</p>
      )}
      {itens.map((item) => {
        const { icone: Icone, nome, para } = item;
        const activo = para === ativo;
        return (
          <ItemNav
            key={para + nome}
            href={para}
            nome={nome}
            Icone={Icone}
            ativo={activo}
            colapsado={colapsado}
            mobile={mobile}
            onClick={() => {
              onItem?.(item);
              onNavegar?.();
            }}
            trailing={!activo ? <LuChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" /> : null}
          />
        );
      })}
    </nav>
  );
}

// A aba Requisições é do pessoal de chão de fábrica: quem gere o stock só
// aceita/rejeita pedidos no Stock. O administrador vê tudo (igual à página).
function subitensVisiveis(item) {
  // Subitens com permissão própria (ex.: Dívidas na Tesouraria) só aparecem a
  // quem tem acesso.
  const subitens = (item.subitens || []).filter((s) => !s.perm || podeAtual(...s.perm));
  if (!subitens.some((s) => s.soProducao)) return subitens;
  const eAdmin = getUsuario()?.perfil === "admin";
  const podePedirMaterial = podeAtual("producao", "criar") && (eAdmin || !podeAtual("estoque", "editar"));
  return subitens.filter((s) => !s.soProducao || podePedirMaterial);
}

function SubmenuModulo({ item, tabAtual, onNavegar, colapsado = false }) {
  return (
    <>
      {item.subitens.map(({ nome, tab, icone }) => {
        const activo = tab === tabAtual;
        return (
          <Link
            key={tab}
            href={`${item.para}?tab=${tab}`}
            onClick={onNavegar}
            title={colapsado ? nome : undefined}
            aria-label={nome}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
              colapsado ? "justify-center" : "",
              activo
                ? "bg-primary/5 text-foreground font-medium"
                : "text-sidebar-foreground hover:bg-primary/5 hover:text-foreground"
            )}
          >
            {icone ? <Icon name={icone} className={cn("shrink-0", colapsado ? "text-base" : "text-[16px]")} /> : null}
            {!colapsado && <span className="truncate">{nome}</span>}
          </Link>
        );
      })}

      {/* Relatórios do próprio módulo: só os indicadores e documentos dele. */}
      {item.relatorio && (
        <Link
          href={`/relatorios?tab=${item.relatorio}`}
          onClick={onNavegar}
          title={colapsado ? "Relatórios" : undefined}
          aria-label={`Relatórios de ${item.nome}`}
          className={cn(
            "mt-1 flex items-center gap-2 rounded-md border-t border-sidebar-border px-2 pb-2 pt-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
            colapsado ? "justify-center" : "",
            "text-sidebar-foreground hover:bg-primary/5 hover:text-foreground"
          )}
        >
          <Icon name="description" className={cn("shrink-0", colapsado ? "text-base" : "text-[16px]")} />
          {!colapsado && <span className="truncate">Relatórios</span>}
        </Link>
      )}
    </>
  );
}

function SubmenuModuloComParametros({ item, caminho, onNavegar, colapsado }) {
  const params = useSearchParams();
  const tabUrl = params.get("tab");
  const subitens = subitensVisiveis(item);
  // Rotas próprias do módulo (ex.: /producao/ordens) abrem a aba correspondente.
  const tabRota = item.rotas?.[caminho];
  const tabAtual = tabRota || (subitens.some((s) => s.tab === tabUrl) ? tabUrl : item.tabPadrao);
  return (
    <SubmenuModulo
      item={{ ...item, subitens }}
      tabAtual={tabAtual}
      onNavegar={onNavegar}
      colapsado={colapsado}
    />
  );
}

function NavegacaoModulo({ item, caminho, onVoltar, onNavegar, colapsado = false, mobile = false }) {
  return (
    <div className="flex-1 overflow-y-auto px-2 py-2 custom-scrollbar">
      <div className={cn("mb-1 flex items-center gap-1 px-1", colapsado && "justify-center px-0")}>
        <button
          type="button"
          onClick={onVoltar}
          title="Voltar ao menu principal"
          aria-label="Voltar ao menu principal"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <LuArrowLeft className="h-4 w-4" />
        </button>
        {!colapsado && !mobile && <span className="truncate text-xs font-medium text-muted-foreground">{item.nome}</span>}
      </div>
      <nav className="space-y-0.5">
        <Suspense fallback={<SubmenuModulo item={item} tabAtual={item.tabPadrao} onNavegar={onNavegar} colapsado={colapsado} />}>
          <SubmenuModuloComParametros item={item} caminho={caminho} onNavegar={onNavegar} colapsado={colapsado} />
        </Suspense>
      </nav>
    </div>
  );
}

function AreaNavegacao({ caminho, itens, ativo, colapsado = false, mobile = false, onNavegar }) {
  const [menuPrincipal, setMenuPrincipal] = useState(false);
  // Qualquer módulo com subitens (Comercial, Produção, …) troca o menu
  // principal pelo submenu vertical enquanto o utilizador está dentro dele.
  const modulo = itens.find(
    (it) => it.subitens && (caminho === it.para || caminho.startsWith(`${it.para}/`))
  );

  if (modulo && !menuPrincipal) {
    return (
      <NavegacaoModulo
        item={modulo}
        caminho={caminho}
        onVoltar={() => setMenuPrincipal(true)}
        onNavegar={onNavegar}
        colapsado={colapsado}
        mobile={mobile}
      />
    );
  }

  return (
    <Navegacao
      itens={itens}
      ativo={ativo}
      colapsado={colapsado}
      mobile={mobile}
      onNavegar={onNavegar}
      onItem={(item) => { if (item.subitens) setMenuPrincipal(false); }}
    />
  );
}

export default function Sidebar({ aberto = false, onFechar = () => {}, colapsado = false }) {
  const { usuario } = useAuth();
  const caminho = usePathname();
  const itens = ITENS_NAVEGACAO.filter((it) => podeAcederItem(it));
  const ativo = itemAtivo(caminho, itens)?.para || null;

  useEffect(() => {
    if (!aberto) return undefined;
    document.body.style.overflow = "hidden";
    const fecharTecla = (e) => { if (e.key === "Escape") onFechar(); };
    document.addEventListener("keydown", fecharTecla);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", fecharTecla);
    };
  }, [aberto, onFechar]);

  const painel = (mobile = false) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-12 shrink-0 items-center border-b border-sidebar-border px-3", colapsado && !mobile ? "justify-center px-2" : "justify-between")}>
        <Link href="/painel" className="min-w-0 flex-1" onClick={mobile ? onFechar : undefined}>
          <Marca compacta={colapsado && !mobile} mobile={mobile} />
        </Link>
        {mobile && (
          <button
            onClick={onFechar}
            aria-label="Fechar menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-primary/5 hover:text-foreground"
          >
            <LuX className="h-4 w-4" />
          </button>
        )}
      </div>

      <AreaNavegacao
        key={caminho}
        caminho={caminho}
        itens={itens}
        ativo={ativo}
        colapsado={colapsado && !mobile}
        mobile={mobile}
        onNavegar={mobile ? onFechar : undefined}
      />

      <div className={cn("border-t border-sidebar-border p-2", colapsado && !mobile && "flex justify-center")}>
        <div
          className={cn(
            "flex min-w-0 items-center gap-2 rounded-md px-2 py-2",
            colapsado && !mobile && "justify-center px-0"
          )}
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
            {getInitials(usuario?.nome) || "?"}
          </span>
          {(!colapsado || mobile) && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-medium text-foreground">
                {usuario?.nome || "Utilizador"}
              </span>
              {!mobile && (
                <span className="block truncate text-[11px] text-muted-foreground">KAMGEST 1.0</span>
              )}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border md:block transition-[width] duration-200 ease-out",
          colapsado ? "w-[60px]" : "w-[250px]"
        )}
      >
        {painel(false)}
      </aside>

      {aberto && (
        <div
          className="fixed inset-0 z-40 bg-foreground/10 md:hidden"
          onClick={onFechar}
          aria-hidden="true"
        />
      )}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[250px] overflow-hidden border-r border-sidebar-border bg-sidebar shadow-[var(--shadow-dropdown)] transition-transform duration-200 ease-out md:hidden",
          aberto ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {painel(true)}
      </aside>
    </>
  );
}
