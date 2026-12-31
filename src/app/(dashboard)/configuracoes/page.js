"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/components/Toast";
import { Input, Select } from "@/components/ui/Input";
import { FormField } from "@/components/ui/FormField";
import { StatusBadge } from "@/components/ui/Ledger";
import { CardSkeleton } from "@/components/Skeleton";
import Icon from "@/components/Icon";
import ChavesAcessoModal from "@/components/marketing/ChavesAcessoModal";
import {
  buscarOrganizacao, guardarOrganizacao,
  buscarSistema, guardarSistema,
  buscarSeguranca, guardarSeguranca,
  uploadLogo, buscarUtilizadorAtual,
  alterarEmail, alterarSenha,
  buscarAgt, guardarAgt,
  buscarSghr, guardarSghr,
} from "@/services/configuracoes";
import { sincronizarSghr } from "@/services/colaboradoresSghr";


const CONTRATO_TEMPLATE = ``;

const SIS_PADRAO = {
  idioma: "Português",
  formato_data: "DD/MM/AAAA",
  moeda: "Kwanza (AOA)",
  fuso_horario: "Africa/Luanda (GMT+1)",
  dias_aviso_ferias: 30,
  limite_ficheiros: 10,
  limite_divida_cliente: 0,
  prazo_divida_dias: 30,
  juro_divida_percentual: 0,
  desconto_divida_percentual: 0,
  desconto_prazo_dias: 0,
  compras_exige_aprovacao: true,
  compras_alcada_valor: 200000,
  compras_alcada_valor_superior: 200000,
  compras_min_cotacoes: 3,
  compras_cotacoes_acima: 50000,
};

const SEG_PADRAO = { tfa_ativo: true, forcar_senha: true, bloqueio_bruta: true, sessao_inativa: false };

const AGT_PADRAO = { ativo: false, ambiente: "homologacao", username: "", senha: "", nif: "", establishment: "SEDE", eac_code: "", iva: 14, taxpayer_key: "" };

const SGHR_PADRAO = { api_key: "", base_url: "https://apikamgest.store" };
const SGHR_INFO_PADRAO = {
  configurada: false,
  origem: "nenhuma",
  api_key_definida: false,
  api_key_final: null,
  chave_propria_definida: false,
  base_url: "https://apikamgest.store",
  integracao: {},
};

const SECCOES = [
  { id: "organizacao", label: "Organização", titulo: "Organização", sub: "Dados da organização e identidade", desc: "Dados da empresa e identidade", icon: "business" },
  { id: "sistema", label: "Sistema", titulo: "Sistema", sub: "Parâmetros gerais do sistema", desc: "Idioma, moeda e aparência", icon: "settings" },
  { id: "compras", label: "Compras", titulo: "Compras", sub: "Alçadas, cotações e anti-fracionamento", desc: "Alçadas e regras de compra", icon: "shopping_cart" },
  { id: "seguranca", label: "Segurança", titulo: "Segurança", sub: "Acesso e privacidade", desc: "Acesso e privacidade", icon: "shield" },
  { id: "agt", label: "Faturação AGT", titulo: "Faturação AGT", sub: "Credenciais da AGT desta empresa", desc: "Comunicação com a AGT", icon: "receipt_long" },
  { id: "redes", label: "Redes Sociais", titulo: "Redes Sociais", sub: "Chaves da Meta e do TikTok desta organização", desc: "Chaves das suas publicações", icon: "share" },
  { id: "sghr", label: "Recursos Humanos", titulo: "Integração SGHR (RH)", sub: "Chave da API do SGHR desta organização", desc: "Colaboradores do RH", icon: "groups" },
  { id: "conta", label: "Conta", titulo: "Conta de Utilizador", sub: "Email, senha e dados pessoais", desc: "Email, senha e perfil", icon: "person" },
];

const tabClsBase =
  "inline-flex items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors";
const tabClsAtiva = "bg-accent text-foreground";
const tabClsInativa = "text-muted-foreground hover:bg-accent/60 hover:text-foreground";

const btnAcaoBase =
  "inline-flex min-w-[9rem] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors";

const estiloBotao = {
  primary: `${btnAcaoBase} bg-primary text-primary-foreground hover:bg-primary/90`,
  neutro: `${btnAcaoBase} border border-input bg-background text-foreground hover:bg-accent`,
  error: `${btnAcaoBase} border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15`,
};

const kz = (v) => `${Number(v || 0).toLocaleString("pt-AO")} Kz`;

function Toggle({ ativo, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-[3px] focus:ring-ring/50 focus:ring-offset-2 ${
        ativo ? "bg-primary" : "bg-muted"
      }`}
    >
      <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-card shadow-sm ring-0 transition duration-200 ease-in-out ${ativo ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function SecurityItem({ icon, label, desc, ativo, onClick }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/40 p-4 transition-colors hover:bg-muted/30">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon name={icon} />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-normal text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground">{desc}</p>
        </div>
      </div>
      <Toggle ativo={ativo} onClick={onClick} />
    </div>
  );
}

function AccordionItem({ icon, label, aberto, onClick, children }) {
  return (
    <div className="border-t border-border pt-4">
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center justify-between gap-3 rounded-[14px] p-3 transition-colors hover:bg-muted/30"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Icon name={icon} className="shrink-0 text-muted-foreground" />
          <span className="text-sm font-normal text-foreground">{label}</span>
        </div>
        <Icon name={aberto ? "expand_less" : "expand_more"} className="shrink-0 text-muted-foreground" />
      </button>
      {aberto && <div className="space-y-3.5 px-3 pb-3">{children}</div>}
    </div>
  );
}

export default function ConfiguracoesPage() {
  const { dark, toggleTheme } = useTheme();
  const { addToast } = useToast() || {};

  const [carregando, setCarregando] = useState(true);
  const [aba, setAba] = useState("organizacao");
  const [chavesOpen, setChavesOpen] = useState(false);
  const [org, setOrg] = useState({ nome: "", sigla: "", endereco: "", telefone: "", email: "", nif: "", website: "", logo_url: "", template_contrato: CONTRATO_TEMPLATE });
  const [sis, setSis] = useState(SIS_PADRAO);
  const [seg, setSeg] = useState(SEG_PADRAO);
  const [agt, setAgt] = useState(AGT_PADRAO);
  const [agtInfo, setAgtInfo] = useState({ definida: false, pronto: false, segredos: { senhaDefinida: false, taxpayerKeyDefinida: false }, software: {}, baseUrl: "" });
  const [sghr, setSghr] = useState(SGHR_PADRAO);
  const [sghrInfo, setSghrInfo] = useState(SGHR_INFO_PADRAO);
  const [sincronizandoSghr, setSincronizandoSghr] = useState(false);
  const [userAtual, setUserAtual] = useState({});
  const [mostrarAlterarEmail, setMostrarAlterarEmail] = useState(false);
  const [mostrarAlterarSenha, setMostrarAlterarSenha] = useState(false);
  const [emailForm, setEmailForm] = useState({ novo_email: "", senha_atual: "" });
  const [senhaForm, setSenhaForm] = useState({ senha_atual: "", nova_senha: "", confirmar_senha: "" });

  useEffect(() => {
    Promise.all([
      buscarOrganizacao().catch(() => null),
      buscarSistema().catch(() => null),
      buscarSeguranca().catch(() => null),
      buscarUtilizadorAtual().catch(() => null),
      buscarAgt().catch(() => null),
      buscarSghr().catch(() => null),
    ]).then(([o, s, sg, u, a, rh]) => {
      if (o) setOrg((prev) => ({ ...prev, ...o, template_contrato: o.template_contrato || CONTRATO_TEMPLATE }));
      if (s) setSis(s);
      if (sg) setSeg(sg);
      if (u) setUserAtual(u);
      if (rh) {
        setSghrInfo({ ...SGHR_INFO_PADRAO, ...rh, integracao: rh.integracao || {} });
        setSghr((prev) => ({ ...prev, base_url: rh.base_url || SGHR_PADRAO.base_url }));
      }
      if (a) {
        setAgtInfo(a);
        setAgt((prev) => ({
          ...prev,
          ativo: !!a.ativo,
          ambiente: a.ambiente || "homologacao",
          username: a.username || "",
          nif: a.nif || "",
          establishment: a.establishment || "SEDE",
          eac_code: a.eacCode || "",
          iva: a.iva ?? 14,
        }));
      }
    }).finally(() => setCarregando(false));
  }, []);

  const notificar = (msg, tipo = "success") => addToast?.(msg, tipo);

  const handleGuardar = async (fn, successMsg, errorMsg) => {
    try { await fn(); notificar(successMsg); }
    catch { notificar(errorMsg || "Erro ao guardar", "error"); }
  };

  const handleGuardarAgt = () => {
    const dados = { ...agt };
    // Campos vazios não são enviados: mantêm os segredos atuais na BD.
    if (!dados.senha) delete dados.senha;
    if (!dados.taxpayer_key) delete dados.taxpayer_key;
    return handleGuardar(async () => {
      const resp = await guardarAgt(dados);
      setAgtInfo((p) => ({ ...p, definida: true, pronto: resp.pronto }));
      setAgt((p) => ({ ...p, senha: "", taxpayer_key: "" }));
    }, "Configuração AGT guardada");
  };

  const handleGuardarSghr = async () => {
    try {
      const dados = { base_url: sghr.base_url };
      const novaChave = sghr.api_key.trim();
      if (novaChave) dados.api_key = novaChave;
      const resp = await guardarSghr(dados);
      setSghrInfo({ ...SGHR_INFO_PADRAO, ...resp, integracao: resp.integracao || {} });
      setSghr((p) => ({ ...p, api_key: "", base_url: resp.base_url || p.base_url }));
      // Ao definir uma chave nova (o cache foi limpo) ou se ainda não há
      // colaboradores em cache, sincroniza logo sem obrigar a clicar outra vez.
      const precisaSincronizar =
        resp.configurada && (!!novaChave || (resp.integracao?.total ?? 0) === 0);
      if (precisaSincronizar) {
        notificar("Configuração do SGHR guardada — a sincronizar colaboradores...", "info");
        await handleSincronizarSghr();
      } else {
        notificar("Configuração do SGHR guardada");
      }
    } catch (e) {
      notificar(e?.response?.data?.erro || "Erro ao guardar configuração do SGHR", "error");
    }
  };

  const handleSincronizarSghr = async () => {
    setSincronizandoSghr(true);
    try {
      const resp = await sincronizarSghr(false);
      setSghrInfo((p) => ({ ...p, integracao: resp.integracao || p.integracao }));
      const n = resp.processados ?? 0;
      const total = resp.integracao?.total ?? 0;
      if (n > 0) {
        notificar(`${n} alteração(ões) sincronizada(s) com o SGHR · ${total} em cache`);
      } else {
        notificar(`Sem alterações no RH · ${total} colaborador(es) em cache`, "info");
      }
    } catch (e) {
      notificar(e?.response?.data?.erro || "Falha ao sincronizar com o SGHR", "error");
    } finally {
      setSincronizandoSghr(false);
    }
  };

  const guardarAtual = () => {
    if (aba === "organizacao") return handleGuardar(() => guardarOrganizacao(org), "Dados da organização guardados");
    if (aba === "sistema") return handleGuardar(() => guardarSistema(sis), "Parâmetros do sistema guardados");
    if (aba === "compras") return handleGuardar(() => guardarSistema(sis), "Parâmetros de compras guardados");
    if (aba === "seguranca") return handleGuardar(() => guardarSeguranca(seg), "Configurações de segurança guardadas");
    if (aba === "agt") return handleGuardarAgt();
    if (aba === "redes") return setChavesOpen(true);
    if (aba === "sghr") return handleGuardarSghr();
    notificar("Não há alterações a guardar nesta secção", "info");
  };

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadLogo(file);
      setOrg((prev) => ({ ...prev, logo_url: res.logo_url }));
      notificar("Logo atualizado com sucesso");
    } catch (e) { notificar(e?.response?.data?.erro || "Erro ao fazer upload do logo", "error"); }
  };

  const handleAlterarEmail = async () => {
    try {
      await alterarEmail(emailForm);
      notificar("Email alterado com sucesso");
      setMostrarAlterarEmail(false);
      setEmailForm({ novo_email: "", senha_atual: "" });
    } catch { notificar("Erro ao alterar email", "error"); }
  };

  const handleAlterarSenha = async () => {
    if (!senhaForm.senha_atual) { notificar("Indique a senha atual", "error"); return; }
    if (!senhaForm.nova_senha || senhaForm.nova_senha.length < 8) { notificar("A nova senha deve ter pelo menos 8 caracteres", "error"); return; }
    if (senhaForm.nova_senha !== senhaForm.confirmar_senha) { notificar("As senhas não coincidem", "error"); return; }
    try {
      await alterarSenha(senhaForm);
      notificar("Senha alterada com sucesso");
      setMostrarAlterarSenha(false);
      setSenhaForm({ senha_atual: "", nova_senha: "", confirmar_senha: "" });
    } catch (e) { notificar(e?.response?.data?.erro || "Erro ao alterar senha", "error"); }
  };

  const handleGerarPDF = async () => {
    const jsPDF = (await import("jspdf")).default;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const margin = 20;
    let y = margin;
    const pageW = 210 - margin * 2;

    doc.setFontSize(10);
    const lines = doc.splitTextToSize(
      org.template_contrato
        .replace(/{NOME_ORGANIZACAO}/g, org.nome || "[Nome da Organização]")
        .replace(/{NIF_ORGANIZACAO}/g, org.nif || "[NIF]")
        .replace(/{MORADA_ORGANIZACAO}/g, org.endereco || "[Endereço]"),
      pageW
    );

    lines.forEach((line) => {
      if (y > 290) { doc.addPage(); y = margin; }
      doc.text(line, margin, y);
      y += 5;
    });

    doc.save("contrato_trabalho.pdf");
    notificar("PDF do contrato gerado com sucesso");
  };

  const seccao = SECCOES.find((s) => s.id === aba) || SECCOES[0];

  const proteccoesActivas = [seg.tfa_ativo, seg.forcar_senha, seg.bloqueio_bruta, seg.sessao_inativa].filter(Boolean).length;

  const resumo = {
    organizacao: { valor: org.nome || "—", badge: org.nif ? `NIF ${org.nif}` : "Sem NIF", tom: org.nome ? "info" : "neutral" },
    sistema: { valor: sis.moeda || "—", badge: [sis.idioma, sis.formato_data].filter(Boolean).join(" · "), tom: "neutral" },
    compras: {
      valor: sis.compras_exige_aprovacao ? kz(sis.compras_alcada_valor) : "Sem alçada",
      badge: sis.compras_exige_aprovacao ? `Direção acima de ${kz(sis.compras_alcada_valor_superior)}` : "Controlo desactivado",
      tom: sis.compras_exige_aprovacao ? "info" : "warning",
    },
    seguranca: { valor: `${proteccoesActivas}/4`, badge: proteccoesActivas >= 3 ? "Protecções activas" : "Rever protecções", tom: proteccoesActivas >= 3 ? "success" : "warning" },
    agt: {
      valor: agtInfo.pronto ? "Pronta" : agtInfo.definida ? "Incompleta" : "Por configurar",
      badge: agtInfo.pronto ? "Pronta para emitir" : agtInfo.definida ? "Faltam dados" : "Sem configuração",
      tom: agtInfo.pronto ? "success" : agtInfo.definida ? "warning" : "neutral",
    },
    redes: { valor: "Chaves privadas", badge: "Só desta organização", tom: "info" },
    sghr: {
      valor: sghrInfo.configurada ? "Ligado" : "Por configurar",
      badge: sghrInfo.configurada
        ? sghrInfo.origem === "servidor"
          ? "Chave do servidor"
          : "Chave da organização"
        : "Sem chave",
      tom: sghrInfo.configurada ? "success" : "neutral",
    },
    conta: { valor: userAtual.nome || "—", badge: userAtual.funcao || "—", tom: "info" },
  }[aba];

  const acoes = {
    organizacao: [
      { label: "Guardar", icon: "save", estilo: "primary", onClick: () => handleGuardar(() => guardarOrganizacao(org), "Dados da organização guardados") },
      { label: "Gerar PDF", icon: "picture_as_pdf", estilo: "error", onClick: handleGerarPDF },
      { label: "Alterar Logo", icon: "upload", estilo: "neutro", htmlFor: "logo-upload" },
    ],
    sistema: [
      { label: "Guardar Parâmetros", icon: "save", estilo: "primary", onClick: () => handleGuardar(() => guardarSistema(sis), "Parâmetros do sistema guardados") },
      { label: "Repor Predefinições", icon: "restart_alt", estilo: "neutro", onClick: () => { setSis(SIS_PADRAO); notificar("Parâmetros repostos para as predefinições"); } },
      { label: dark ? "Modo Claro" : "Modo Escuro", icon: dark ? "light_mode" : "dark_mode", estilo: "neutro", onClick: toggleTheme },
    ],
    compras: [
      { label: "Guardar Compras", icon: "save", estilo: "primary", onClick: () => handleGuardar(() => guardarSistema(sis), "Parâmetros de compras guardados") },
      {
        label: "Repor Predefinições",
        icon: "restart_alt",
        estilo: "neutro",
        onClick: () => {
          setSis((p) => ({
            ...p,
            compras_exige_aprovacao: SIS_PADRAO.compras_exige_aprovacao,
            compras_alcada_valor: SIS_PADRAO.compras_alcada_valor,
            compras_alcada_valor_superior: SIS_PADRAO.compras_alcada_valor_superior,
            compras_min_cotacoes: SIS_PADRAO.compras_min_cotacoes,
            compras_cotacoes_acima: SIS_PADRAO.compras_cotacoes_acima,
          }));
          notificar("Alçadas repostas para os valores do manual");
        },
      },
    ],
    seguranca: [
      { label: "Guardar Segurança", icon: "save", estilo: "primary", onClick: () => handleGuardar(() => guardarSeguranca(seg), "Configurações de segurança guardadas") },
      { label: "Repor Predefinições", icon: "restart_alt", estilo: "neutro", onClick: () => { setSeg(SEG_PADRAO); notificar("Segurança reposta para as predefinições"); } },
    ],
    agt: [
      { label: "Guardar Configuração", icon: "save", estilo: "primary", onClick: handleGuardarAgt },
    ],
    redes: [
      { label: "Chaves de acesso", icon: "key", estilo: "primary", onClick: () => setChavesOpen(true) },
    ],
    sghr: [
      { label: "Guardar Configuração", icon: "save", estilo: "primary", onClick: handleGuardarSghr },
      { label: "Sincronizar", icon: "sync", estilo: "neutro", onClick: handleSincronizarSghr },
    ],
    conta: [
      { label: "Alterar Email", icon: "email", estilo: "neutro", onClick: () => { setAba("conta"); setMostrarAlterarEmail(true); } },
      { label: "Alterar Senha", icon: "lock", estilo: "neutro", onClick: () => { setAba("conta"); setMostrarAlterarSenha(true); } },
    ],
  }[aba];

  if (carregando) {
    return (
      <div className="space-y-6">
        <CardSkeleton lines={2} />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5"><CardSkeleton lines={8} /></div>
          <div className="lg:col-span-7"><CardSkeleton lines={12} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Configurações do Sistema</h1>
          <p className="mt-1 text-xs font-medium text-muted-foreground">Ajustes, utilizadores e parâmetros gerais de funcionamento da plataforma.</p>
        </div>
        <button
          type="button"
          onClick={guardarAtual}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
        >
          <Icon name="check" className="text-base" /> Guardar Alterações
        </button>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-1">
          {SECCOES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setAba(s.id)}
              aria-pressed={aba === s.id}
              className={`${tabClsBase} ${aba === s.id ? tabClsAtiva : tabClsInativa}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section className="rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] p-4 lg:sticky lg:top-24 lg:col-span-4">
          <h3 className="mb-2 px-3 text-sm font-semibold text-muted-foreground">Definições disponíveis</h3>
          <ul className="space-y-1">
            {SECCOES.map((s) => {
              const ativa = aba === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setAba(s.id)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-all ${
                      ativa ? "bg-primary/10 text-primary ring-1 ring-primary/15" : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        ativa ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                      }`}
                    >
                      <Icon name={s.icon} className="text-base" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm ${ativa ? "font-semibold text-primary" : "font-medium text-foreground"}`}>{s.label}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">{s.desc}</span>
                    </span>
                    <Icon name="chevron_right" className={`shrink-0 text-base ${ativa ? "text-primary" : "text-border"}`} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="flex flex-col rounded-[14px] border border-border bg-card shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] lg:col-span-8">
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-foreground">{seccao.titulo}</h3>
              <span className="text-xs text-muted-foreground">{seccao.sub}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:block sm:text-right">
              <div className="truncate text-lg font-semibold tracking-tight text-foreground md:text-xl">{resumo.valor}</div>
              <StatusBadge tom={resumo.tom} className="mt-0.5">{resumo.badge}</StatusBadge>
            </div>
          </div>

          <div className="flex-1 space-y-5 px-5 py-5">
            {aba === "organizacao" && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Nome da Organização" obrigatorio>
                    <Input value={org.nome} onChange={(e) => setOrg((p) => ({ ...p, nome: e.target.value }))} />
                  </FormField>
                  <FormField label="Sigla / Nome Curto">
                    <Input value={org.sigla || ""} onChange={(e) => setOrg((p) => ({ ...p, sigla: e.target.value }))} />
                  </FormField>
                  <FormField label="Endereço">
                    <Input value={org.endereco || ""} onChange={(e) => setOrg((p) => ({ ...p, endereco: e.target.value }))} />
                  </FormField>
                  <FormField label="Telefone">
                    <Input value={org.telefone || ""} onChange={(e) => setOrg((p) => ({ ...p, telefone: e.target.value }))} />
                  </FormField>
                  <FormField label="Email Institucional">
                    <Input type="email" value={org.email || ""} onChange={(e) => setOrg((p) => ({ ...p, email: e.target.value }))} />
                  </FormField>
                  <FormField label="NIF">
                    <Input value={org.nif || ""} onChange={(e) => setOrg((p) => ({ ...p, nif: e.target.value }))} />
                  </FormField>
                </div>

                <FormField label="Website">
                  <Input value={org.website || ""} onChange={(e) => setOrg((p) => ({ ...p, website: e.target.value }))} />
                </FormField>

                <FormField label="Modelo de Contrato de Trabalho" hint="Use placeholders como {NOME_COLABORADOR}, {NIF}, {SALARIO}, etc.">
                  <textarea
                    value={org.template_contrato}
                    onChange={(e) => setOrg((p) => ({ ...p, template_contrato: e.target.value }))}
                    className="h-48 w-full resize-y rounded-xl border border-input bg-background p-4 font-mono text-xs leading-relaxed text-foreground transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>

                <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-primary/30 bg-primary/5">
                      {org.logo_url ? (
                        // Caminho relativo de propósito: o next.config reencaminha
                        // /uploads/* para o backend, evitando o bloqueio de domínios
                        // externos (remotePatterns/CSP) na pré-visualização.
                        <Image src={org.logo_url} alt="Logo" className="h-full w-full object-contain" width={64} height={64} />
                      ) : (
                        <Icon name="image" className="text-2xl text-primary/60" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">Logo da Organização</p>
                      <p className="text-xs text-muted-foreground">PNG, JPG, WEBP ou GIF • Máx 5MB</p>
                    </div>
                  </div>
                  <input id="logo-upload" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={handleUploadLogo} />
                </div>
              </>
            )}

            {aba === "sistema" && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Idioma do Sistema">
                    <Select value={sis.idioma} onChange={(e) => setSis((p) => ({ ...p, idioma: e.target.value }))}>
                      <option>Português</option><option>Inglês</option><option>Francês</option>
                    </Select>
                  </FormField>
                  <FormField label="Formato de Data">
                    <Select value={sis.formato_data} onChange={(e) => setSis((p) => ({ ...p, formato_data: e.target.value }))}>
                      <option>DD/MM/AAAA</option><option>MM/DD/AAAA</option><option>AAAA/MM/DD</option>
                    </Select>
                  </FormField>
                  <FormField label="Moeda">
                    <Select value={sis.moeda} onChange={(e) => setSis((p) => ({ ...p, moeda: e.target.value }))}>
                      <option>Kwanza (AOA)</option><option>Dólar (USD)</option><option>Euro (EUR)</option>
                    </Select>
                  </FormField>
                  <FormField label="Fuso Horário">
                    <Select value={sis.fuso_horario} onChange={(e) => setSis((p) => ({ ...p, fuso_horario: e.target.value }))}>
                      <option>Africa/Luanda (GMT+1)</option><option>UTC</option><option>Africa/Lagos (GMT+1)</option>
                    </Select>
                  </FormField>
                  <FormField label="Dias para Aviso de Férias">
                    <Input type="number" value={sis.dias_aviso_ferias} onChange={(e) => setSis((p) => ({ ...p, dias_aviso_ferias: Number(e.target.value) }))} />
                  </FormField>
                  <FormField label="Limite de Ficheiros (MB)">
                    <Input type="number" value={sis.limite_ficheiros} onChange={(e) => setSis((p) => ({ ...p, limite_ficheiros: Number(e.target.value) }))} />
                  </FormField>
                  <div className="sm:col-span-2 rounded-[14px] border border-border bg-muted/40 p-4">
                    <FormField label="Limite de Dívida por Cliente (Kz)">
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={sis.limite_divida_cliente ?? 0}
                        onChange={(e) => setSis((p) => ({ ...p, limite_divida_cliente: Number(e.target.value) }))}
                      />
                    </FormField>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Valor único para todos os clientes. Ao atingi-lo, só a Administração pode criar orçamentos. 0 desactiva o bloqueio.
                    </p>
                  </div>
                  <div className="sm:col-span-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <FormField label="Prazo Global de Dívida (dias)">
                      <Input type="number" min="0" value={sis.prazo_divida_dias ?? 30} onChange={(e) => setSis((p) => ({ ...p, prazo_divida_dias: Number(e.target.value) }))} />
                    </FormField>
                    <FormField label="Juro por 30 dias de atraso (%)">
                      <Input type="number" min="0" step="0.01" value={sis.juro_divida_percentual ?? 0} onChange={(e) => setSis((p) => ({ ...p, juro_divida_percentual: Number(e.target.value) }))} />
                    </FormField>
                    <FormField label="Desconto por pagamento antecipado (%)">
                      <Input type="number" min="0" step="0.01" value={sis.desconto_divida_percentual ?? 0} onChange={(e) => setSis((p) => ({ ...p, desconto_divida_percentual: Number(e.target.value) }))} />
                    </FormField>
                    <FormField label="Prazo para desconto (dias desde emissão)">
                      <Input type="number" min="0" value={sis.desconto_prazo_dias ?? 0} onChange={(e) => setSis((p) => ({ ...p, desconto_prazo_dias: Number(e.target.value) }))} />
                    </FormField>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon name={dark ? "dark_mode" : "light_mode"} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-normal text-foreground">Modo Escuro</p>
                      <p className="text-xs text-muted-foreground">Alternar entre tema claro e escuro</p>
                    </div>
                  </div>
                  <Toggle ativo={dark} onClick={toggleTheme} />
                </div>
              </>
            )}

            {aba === "compras" && (
              <>
                <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon name="verified_user" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-normal text-foreground">Exigir aprovação por alçada</p>
                      <p className="text-xs text-muted-foreground">Encomendas acima do limite ficam pendentes até aprovação</p>
                    </div>
                  </div>
                  <Toggle
                    ativo={!!sis.compras_exige_aprovacao}
                    onClick={() => setSis((p) => ({ ...p, compras_exige_aprovacao: !p.compras_exige_aprovacao }))}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Alçada — Responsável de Compras (Kz)" hint="Aprova de forma autónoma até este valor">
                    <Input
                      type="number"
                      min="1"
                      step="0.01"
                      value={sis.compras_alcada_valor ?? 200000}
                      onChange={(e) => setSis((p) => ({ ...p, compras_alcada_valor: Number(e.target.value) }))}
                    />
                  </FormField>
                  <FormField label="Alçada — Direção (Kz)" hint="Acima deste valor a aprovação é obrigatoriamente da Direção">
                    <Input
                      type="number"
                      min="1"
                      step="0.01"
                      value={sis.compras_alcada_valor_superior ?? 200000}
                      onChange={(e) => setSis((p) => ({ ...p, compras_alcada_valor_superior: Number(e.target.value) }))}
                    />
                  </FormField>
                  <FormField label="Mínimo de cotações" hint="Cotações formais exigidas acima do valor ao lado">
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={sis.compras_min_cotacoes ?? 3}
                      onChange={(e) => setSis((p) => ({ ...p, compras_min_cotacoes: Number(e.target.value) }))}
                    />
                  </FormField>
                  <FormField label="Cotações exigidas acima de (Kz)" hint="Por omissão 50.000 Kz (manual, cap. 2.2)">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={sis.compras_cotacoes_acima ?? 50000}
                      onChange={(e) => setSis((p) => ({ ...p, compras_cotacoes_acima: Number(e.target.value) }))}
                    />
                  </FormField>
                </div>

                <p className="rounded-[14px] border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                  Manual GK-CP-MCP-001/2026: até {kz(sis.compras_alcada_valor)} o Responsável de Compras aprova
                  de forma autónoma; qualquer valor superior exige a Direção. O sistema sinaliza também as
                  encomendas ao mesmo fornecedor cuja soma mensal ultrapasse a alçada (anti-fracionamento).
                </p>
              </>
            )}

            {aba === "seguranca" && (
              <div className="space-y-4">
                <SecurityItem icon="lock" label="2FA" desc="Requerer código adicional durante o login" ativo={seg.tfa_ativo} onClick={() => setSeg((p) => ({ ...p, tfa_ativo: !p.tfa_ativo }))} />
                <SecurityItem icon="calendar_month" label="Alterar Senha" desc="Forçar mudança de senha a cada 90 dias" ativo={seg.forcar_senha} onClick={() => setSeg((p) => ({ ...p, forcar_senha: !p.forcar_senha }))} />
                <SecurityItem icon="shield" label="Bloqueio de Força Bruta" desc="Bloquear após 5 tentativas falhadas" ativo={seg.bloqueio_bruta} onClick={() => setSeg((p) => ({ ...p, bloqueio_bruta: !p.bloqueio_bruta }))} />
                <SecurityItem icon="schedule" label="Sessão Inativa" desc="Encerrar sessão após 30 min de inatividade" ativo={seg.sessao_inativa} onClick={() => setSeg((p) => ({ ...p, sessao_inativa: !p.sessao_inativa }))} />
              </div>
            )}

            {aba === "agt" && (
              <>
                <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon name="verified" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-normal text-foreground">
                        Software certificado: {agtInfo.software?.productId ? `Kamgest (${agtInfo.software.productId})` : "Kamgest"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {agtInfo.software?.productVersion ? `Versão ${agtInfo.software.productVersion}` : "Sem versão"}
                        {" · "}
                        {agtInfo.software?.softwareValidationNumber
                          ? `Validação ${agtInfo.software.softwareValidationNumber}`
                          : "Sem número de validação no servidor"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{agtInfo.baseUrl || ""}</p>
                    </div>
                  </div>
                  <StatusBadge tom={agtInfo.pronto ? "success" : agtInfo.definida ? "warning" : "neutral"}>
                    {agtInfo.pronto ? "Pronta" : agtInfo.definida ? "Incompleta" : "Por configurar"}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Comunicação com a AGT">
                    <Select value={agt.ativo ? "sim" : "nao"} onChange={(e) => setAgt((p) => ({ ...p, ativo: e.target.value === "sim" }))}>
                      <option value="sim">Sim — emitir na AGT</option>
                      <option value="nao">Não — desativada</option>
                    </Select>
                  </FormField>
                  <FormField label="Ambiente">
                    <Select value={agt.ambiente} onChange={(e) => setAgt((p) => ({ ...p, ambiente: e.target.value }))}>
                      <option value="homologacao">Homologação (testes)</option>
                      <option value="producao">Produção (real)</option>
                    </Select>
                  </FormField>
                  <FormField label="Utilizador da AGT (username)">
                    <Input value={agt.username} onChange={(e) => setAgt((p) => ({ ...p, username: e.target.value }))} />
                  </FormField>
                  <FormField
                    label="Senha da AGT"
                    hint={agtInfo.segredos?.senhaDefinida ? "Já definida — deixe vazio para manter" : "Ainda não definida"}
                  >
                    <Input type="password" value={agt.senha} onChange={(e) => setAgt((p) => ({ ...p, senha: e.target.value }))} placeholder="••••••••" />
                  </FormField>
                  <FormField label="NIF do contribuinte">
                    <Input value={agt.nif} onChange={(e) => setAgt((p) => ({ ...p, nif: e.target.value }))} />
                  </FormField>
                  <FormField label="Estabelecimento">
                    <Input value={agt.establishment} onChange={(e) => setAgt((p) => ({ ...p, establishment: e.target.value }))} />
                  </FormField>
                  <FormField label="Código EAC">
                    <Input value={agt.eac_code} onChange={(e) => setAgt((p) => ({ ...p, eac_code: e.target.value }))} />
                  </FormField>
                  <FormField label="IVA predefinido (%)">
                    <Input type="number" value={agt.iva} onChange={(e) => setAgt((p) => ({ ...p, iva: Number(e.target.value) }))} />
                  </FormField>
                </div>

                <FormField
                  label="Chave privada do contribuinte"
                  hint={agtInfo.segredos?.taxpayerKeyDefinida ? "Já definida — deixe vazio para manter" : "Ainda não definida"}
                >
                  <textarea
                    value={agt.taxpayer_key}
                    onChange={(e) => setAgt((p) => ({ ...p, taxpayer_key: e.target.value }))}
                    placeholder="Cole aqui o conteúdo da chave privada (-----BEGIN PRIVATE KEY----- ...)"
                    className="h-32 w-full resize-y rounded-xl border border-input bg-background p-4 font-mono text-xs leading-relaxed text-foreground transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </FormField>

                <div className="space-y-1 rounded-[14px] border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
                  <p>A senha e a chave privada ficam encriptadas na base de dados e nunca são devolvidas ao navegador.</p>
                  <p>A certificação do software (Kamgest) é única para todas as empresas; cada empresa indica aqui as suas próprias credenciais de contribuinte da AGT.</p>
                </div>
              </>
            )}

            {aba === "sghr" && (
              <>
                <div className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon name="groups" />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-normal text-foreground">Integração com o SGHR (Recursos Humanos)</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {sghrInfo.origem === "servidor"
                          ? "A usar a chave global do servidor (SGHR_API_KEY)"
                          : sghrInfo.base_url || SGHR_PADRAO.base_url}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {sghrInfo.integracao?.total ?? 0} colaborador(es) em cache
                        {sghrInfo.integracao?.ativos != null ? ` · ${sghrInfo.integracao.ativos} activo(s)` : ""}
                        {sghrInfo.integracao?.ultima_sincronizacao
                          ? ` · última sincronização: ${new Date(sghrInfo.integracao.ultima_sincronizacao).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <StatusBadge tom={sghrInfo.configurada ? "success" : "neutral"}>
                    {sghrInfo.configurada ? "Configurada" : "Por configurar"}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <FormField label="URL da API do SGHR" hint="Produção: https://apikamgest.store · Local: http://localhost:8080">
                    <Input
                      value={sghr.base_url}
                      onChange={(e) => setSghr((p) => ({ ...p, base_url: e.target.value }))}
                      placeholder="https://apikamgest.store"
                    />
                  </FormField>
                  <FormField
                    label="Chave da API do SGHR (X-API-Key)"
                    hint={
                      sghrInfo.api_key_definida
                        ? `Guardada: ${sghrInfo.api_key_final} — deixe vazio para manter. A chave precisa do scope colaboradores:ler.`
                        : "Ainda não definida. A chave precisa do scope colaboradores:ler."
                    }
                  >
                    <Input
                      type="password"
                      value={sghr.api_key}
                      onChange={(e) => setSghr((p) => ({ ...p, api_key: e.target.value }))}
                      placeholder={sghrInfo.api_key_definida ? "••••••••" : "sghr_..."}
                      autoComplete="off"
                    />
                  </FormField>
                </div>

                <div className="space-y-1 rounded-[14px] border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
                  <p>Cada organização indica aqui a sua própria chave da API do SGHR. A chave fica encriptada na base de dados e nunca é devolvida ao navegador.</p>
                  <p>O SGHR é a fonte oficial dos colaboradores: não são criados colaboradores locais. O SIGRAF guarda o ID do RH e uma cópia dos dados não sensíveis para pesquisa.</p>
                  <p>Depois de guardar, use o botão abaixo para sincronizar os colaboradores (também sincroniza automaticamente na primeira pesquisa).</p>
                </div>

                <button
                  type="button"
                  onClick={handleSincronizarSghr}
                  disabled={sincronizandoSghr || !sghrInfo.configurada}
                  className={`${estiloBotao.neutro} disabled:cursor-not-allowed disabled:opacity-50 sm:max-w-[18rem]`}
                >
                  <Icon name="sync" className={`text-sm ${sincronizandoSghr ? "animate-spin" : ""}`} />
                  {sincronizandoSghr ? "A sincronizar..." : "Sincronizar colaboradores agora"}
                </button>
              </>
            )}

            {aba === "redes" && (
              <>
                <div className="space-y-1 rounded-[14px] border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground">As chaves são desta organização</p>
                  <p>Cada organização insere aqui as chaves das suas próprias contas. As visualizações e os visualizadores lidos vêm sempre destas contas.</p>
                  <p>O sistema não mostra as chaves guardadas. Só mostra o fim da chave, para confirmar que está definida.</p>
                </div>

                <div className="space-y-2 rounded-[14px] border border-border bg-card p-4">
                  <p className="text-sm font-medium text-foreground">O que se cola em cada campo</p>
                  <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                    <li><strong className="text-foreground">Token da Meta:</strong> o Page access token da Página de Facebook da sua organização, com a permissão read_insights.</li>
                    <li><strong className="text-foreground">ID do Instagram:</strong> o número da conta profissional de Instagram ligada a essa Página.</li>
                    <li><strong className="text-foreground">Token do TikTok:</strong> o token da conta de TikTok, com o escopo video.list. Só é preciso para publicações do TikTok.</li>
                  </ul>
                  <p className="text-xs text-muted-foreground">As chaves da aplicação ficam no servidor. Aqui só entram as chaves da sua organização.</p>
                </div>

                <button type="button" onClick={() => setChavesOpen(true)} className={`${estiloBotao.primary} sm:max-w-[16rem]`}>
                  <Icon name="key" className="text-sm" /> Abrir chaves de acesso
                </button>
              </>
            )}

            {aba === "conta" && (
              <>
                <div className="flex items-center gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground ring-2 ring-border">
                    {(userAtual.nome || "?").split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Nome Completo</span>
                      <span className="truncate text-xs font-semibold text-foreground">{userAtual.nome || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Email</span>
                      <span className="truncate text-xs font-semibold text-foreground">{userAtual.email || "—"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Tipo</span>
                      <StatusBadge tom="info">{userAtual.funcao || "—"}</StatusBadge>
                    </div>
                  </div>
                </div>

                <AccordionItem icon="email" label="Alterar Email" aberto={mostrarAlterarEmail} onClick={() => setMostrarAlterarEmail(!mostrarAlterarEmail)}>
                  <FormField label="Novo Email">
                    <Input value={emailForm.novo_email} onChange={(e) => setEmailForm((p) => ({ ...p, novo_email: e.target.value }))} placeholder="novo@email.co.ao" />
                  </FormField>
                  <FormField label="Senha Atual">
                    <Input type="password" value={emailForm.senha_atual} onChange={(e) => setEmailForm((p) => ({ ...p, senha_atual: e.target.value }))} placeholder="••••••••" />
                  </FormField>
                  <button type="button" className={`${estiloBotao.primary} w-full`} onClick={handleAlterarEmail}>
                    <Icon name="save" className="text-sm" />
                    Guardar
                  </button>
                </AccordionItem>

                <AccordionItem icon="lock" label="Alterar Senha" aberto={mostrarAlterarSenha} onClick={() => setMostrarAlterarSenha(!mostrarAlterarSenha)}>
                  <FormField label="Senha Atual">
                    <Input type="password" value={senhaForm.senha_atual} onChange={(e) => setSenhaForm((p) => ({ ...p, senha_atual: e.target.value }))} placeholder="••••••••" />
                  </FormField>
                  <FormField label="Nova Senha">
                    <Input type="password" value={senhaForm.nova_senha} onChange={(e) => setSenhaForm((p) => ({ ...p, nova_senha: e.target.value }))} placeholder="Nova senha" />
                  </FormField>
                  <FormField label="Confirmar Senha">
                    <Input type="password" value={senhaForm.confirmar_senha} onChange={(e) => setSenhaForm((p) => ({ ...p, confirmar_senha: e.target.value }))} placeholder="Confirmar nova senha" />
                  </FormField>
                  <button type="button" className={`${estiloBotao.primary} w-full`} onClick={handleAlterarSenha}>
                    <Icon name="save" className="text-sm" />
                    Guardar
                  </button>
                </AccordionItem>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-border px-5 py-4 sm:grid-cols-3">
            {acoes.map((a) =>
              a.htmlFor ? (
                <label key={a.label} htmlFor={a.htmlFor} className={`${estiloBotao[a.estilo]} cursor-pointer`}>
                  <Icon name={a.icon} className="text-sm" />
                  <span className="truncate">{a.label}</span>
                </label>
              ) : (
                <button key={a.label} type="button" className={estiloBotao[a.estilo]} onClick={a.onClick}>
                  <Icon name={a.icon} className="text-sm" />
                  <span className="truncate">{a.label}</span>
                </button>
              )
            )}
          </div>
        </section>
      </div>

      <ChavesAcessoModal
        key={`chaves-${chavesOpen ? "aberto" : "fechado"}`}
        open={chavesOpen}
        onClose={() => setChavesOpen(false)}
        onGuardado={() => notificar("Chaves de acesso guardadas")}
      />
    </div>
  );
}
