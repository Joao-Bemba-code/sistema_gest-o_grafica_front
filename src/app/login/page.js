"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LuLock, LuMail, LuEye, LuEyeOff, LuLogIn, LuMoon, LuSun, LuCircleAlert, LuClock } from "react-icons/lu";
import { login } from "@/services/auth";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { inputCls as inputBaseCls, labelCls } from "@/lib/formClasses";

function mensagemDeErro(err) {
  const status = err?.response?.status;
  const doBackend = err?.response?.data?.erro;
  if (status === 429) return { texto: doBackend || "Demasiadas tentativas. Aguarde uns minutos antes de tentar outra vez.", tom: "aviso" };
  if (status === 401 || status === 400) return { texto: doBackend || "Email ou senha incorretos.", tom: "erro" };
  if (status === 403) return { texto: doBackend || "A sua conta está desactivada. Contacte a administração.", tom: "aviso" };
  if (!err?.response) return { texto: "Não foi possível falar com o servidor. Verifique a ligação e tente novamente.", tom: "erro" };
  return { texto: doBackend || "Não foi possível iniciar sessão. Tente novamente.", tom: "erro" };
}

export default function LoginPage() {
  const router = useRouter();
  const { setUsuario } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState(null);
  const [loading, setLoading] = useState(false);

  const destinoDe = (usuario) =>
    usuario?.perfil === "producao"
      ? "/producao"
      : usuario?.perfil === "gestao"
        ? "/vendas"
        : usuario?.perfil === "marketing"
          ? "/marketing"
          : usuario?.perfil === "financeiro"
            ? "/tesouraria?tab=financeiro"
            : "/painel";

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErro(null);
    if (!email.trim() || !senha) {
      setErro({ texto: "Preencha o email e a senha para continuar.", tom: "erro" });
      return;
    }
    setLoading(true);
    try {
      const data = await login(email.trim(), senha);
      setUsuario(data.usuario);
      router.replace(destinoDe(data.usuario));
    } catch (err) {
      setErro(mensagemDeErro(err));
      setSenha("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-2">
        <div className="hidden border-r border-border bg-muted/30 lg:flex lg:flex-col lg:justify-between lg:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-semibold">K</div>
            <div>
              <p className="text-sm font-semibold tracking-tight">KAMGEST</p>
              <p className="text-xs text-muted-foreground">Sistema de gestão gráfica</p>
            </div>
          </div>

          <div className="max-w-md">
            <p className="text-sm font-medium text-muted-foreground">Plataforma integrada</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
              Gestão clara, do orçamento à entrega.
            </h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Acompanhe comercial, produção, stock, faturação e tesouraria num único sistema, com uma experiência simples e consistente.
            </p>
            <div className="mt-8 grid gap-3">
              {[
                ["Comercial e faturação", "Propostas, pedidos, faturas e recebimentos ligados."],
                ["Produção e operações", "Ordens, estados e execução com visibilidade."],
                ["Controlo e relatórios", "Indicadores e dados para decidir com confiança."],
              ].map(([titulo, desc]) => (
                <div key={titulo} className="rounded-xl border border-border bg-background/70 p-4">
                  <p className="text-xs font-semibold text-muted-foreground">{titulo}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} KAMGEST</p>
        </div>

        <div className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6">
          <div className="w-full max-w-sm">
            <div className="mb-8 flex items-center justify-between">
              <div className="flex items-center gap-3 lg:hidden">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground text-sm font-semibold">K</div>
                <span className="text-sm font-semibold">KAMGEST</span>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
                className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              >
                {dark ? <LuSun className="h-4 w-4" /> : <LuMoon className="h-4 w-4" />}
              </button>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-6">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">Entrar</h2>
                <p className="mt-1 text-sm text-muted-foreground">Use as suas credenciais para aceder ao sistema.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="login-email" className={labelCls}>Email</label>
                <div className="relative">
                  <LuMail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setErro(null); }}
                    className={`${inputBaseCls} flex pl-9`}
                    placeholder="nome@empresa.com"
                    autoComplete="email"
                    autoFocus
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-senha" className={labelCls}>Senha</label>
                <div className="relative">
                  <LuLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="login-senha"
                    type={mostrarSenha ? "text" : "password"}
                    value={senha}
                    onChange={(e) => { setSenha(e.target.value); setErro(null); }}
                    className={`${inputBaseCls} flex pl-9 pr-10`}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha((v) => !v)}
                    aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    {mostrarSenha ? <LuEyeOff className="h-4 w-4" /> : <LuEye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {erro && (
                <div role="alert" aria-live="assertive" className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm ${erro.tom === "aviso" ? "border-warning/30 bg-warning/10 text-warning-ink" : "border-destructive/30 bg-destructive/10 text-error-ink"}`}>
                  {erro.tom === "aviso" ? <LuClock className="mt-0.5 h-4 w-4 shrink-0" /> : <LuCircleAlert className="mt-0.5 h-4 w-4 shrink-0" />}
                  <p>{erro.texto}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {loading ? <span className="spinner" aria-hidden="true" /> : <LuLogIn className="h-4 w-4" />}
                {loading ? "A entrar..." : "Entrar"}
              </button>
            </form>

              <p className="mt-6 text-center text-sm text-muted-foreground">
                Ainda não tem conta?{" "}
                <Link href="/registro" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                  Criar empresa
                </Link>
              </p>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Ainda a avaliar?{" "}
                <Link href="/" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                  Conhecer o KAMGEST
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}