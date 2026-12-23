"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { verificarSessaoSuporte } from "@/services/suporte";

// A criação pública de contas foi desativada. A rota só encaminha quem tem
// sessão de suporte válida para o painel onde as contas são criadas.
export default function RegistroPage() {
  const router = useRouter();

  useEffect(() => {
    let ativo = true;
    verificarSessaoSuporte()
      .then((ok) => {
        if (!ativo) return;
        router.replace(ok ? "/suporte/organizacoes" : "/suporte/login");
      })
      .catch(() => {
        if (ativo) router.replace("/suporte/login");
      });
    return () => {
      ativo = false;
    };
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-sm text-muted-foreground">
      A redireccionar…
    </div>
  );
}
