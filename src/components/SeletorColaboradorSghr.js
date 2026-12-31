"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { inputCls } from "@/lib/formClasses";
import { listarColaboradoresSghr, sincronizarSghr } from "@/services/colaboradoresSghr";

function iniciais(nome) {
  const partes = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

function classeEstado(estado) {
  const e = String(estado || "").toLowerCase();
  if (e === "activo") return "border-success/25 bg-success/10 text-success-ink";
  if (e === "suspenso") return "border-warning/25 bg-warning/10 text-warning-ink";
  if (e === "ferias" || e === "férias") return "border-info/25 bg-info/10 text-info-ink";
  return "border-border bg-muted/60 text-muted-foreground";
}

/**
 * Seletor pesquisável de colaborador do SGHR (Recursos Humanos).
 *
 * - `selecionado`: objeto do colaborador já escolhido (com `id`), ou null.
 * - `nomeManual`: texto livre quando não há colaborador do RH ligado.
 * - `onSelecionar(colab)`: escolheu um colaborador do RH.
 * - `onLimparSelecao()`: desligou o colaborador do RH.
 * - `onNomeManual(texto)`: escreveu/alterou o nome manualmente.
 *
 * Se o SGHR não estiver configurado para a organização, o campo continua a funcionar
 * como texto livre (pesquisa no cache local e permite escrever o nome).
 */
export default function SeletorColaboradorSghr({
  selecionado = null,
  nomeManual = "",
  onSelecionar,
  onLimparSelecao,
  onNomeManual,
  placeholder = "Pesquisar colaborador do RH (nome, nº, cargo...)",
  required = false,
  disabled = false,
  className = "",
}) {
  const selecionadoId = selecionado?.id || "";
  const [texto, setTexto] = useState(() => selecionado?.nome_completo || nomeManual || "");
  const [aberto, setAberto] = useState(false);
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [integracao, setIntegracao] = useState(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [indice, setIndice] = useState(-1);

  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const pedidoRef = useRef(0);
  const debounceRef = useRef(null);
  const selAnteriorRef = useRef(selecionadoId);

  // Quando escolhe um colaborador do RH, mostra o nome oficial no campo.
  useEffect(() => {
    if (selecionadoId && selecionadoId !== selAnteriorRef.current) {
      setTexto(selecionado?.nome_completo || "");
    }
    selAnteriorRef.current = selecionadoId;
  }, [selecionadoId, selecionado?.nome_completo]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setAberto(false);
        setIndice(-1);
      }
    };
    document.addEventListener("mousedown", fechar);
    return () => document.removeEventListener("mousedown", fechar);
  }, [aberto]);

  const carregar = useCallback(async (busca) => {
    const idPedido = ++pedidoRef.current;
    setCarregando(true);
    setErro("");
    try {
      const resp = await listarColaboradoresSghr({
        busca: busca && busca.trim() ? busca : undefined,
        limite: 25,
      });
      if (idPedido !== pedidoRef.current) return;
      setItens(resp.dados || []);
      setIntegracao(resp.integracao || null);
      setIndice(-1);
    } catch (e) {
      if (idPedido !== pedidoRef.current) return;
      setItens([]);
      setIntegracao(null);
      setErro(
        e?.response?.data?.erro ||
          "Não foi possível consultar os colaboradores do RH."
      );
    } finally {
      if (idPedido === pedidoRef.current) setCarregando(false);
    }
  }, []);

  const abrir = () => {
    if (disabled) return;
    setAberto(true);
    if (!carregando) carregar(selecionadoId ? "" : texto);
  };

  const aoDigitar = (valor) => {
    setTexto(valor);
    setAberto(true);
    if (selecionadoId) onLimparSelecao?.();
    onNomeManual?.(valor);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => carregar(valor), 300);
  };

  const escolher = (colab) => {
    setTexto(colab.nome_completo || "");
    setAberto(false);
    setIndice(-1);
    onSelecionar?.(colab);
  };

  const limpar = () => {
    setTexto("");
    setAberto(false);
    setIndice(-1);
    if (selecionadoId) onLimparSelecao?.();
    onNomeManual?.("");
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const sincronizar = async () => {
    setSincronizando(true);
    setErro("");
    try {
      await sincronizarSghr(false);
      await carregar(texto);
    } catch (e) {
      setErro(e?.response?.data?.erro || "Falha ao sincronizar com o RH.");
    } finally {
      setSincronizando(false);
    }
  };

  const teclaDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!aberto) {
        abrir();
        return;
      }
      setIndice((i) => Math.min(i + 1, itens.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndice((i) => Math.max(i - 1, -1));
    } else if (e.key === "Enter") {
      if (aberto && indice >= 0 && itens[indice]) {
        e.preventDefault();
        escolher(itens[indice]);
      }
    } else if (e.key === "Escape") {
      setAberto(false);
      setIndice(-1);
    }
  };

  const infoLigado = selecionadoId
    ? [
        selecionado?.numero_colaborador ? `Nº ${selecionado.numero_colaborador}` : null,
        selecionado?.funcao || selecionado?.cargo?.nome || null,
        selecionado?.departamento?.nome || selecionado?.unidade?.nome || null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
  const naoConfigurada = integracao && integracao.configurada === false;
  const aviso = integracao?.aviso || "";

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <input
          ref={inputRef}
          value={texto}
          onChange={(e) => aoDigitar(e.target.value)}
          onFocus={abrir}
          onClick={abrir}
          onKeyDown={teclaDown}
          placeholder={placeholder}
          required={required && !selecionadoId}
          disabled={disabled}
          autoComplete="off"
          role="combobox"
          aria-expanded={aberto}
          aria-controls="seletor-colaborador-sghr-lista"
          aria-autocomplete="list"
          className={`${inputCls} pr-9 ${className}`}
        />
        {selecionadoId ? (
          <button
            type="button"
            onClick={limpar}
            title="Desligar do RH"
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Icon name="close" className="text-base" />
          </button>
        ) : (
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
            <Icon name={carregando ? "hourglass_empty" : "search"} className="text-base" />
          </span>
        )}
      </div>

      {selecionadoId && (
        <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-success-ink">
          <Icon name="verified" className="text-sm" />
          <span className="truncate">
            Colaborador do RH{infoLigado ? ` · ${infoLigado}` : ""}
          </span>
        </p>
      )}

      {aberto && (
        <div className="absolute z-[70] mt-1 w-full min-w-[260px] overflow-hidden rounded-lg border border-border bg-popover shadow-[var(--shadow-dropdown)]">
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-2.5 py-1.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              {naoConfigurada
                ? "Integração RH não configurada"
                : "Colaboradores do SGHR (Recursos Humanos)"}
            </span>
            <button
              type="button"
              onClick={sincronizar}
              disabled={sincronizando}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
              title="Sincronizar colaboradores com o SGHR"
            >
              <Icon name="sync" className={`text-sm ${sincronizando ? "animate-spin" : ""}`} />
              {sincronizando ? "A sincronizar..." : "Sincronizar"}
            </button>
          </div>

          <ul id="seletor-colaborador-sghr-lista" className="max-h-64 overflow-y-auto py-1 custom-scrollbar" role="listbox">
            {carregando && (
              <li className="px-4 py-3 text-center text-xs text-muted-foreground">
                A pesquisar no RH...
              </li>
            )}
            {!carregando && erro && (
              <li className="px-4 py-3 text-center text-xs text-error-ink">
                {erro}
              </li>
            )}
            {!carregando && !erro && itens.length === 0 && (
              <li className="px-4 py-3 text-center text-xs text-muted-foreground">
                {naoConfigurada
                  ? aviso ||
                    "Integração com o RH não configurada. Indique a chave em Configurações -> Recursos Humanos (SGHR). Pode escrever o nome manualmente."
                  : aviso || "Nenhum colaborador encontrado no RH."}
              </li>
            )}
            {!carregando &&
              !erro &&
              itens.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={String(c.id) === String(selecionadoId)}
                    title={c.nome_completo}
                    onMouseEnter={() => setIndice(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => escolher(c)}
                    className={`flex w-full items-center gap-2 px-3 py-2 text-left transition-colors ${
                      String(c.id) === String(selecionadoId)
                        ? "bg-primary/5"
                        : i === indice
                          ? "bg-primary/5"
                          : "hover:bg-primary/5"
                    }`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-[11px] font-semibold text-muted-foreground">
                      {iniciais(c.nome_completo)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground">
                          {c.nome_completo}
                        </span>
                        {c.numero_colaborador && (
                          <span className="shrink-0 rounded border border-border/70 px-1 font-mono text-[10px] text-muted-foreground">
                            #{c.numero_colaborador}
                          </span>
                        )}
                        {c.estado && (
                          <span
                            className={`shrink-0 rounded border px-1 text-[10px] font-medium ${classeEstado(c.estado)}`}
                          >
                            {c.estado}
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {[c.funcao || c.cargo?.nome, c.departamento?.nome || c.unidade?.nome]
                          .filter(Boolean)
                          .join(" · ") ||
                          c.email_institucional ||
                          "—"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
          </ul>

          {aviso && !naoConfigurada && itens.length > 0 && (
            <div className="border-t border-border bg-warning/10 px-3 py-1.5 text-[11px] text-warning-ink">
              {aviso}
            </div>
          )}
          {onNomeManual && (
            <div className="border-t border-border bg-muted/20 px-3 py-1.5 text-[10px] text-muted-foreground">
              Sem correspondência? Continue a escrever para usar o nome manualmente.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
