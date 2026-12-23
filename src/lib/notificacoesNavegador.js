"use client";

// Avisos do navegador (Web Notifications). O utilizador tem de dar permissão
// antes de qualquer aviso aparecer. Sem permissão, nada é mostrado.

export function suportaNotificacoes() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function permissaoNotificacoes() {
  if (!suportaNotificacoes()) return "indisponivel";
  return Notification.permission;
}

// Pede a permissão ao navegador. Devolve "granted", "denied", "default" ou
// "indisponivel". Tem de ser chamado a partir de um clique do utilizador.
export async function pedirPermissaoNotificacoes() {
  if (!suportaNotificacoes()) return "indisponivel";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function mostrarNotificacao({ id, titulo, corpo, link }) {
  if (!suportaNotificacoes() || Notification.permission !== "granted") return null;
  try {
    const aviso = new Notification(titulo || "KAMGEST", {
      body: corpo || "",
      tag: id || undefined,
      icon: "/apple-touch-icon.png",
    });
    aviso.onclick = () => {
      window.focus();
      if (link) window.location.assign(link);
      aviso.close();
    };
    return aviso;
  } catch {
    return null;
  }
}
