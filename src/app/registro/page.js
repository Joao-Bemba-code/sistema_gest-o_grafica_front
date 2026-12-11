"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LuBuilding2, LuUser, LuMail, LuLock, LuEye, LuEyeOff, LuUserPlus, LuMoon, LuSun, LuCircleAlert } from "react-icons/lu";
import { registrar } from "@/services/auth";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { inputCls as inputBaseCls } from "@/lib/formClasses";

function mensagemDeErro(err) {
  const status = err?.response?.status;
  const doBackend = err?.response?.data?.erro;
  if (status === 429) return doBackend || "Demasiadas tentativas. Aguarde uns minutos.";
  if (status === 409) return doBackend || "Já existe uma conta com este email.";
  if (!err?.response) return "Não foi possível falar com o servidor. Verifique a ligação.";
  return doBackend || "Não foi possível criar a conta. Tente novamente.";
}

export default function RegistroPage() {
  const router = useRouter();
  const { setUsuario } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const [empresa, setEmpresa] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState(null);
  const [loading, setLoading] = useState(false);

  const entrar = (usuario) => {
    setUsuario(usuario);
    router.replace(usuario?.perfil === "producao" ? "/producao" : "/painel");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setErro(null);
    if (empresa.trim().length < 2) return setErro("Indique o nome da empresa.");
    if (!nome.trim()) return setErro("Indique o seu nome.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErro("Email inválido.");
    if (senha.length < 8) return setErro("A senha deve ter pelo menos 8 caracteres.");

    setLoading(true);
    try {
      const data = await registrar({ nome: nome.trim(), email: email.trim(), senha, organizacao_nome: empresa.trim() });
      entrar(data.usuario);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setLoading(false);
    }
  };

  const inputCls = `${inputBaseCls} flex pl-9`;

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
            <p className="text-sm font-medium text-muted-foreground">Comece agora</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">Crie a conta da sua empresa.</h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Cada empresa tem os seus dados isolados. O primeiro utilizador fica como administrador e pode convidar a equipa depois.
            </p>
            <div className="mt-8 space-y-3 text-sm text-muted-foreground">
              {["Dados separados por empresa", "Entrada segura com email e senha", "Pronto para facturação e operações"].map((t) => (
                <div key={t} className="flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {t}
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
              <button type="button" onClick={toggleTheme} aria-label={dark ? "Mudar para tema claro" : "Mudar para tema escuro"} className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg border border-input bg-background text-muted-foreground hover:bg-accent hover:text-foreground transition-colors">
                {dark ? <LuSun className="h-4 w-4" /> : <LuMoon className="h-4 w-4" />}
              </button>
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight">Criar conta</h2>
              <p className="mt-1 text-sm text-muted-foreground">Registe a sua empresa para começar.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {[
                { id: "reg-empresa", label: "Empresa", value: empresa, set: setEmpresa, type: "text", placeholder: "Nome da gráfica", autoComplete: "organization", Icon: LuBuilding2, autoFocus: true },
                { id: "reg-nome", label: "O seu nome", value: nome, set: setNome, type: "text", placeholder: "Nome completo", autoComplete: "name", Icon: LuUser },
                { id: "reg-email", label: "Email", value: email, set: setEmail, type: "email", placeholder: "nome@empresa.com", autoComplete: "email", Icon: LuMail },
              ].map((f) => (
                <div key={f.id} className="space-y-1.5">
                  <label htmlFor={f.id} className="text-xs font-semibold text-muted-foreground">{f.label}</label>
                  <div className="relative">
                    <f.Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input id={f.id} type={f.type} value={f.value} onChange={(e) => { f.set(e.target.value); setErro(null); }} className={inputCls} placeholder={f.placeholder} autoComplete={f.autoComplete} disabled={loading} autoFocus={f.autoFocus} />
                  </div>
                </div>
              ))}

              <div className="space-y-1.5">
                <label htmlFor="reg-senha" className="text-xs font-semibold text-muted-foreground">Senha</label>
                <div className="relative">
                  <LuLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input id="reg-senha" type={mostrarSenha ? "text" : "password"} value={senha} onChange={(e) => { setSenha(e.target.value); setErro(null); }} className={`${inputCls} pr-10`} placeholder="Mínimo 8 caracteres" autoComplete="new-password" disabled={loading} />
                  <button type="button" onClick={() => setMostrarSenha((v) => !v)} aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"} className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
                    {mostrarSenha ? <LuEyeOff className="h-4 w-4" /> : <LuEye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {erro && (
                <div role="alert" aria-live="assertive" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-error-ink">
                  <LuCircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{erro}</p>
                </div>
              )}

              <button type="submit" disabled={loading} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60">
                {loading ? <span className="spinner" aria-hidden="true" /> : <LuUserPlus className="h-4 w-4" />}
                {loading ? "A criar..." : "Criar conta"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Já tem conta?{" "}
              <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">Entrar</Link>
            </p>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              <Link href="/" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                Conhecer o KAMGEST
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}