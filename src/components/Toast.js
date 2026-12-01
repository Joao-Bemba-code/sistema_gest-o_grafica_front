"use client";
import { createContext, useContext, useState, useCallback, useRef } from "react";
import Icon from "./Icon";

const ToastContext = createContext();

/* Mesmo mapeamento visual do toast do Delivery Console (Sonner). */
const variants = {
  success: { icon: "check_circle", iconClass: "text-success", titulo: "Sucesso", role: "status" },
  error: { icon: "error", iconClass: "text-destructive", titulo: "Erro", role: "alert" },
  warning: { icon: "warning", iconClass: "text-warning", titulo: "Atenção", role: "alert" },
  info: { icon: "info", iconClass: "text-muted-foreground", titulo: "Informação", role: "status" },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const removeToast = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* Aceita addToast("mensagem", "tipo") e também
     addToast({ titulo, descricao, type, duration }) sem quebrar callers antigos. */
  const addToast = useCallback(
    (message, type = "success", duration = 4000, detalhes = {}) => {
      const dados = message && typeof message === "object" ? message : { mensagem: message, ...detalhes };
      const tipoTxt = dados.type ?? dados.tipo ?? type;
      const v = variants[tipoTxt] || variants.success;
      const id = Date.now() + Math.random();
      const duracao = dados.duration ?? duration;
      setToasts((prev) => [
        ...prev.slice(-2),
        {
          id,
          type: tipoTxt,
          titulo: dados.titulo ?? String(dados.mensagem ?? v.titulo),
          descricao:
            dados.descricao ??
            (dados.titulo ? String(dados.mensagem ?? "") : ""),
        },
      ]);
      timers.current.set(id, setTimeout(() => removeToast(id), duracao));
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <ol
        aria-label="Notificações"
        className="pointer-events-none fixed bottom-4 right-4 z-[9999] flex w-[calc(100%-2rem)] max-w-sm flex-col items-end gap-3 sm:right-6"
      >
        {toasts.map((toast) => {
          const v = variants[toast.type] || variants.success;
          return (
            <li
              key={toast.id}
              tabIndex={0}
              role={v.role}
              onMouseEnter={() => clearTimeout(timers.current.get(toast.id))}
              onMouseLeave={() => {
                clearTimeout(timers.current.get(toast.id));
                timers.current.set(toast.id, setTimeout(() => removeToast(toast.id), 4000));
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" || e.key === "Enter") removeToast(toast.id);
              }}
              className="toast-in pointer-events-auto flex w-full items-start gap-1.5 rounded-[10px] border border-border bg-popover p-4 text-[13px] text-popover-foreground shadow-[0_4px_12px_0_rgba(0,0,0,0.1)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Icon name={v.icon} className={`mt-0.5 shrink-0 text-base ${v.iconClass}`} />
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-5">{toast.titulo}</p>
                {toast.descricao && (
                  <p className="leading-[18px] text-[#3f3f3f] dark:text-muted-foreground">
                    {toast.descricao}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
