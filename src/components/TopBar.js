"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { logout } from "@/services/auth";
import { alterarSenha } from "@/services/configuracoes";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";
import { inputCls } from "@/lib/formClasses";
import { getInitials, cn } from "@/lib/utils";
import { podeAtual } from "@/lib/permissoes";
import { useTheme } from "@/contexts/ThemeContext";
import useNotificacoes from "@/hooks/useNotificacoes";
import { pedirPermissaoNotificacoes } from "@/lib/notificacoesNavegador";
import CommandPalette from "@/components/CommandPalette";
import { ITENS_NAVEGACAO, itemAtivo } from "@/lib/navegacao";
import {
  LuMenu,
  LuPanelLeftClose,
  LuPanelLeft,
  LuSearch,
  LuBell,
  LuChevronDown,
  LuSettings,
  LuLogOut,
  LuLock,
  LuSun,
  LuMoon,
  LuCheckCheck,
  LuBellOff,
  LuOctagonAlert,
  LuTriangleAlert,
  LuInfo,
} from "react-icons/lu";

const ICONE_NIVEL = {
  error: LuOctagonAlert,
  warning: LuTriangleAlert,
  success: LuCheckCheck,
  info: LuInfo,
};

const COR_NIVEL = {
  error: "text-error-ink",
  warning: "text-warning-ink",
  success: "text-success-ink",
  info: "text-muted-foreground",
};

function tempoRelativo(v) {
  if (!v) return "";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "";
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const dias = Math.floor(h / 24);
  if (dias === 1) return "ontem";
  if (dias < 7) return `há ${dias} dias`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
}

function IconBtn({ className, ...props }) {
  return (
    <button
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors",
        "hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  );
}

export default function TopBar({ onOpenMenu = () => {}, onToggleColapso = () => {}, colapsado = false }) {
  const { usuario } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { addToast } = useToast() || {};
  const pathname = usePathname();
  const [notifAberto, setNotifAberto] = useState(false);
  const [perfilAberto, setPerfilAberto] = useState(false);
  const [modalSenha, setModalSenha] = useState(false);
  const [senhaForm, setSenhaForm] = useState({ senha_atual: "", nova_senha: "", confirmar_senha: "" });
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  // Pede ao navegador permissão para mostrar avisos. Sem esta permissão não
  // aparece nenhum aviso no ecrã.
  const ativarAvisosNavegador = async () => {
    const r = await pedirPermissaoNotificacoes();
    if (r === "granted") addToast?.("Avisos no navegador ativados", "success");
    else if (r === "denied") addToast?.("O navegador bloqueou os avisos. Permita nas definições do site.", "error");
    else if (r === "indisponivel") addToast?.("Este navegador não suporta avisos", "error");
    else addToast?.("Permissão de avisos não concedida", "info");
  };

  const handleAlterarSenha = async () => {
    if (!senhaForm.senha_atual) { addToast?.("Indique a senha atual", "error"); return; }
    if (!senhaForm.nova_senha || senhaForm.nova_senha.length < 8) { addToast?.("A nova senha deve ter pelo menos 8 caracteres", "error"); return; }
    if (senhaForm.nova_senha !== senhaForm.confirmar_senha) { addToast?.("As senhas não coincidem", "error"); return; }
    setSalvandoSenha(true);
    try {
      await alterarSenha(senhaForm);
      addToast?.("Senha alterada com sucesso", "success");
      setModalSenha(false);
      setSenhaForm({ senha_atual: "", nova_senha: "", confirmar_senha: "" });
    } catch (e) {
      addToast?.(e?.response?.data?.erro || "Erro ao alterar senha", "error");
    } finally {
      setSalvandoSenha(false);
    }
  };
  const { notificacoes, carregando, naoLidas, marcarLida, marcarTodasLidas } = useNotificacoes();
  const naoLidasIds = useMemo(() => new Set(naoLidas.map((n) => n.id)), [naoLidas]);
  const listaNotif = useMemo(
    () => [...notificacoes].sort((a, b) => (naoLidasIds.has(a.id) ? 0 : 1) - (naoLidasIds.has(b.id) ? 0 : 1)),
    [notificacoes, naoLidasIds]
  );
  const sinoRef = useRef(null);
  const perfilRef = useRef(null);

  const paginaAtual = useMemo(() => {
    const item = itemAtivo(pathname, ITENS_NAVEGACAO);
    return item?.nome || "Painel";
  }, [pathname]);

  useEffect(() => {
    if (!notifAberto && !perfilAberto) return undefined;
    const fecharFora = (e) => {
      if (notifAberto && sinoRef.current && !sinoRef.current.contains(e.target)) setNotifAberto(false);
      if (perfilAberto && perfilRef.current && !perfilRef.current.contains(e.target)) setPerfilAberto(false);
    };
    const fecharTecla = (e) => {
      if (e.key === "Escape") { setNotifAberto(false); setPerfilAberto(false); }
    };
    document.addEventListener("mousedown", fecharFora);
    document.addEventListener("keydown", fecharTecla);
    return () => {
      document.removeEventListener("mousedown", fecharFora);
      document.removeEventListener("keydown", fecharTecla);
    };
  }, [notifAberto, perfilAberto]);

  return (
    <>
    <header className="sticky top-0 z-40 flex h-12 shrink-0 items-center border-b border-border bg-background px-3 sm:px-4">
      <CommandPalette />

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <IconBtn
          onClick={onOpenMenu}
          aria-label="Abrir menu"
          className="md:hidden -ml-0.5 text-foreground hover:bg-primary/5"
        >
          <LuMenu className="h-[18px] w-[18px]" />
        </IconBtn>
        <IconBtn
          onClick={onToggleColapso}
          aria-label={colapsado ? "Expandir menu" : "Recolher menu"}
          title={colapsado ? "Expandir menu" : "Recolher menu"}
          className="hidden md:inline-flex"
        >
          {colapsado ? <LuPanelLeft className="h-4 w-4" /> : <LuPanelLeftClose className="h-4 w-4" />}
        </IconBtn>

        <div className="hidden h-4 w-px bg-border sm:block" />

        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground md:text-muted-foreground">{paginaAtual}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => document.dispatchEvent(new CustomEvent("sigraf:abrir-busca"))}
          className="hidden h-8 w-56 items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:flex lg:w-64"
        >
          <LuSearch className="h-4 w-4 shrink-0" />
          <span className="flex-1 text-left">Pesquisar...</span>
          <kbd className="pointer-events-none hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline-flex">⌘K</kbd>
        </button>
        <IconBtn
          onClick={() => document.dispatchEvent(new CustomEvent("sigraf:abrir-busca"))}
          aria-label="Pesquisar"
          className="md:hidden"
        >
          <LuSearch className="h-4 w-4" />
        </IconBtn>

        <IconBtn onClick={toggleTheme} aria-label={dark ? "Tema claro" : "Tema escuro"} title={dark ? "Tema claro" : "Tema escuro"}>
          {dark ? <LuSun className="h-4 w-4" /> : <LuMoon className="h-4 w-4" />}
        </IconBtn>

        <div className="relative" ref={sinoRef}>
          <IconBtn
            onClick={() => setNotifAberto((v) => !v)}
            aria-label={naoLidas.length > 0 ? `Notificações (${naoLidas.length} por ler)` : "Notificações"}
            aria-expanded={notifAberto}
            className="relative"
          >
            <LuBell className="h-4 w-4" />
            {naoLidas.length > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium leading-none text-primary-foreground">
                {naoLidas.length > 9 ? "9+" : naoLidas.length}
              </span>
            )}
          </IconBtn>

          {notifAberto && (
            <div className="absolute right-0 top-full z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-md">
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">Notificações</p>
                  {naoLidas.length > 0 && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {naoLidas.length}
                    </span>
                  )}
                </div>
                {naoLidas.length > 0 && (
                  <button onClick={marcarTodasLidas} className="text-xs font-medium text-muted-foreground hover:text-foreground">
                    Marcar lidas
                  </button>
                )}
              </div>
              <div className="border-b border-border px-2 py-2">
                <button
                  type="button"
                  onClick={ativarAvisosNavegador}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <LuBell className="h-3.5 w-3.5" /> Ativar avisos no navegador
                </button>
              </div>
              <div className="max-h-[60vh] overflow-y-auto p-1 custom-scrollbar">
                {carregando && notificacoes.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">A carregar...</p>
                ) : notificacoes.length === 0 ? (
                  <div className="py-10 text-center">
                    <LuBellOff className="mx-auto mb-2 h-5 w-5 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">Sem notificações</p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {listaNotif.map((n) => {
                      const unread = naoLidasIds.has(n.id);
                      const Icone = ICONE_NIVEL[n.nivel] || LuInfo;
                      return (
                        <Link
                          key={n.id}
                          href={n.link || "#"}
                          onClick={() => { marcarLida(n.id); setNotifAberto(false); }}
                          className={cn(
                            "flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-accent",
                            !unread && "opacity-70"
                          )}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                            <Icone className={cn("h-4 w-4", COR_NIVEL[n.nivel] || "text-muted-foreground")} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className={cn("text-sm leading-snug", unread ? "font-medium text-foreground" : "text-muted-foreground")}>{n.titulo}</p>
                              {unread && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                            </div>
                            {n.desc && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.desc}</p>}
                            <p className="mt-1 text-[11px] text-muted-foreground/80">{tempoRelativo(n.tempo)}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative" ref={perfilRef}>
          <button
            onClick={() => setPerfilAberto((v) => !v)}
            aria-expanded={perfilAberto}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-foreground ring-1 ring-border">
              {getInitials(usuario?.nome)}
            </span>
            <span className="hidden max-w-[140px] truncate text-xs font-semibold text-muted-foreground lg:block">
              {usuario?.nome || "Utilizador"}
            </span>
            <LuChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground lg:block" />
          </button>

          {perfilAberto && (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-md">
              <div className="border-b border-border px-3 py-3">
                <p className="truncate text-sm font-medium">{usuario?.nome || "Utilizador"}</p>
                <p className="truncate text-xs text-muted-foreground">{usuario?.email || usuario?.funcao || "Sessão ativa"}</p>
              </div>
              <div className="p-1">
                {podeAtual("configuracao", "ver") && (
                  <Link
                    href="/configuracoes"
                    onClick={() => setPerfilAberto(false)}
                    className="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                  >
                    <LuSettings className="h-4 w-4 text-muted-foreground" /> Configurações
                  </Link>
                )}
                <button
                  onClick={toggleTheme}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                >
                  {dark ? <LuSun className="h-4 w-4 text-muted-foreground" /> : <LuMoon className="h-4 w-4 text-muted-foreground" />}
                  {dark ? "Tema claro" : "Tema escuro"}
                </button>
                <div className="my-1 h-px bg-border" />
                <button
                  onClick={() => { setPerfilAberto(false); setModalSenha(true); }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                >
                  <LuLock className="h-4 w-4 text-muted-foreground" /> Alterar senha
                </button>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-error-ink transition-colors hover:bg-accent"
                >
                  <LuLogOut className="h-4 w-4" /> Sair
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

      <Modal open={modalSenha} onClose={() => setModalSenha(false)} title="Alterar senha" icon="lock" size="sm" centralizado>
        <div className="space-y-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Senha atual</label>
            <input type="password" className={inputCls} value={senhaForm.senha_atual} onChange={(e) => setSenhaForm((p) => ({ ...p, senha_atual: e.target.value }))} placeholder="••••••••" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Nova senha</label>
            <input type="password" className={inputCls} value={senhaForm.nova_senha} onChange={(e) => setSenhaForm((p) => ({ ...p, nova_senha: e.target.value }))} placeholder="Nova senha" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Confirmar senha</label>
            <input type="password" className={inputCls} value={senhaForm.confirmar_senha} onChange={(e) => setSenhaForm((p) => ({ ...p, confirmar_senha: e.target.value }))} placeholder="Confirmar nova senha" />
          </div>
          <button type="button" onClick={handleAlterarSenha} disabled={salvandoSenha} className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
            {salvandoSenha ? "A guardar..." : "Guardar"}
          </button>
        </div>
      </Modal>
    </>
  );
}