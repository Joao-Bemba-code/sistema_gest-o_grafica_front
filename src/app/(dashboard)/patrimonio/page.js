"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Icon from "@/components/Icon";
import Modal from "@/components/Modal";
import RowMenu from "@/components/ui/RowMenu";
import Paginacao, { usePaginacao } from "@/components/ui/Paginacao";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CardSkeleton } from "@/components/Skeleton";
import { Button } from "@/components/ui/Button";
import {
  Ledger,
  LedgerHeader,
  LedgerTable,
  LedgerTh,
  LedgerTr,
  LedgerTd,
  IdCell,
  StatusBadge,
  LedgerEmpty,
} from "@/components/ui/Ledger";
import { useToast } from "@/components/Toast";
import {
  listar as listarBens,
  criar as criarBem,
  atualizar as atualizarBem,
  remover as removerBem,
} from "@/services/bens";
import { formatKz, toNum, inputCls } from "@/lib/estoque";
import { cn } from "@/lib/utils";
import { podeAtual } from "@/lib/permissoes";
import { gerarFichaBemPDF } from "@/lib/patrimonioPdf";
import { buscarOrganizacao } from "@/services/configuracoes";
import {
  listar as listarTermos,
  criar as criarTermo,
  devolver as devolverTermo,
} from "@/services/termosGuarda";
import { gerarTermoGuardaPDF } from "@/lib/termoGuardaPdf";
import TermoGuardaModal from "@/components/patrimonio/TermoGuardaModal";
import SeletorColaboradorSghr from "@/components/SeletorColaboradorSghr";
import { colaboradorParaVinculo } from "@/services/colaboradoresSghr";
import TermoDevolucaoModal from "@/components/patrimonio/TermoDevolucaoModal";
import InventarioBensModal from "@/components/patrimonio/InventarioBensModal";
import FichaGeralLevantamentoModal from "@/components/patrimonio/FichaGeralLevantamentoModal";
import FichaBensDevolvidosModal from "@/components/patrimonio/FichaBensDevolvidosModal";
import FichaGeralManutencaoModal from "@/components/patrimonio/FichaGeralManutencaoModal";
import FichaManutencaoModal from "@/components/maquinas/FichaManutencaoModal";

const ESTADOS = {
  ativo: { label: "Em uso", tom: "neutral", badge: "bg-success/10 text-success-ink" },
  manutencao: { label: "Em manutenção", tom: "neutral", badge: "bg-warning/10 text-warning-ink" },
  avariado: { label: "Avariado", tom: "neutral", badge: "bg-error/10 text-error-ink" },
  abate: { label: "Abatido", tom: "neutral", badge: "bg-muted text-muted-foreground" },
};

const OPCOES_ESTADO = [
  { valor: "ativo", label: "Em uso" },
  { valor: "manutencao", label: "Em manutenção" },
  { valor: "avariado", label: "Avariado" },
  { valor: "abate", label: "Abatido" },
];

const OPCOES_PROPRIEDADE = [
  { valor: "proprio", label: "Bem próprio (da empresa)" },
  { valor: "terceiro", label: "Bem de terceiro (alugado/cedido)" },
  { valor: "estado", label: "Bem do Estado" },
];

const OPCOES_POSSE = [
  { valor: "empresa", label: "Na empresa" },
  { valor: "colaborador", label: "Com colaborador" },
  { valor: "terceiro", label: "Com terceiro" },
];

const PROPRIEDADE_LABEL = { proprio: "Próprio (empresa)", terceiro: "De terceiro", estado: "Do Estado" };
const POSSE_LABEL = { empresa: "Na empresa", colaborador: "Com colaborador", terceiro: "Com terceiro" };

const CATEGORIAS_PADRAO = [
  "Activos Intangíveis",
  "Comunicação",
  "Equipamento Administrativo",
  "Equipamentos Informáticos",
  "Ferramentas e Instrumentais",
  "Instalações e Benfeitorias",
  "Logística e Movimentação",
  "Maquinaria e Equipamento Industrial",
  "Outros Activos",
  "Segurança e Proteção",
];

// Vida útil estimada usada no cálculo da depreciação (método linear).
const VIDA_UTIL_ANOS = 5;

function tituloCategoria(c) {
  const s = String(c || "").trim();
  if (!s) return "Sem categoria";
  return s.toUpperCase();
}

function anosDesde(data) {
  if (!data) return 0;
  const d = new Date(data);
  if (isNaN(d.getTime())) return 0;
  return Math.max(0, (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000));
}

function bemParaForm(bem) {
  return {
    codigo: bem?.codigo || "",
    nome: bem?.nome || "",
    categoria: bem?.categoria || "",
    familia: bem?.familia || "",
    subfamilia: bem?.subfamilia || "",
    grupo: bem?.grupo || "",
    tipo: bem?.tipo || "",
    marca: bem?.marca || "",
    modelo: bem?.modelo || "",
    ano_fabrico: bem?.ano_fabrico ?? "",
    numero_serie: bem?.numero_serie || "",
    fornecedor: bem?.fornecedor || "",
    referencia_oc: bem?.referencia_oc || "",
    garantia_ate: bem?.garantia_ate || "",
    responsavel_guarda: bem?.responsavel_guarda || "",
    responsavel_sghr_id: bem?.responsavel_sghr_id || "",
    valor_aquisicao: bem?.valor_aquisicao ?? "",
    data_aquisicao: bem?.data_aquisicao || "",
    estado: bem?.estado || "ativo",
    localizacao: bem?.localizacao || "",
    unidade_setor: bem?.unidade_setor || "",
    propriedade: bem?.propriedade || "proprio",
    proprietario: bem?.proprietario || "",
    posse: bem?.posse || "empresa",
    observacoes: bem?.observacoes || "",
  };
}

function BemModal({ open, bem, categorias, familias, subfamilias, guardando, onClose, onConfirm }) {
  const [form, setForm] = useState(() => bemParaForm(bem));
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const selecionarResponsavel = (c) => {
    const v = colaboradorParaVinculo(c);
    if (!v) return;
    setForm((f) => ({
      ...f,
      responsavel_sghr_id: v.sghr_id,
      responsavel_guarda: v.nome_completo,
    }));
  };
  const definirResponsavelManual = (nome) => {
    setForm((f) => ({ ...f, responsavel_sghr_id: "", responsavel_guarda: nome }));
  };

  // A categoria é escolhida da lista fixa; se o bem vier de dados antigos
  // com outra categoria, essa categoria mantém-se como opção.
  const opcoesCategoria = useMemo(() => {
    const lista = [...categorias];
    const atual = String(form.categoria || "").trim();
    if (atual && !lista.some((c) => c.toLowerCase() === atual.toLowerCase())) lista.push(atual);
    return lista;
  }, [categorias, form.categoria]);

  const submeter = (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
    if (!String(form.categoria || "").trim()) return;
    if (!String(form.unidade_setor || "").trim()) return;
    onConfirm({
      ...form,
      codigo: form.codigo.trim(),
      nome: form.nome.trim(),
      categoria: form.categoria.trim().toUpperCase(),
      valor_aquisicao: toNum(form.valor_aquisicao),
      data_aquisicao: form.data_aquisicao || null,
      marca: form.marca.trim(),
      modelo: form.modelo.trim(),
      ano_fabrico: form.ano_fabrico === "" ? null : Number(form.ano_fabrico),
      numero_serie: form.numero_serie.trim(),
      fornecedor: form.fornecedor.trim(),
      referencia_oc: form.referencia_oc.trim(),
      garantia_ate: form.garantia_ate || null,
      responsavel_guarda: form.responsavel_guarda.trim(),
      responsavel_sghr_id: form.responsavel_sghr_id || null,
      localizacao: form.localizacao.trim(),
      unidade_setor: form.unidade_setor.trim(),
      propriedade: form.propriedade || "proprio",
      proprietario: form.propriedade !== "proprio" ? form.proprietario.trim() : "",
      posse: form.posse || "empresa",
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={bem ? "Editar bem" : "Novo bem"}
      icon="category"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="bem-form" loading={guardando}>
            {bem ? "Guardar" : "Registar"}
          </Button>
        </>
      }
    >
      <form id="bem-form" onSubmit={submeter} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {bem ? (
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Código</span>
            <input className={inputCls} value={form.codigo} disabled readOnly />
          </label>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Código</span>
            <div className="flex h-11 items-center rounded-lg border border-dashed border-border bg-muted/40 px-3 text-sm text-muted-foreground">
              Gerado automaticamente (ex.: KPAT-MEI-0001)
            </div>
          </div>
        )}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Categoria</span>
          <select
            className={inputCls}
            value={form.categoria}
            onChange={(e) => set("categoria", e.target.value)}
            required
          >
            <option value="">Escolha uma categoria</option>
            {opcoesCategoria.map((c) => (
              <option key={c} value={tituloCategoria(c)}>{tituloCategoria(c)}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Família</span>
          <input list="bem-familias" className={inputCls} value={form.familia} onChange={(e) => set("familia", e.target.value)} placeholder="Escreva ou escolha uma existente" />
          <datalist id="bem-familias">
            {familias.map((f) => (
              <option key={f} value={f} />
            ))}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Subfamília</span>
          <input list="bem-subfamilias" className={inputCls} value={form.subfamilia} onChange={(e) => set("subfamilia", e.target.value)} placeholder="Escreva ou escolha uma existente" />
          <datalist id="bem-subfamilias">
            {subfamilias.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Grupo</span>
          <input className={inputCls} value={form.grupo} onChange={(e) => set("grupo", e.target.value)} placeholder="Ex.: Produção" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Tipo</span>
          <input className={inputCls} value={form.tipo} onChange={(e) => set("tipo", e.target.value)} placeholder="Ex.: Digital" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Marca</span>
          <input className={inputCls} value={form.marca} onChange={(e) => set("marca", e.target.value)} placeholder="Ex.: HP" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Modelo</span>
          <input className={inputCls} value={form.modelo} onChange={(e) => set("modelo", e.target.value)} placeholder="Ex.: LaserJet Pro" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Ano de Fabrico</span>
          <input type="number" min="1900" max="2100" className={inputCls} value={form.ano_fabrico} onChange={(e) => set("ano_fabrico", e.target.value)} placeholder="Ex.: 2024" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Nº de Série</span>
          <input className={inputCls} value={form.numero_serie} onChange={(e) => set("numero_serie", e.target.value)} placeholder="Nº de série do fabricante" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Fornecedor</span>
          <input className={inputCls} value={form.fornecedor} onChange={(e) => set("fornecedor", e.target.value)} placeholder="Nome do fornecedor" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Referência da OC</span>
          <input className={inputCls} value={form.referencia_oc} onChange={(e) => set("referencia_oc", e.target.value)} placeholder="Ex.: OC-0001/2026" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Garantia até</span>
          <input type="date" className={inputCls} value={form.garantia_ate} onChange={(e) => set("garantia_ate", e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Propriedade</span>
          <select className={inputCls} value={form.propriedade} onChange={(e) => set("propriedade", e.target.value)}>
            {OPCOES_PROPRIEDADE.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Posse / Onde está</span>
          <select className={inputCls} value={form.posse} onChange={(e) => set("posse", e.target.value)}>
            {OPCOES_POSSE.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Proprietário / Entidade</span>
          <input
            className={`${inputCls} disabled:opacity-60`}
            value={form.proprietario}
            onChange={(e) => set("proprietario", e.target.value)}
            placeholder="Nome da empresa/pessoa/entidade dona do bem (quando não é próprio)"
            disabled={form.propriedade === "proprio"}
          />
        </label>
        <div className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Responsável de guarda</span>
          <SeletorColaboradorSghr
            selecionado={
              form.responsavel_sghr_id
                ? { id: form.responsavel_sghr_id, nome_completo: form.responsavel_guarda }
                : null
            }
            nomeManual={form.responsavel_guarda}
            onSelecionar={selecionarResponsavel}
            onLimparSelecao={() => set("responsavel_sghr_id", "")}
            onNomeManual={definirResponsavelManual}
            placeholder="Pesquisar colaborador do RH (ou escrever manualmente)"
          />
        </div>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Descrição</span>
          <input className={inputCls} value={form.nome} onChange={(e) => set("nome", e.target.value)} placeholder="Descrição do bem" required />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Valor de Aquisição (Kz)</span>
          <input type="number" min="0" step="0.01" className={inputCls} value={form.valor_aquisicao} onChange={(e) => set("valor_aquisicao", e.target.value)} placeholder="0" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Data de Aquisição</span>
          <input type="date" className={inputCls} value={form.data_aquisicao} onChange={(e) => set("data_aquisicao", e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Estado</span>
          <select className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value)}>
            {OPCOES_ESTADO.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Unidade / Setor</span>
          <input className={inputCls} value={form.unidade_setor} onChange={(e) => set("unidade_setor", e.target.value)} placeholder="Ex.: Produção / Acabamento" required />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">Localização</span>
          <input className={inputCls} value={form.localizacao} onChange={(e) => set("localizacao", e.target.value)} placeholder="Ex.: Sala de impressão" />
        </label>
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Observações</span>
          <textarea rows={3} className={inputCls} value={form.observacoes} onChange={(e) => set("observacoes", e.target.value)} placeholder="Notas adicionais..." />
        </label>
      </form>
    </Modal>
  );
}

export default function PatrimonioPage() {
  return (
    <Suspense fallback={<CardSkeleton lines={8} />}>
      <ConteudoPatrimonio />
    </Suspense>
  );
}

function ConteudoPatrimonio() {
  const { addToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [bens, setBens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [categoriaAtiva, setCategoriaAtiva] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState("");
  const [propriedadeFiltro, setPropriedadeFiltro] = useState("");
  const [posseFiltro, setPosseFiltro] = useState("");
  const [busca, setBusca] = useState("");
  const [formModal, setFormModal] = useState({ open: false, bem: null, sessao: 0, aGuardar: false });
  const [remocao, setRemocao] = useState({ open: false, bem: null, aRemover: false });
  const [inventarioAberto, setInventarioAberto] = useState(false);
  const [infoTipo, setInfoTipo] = useState("");
  const [org, setOrg] = useState({});
  const [termos, setTermos] = useState([]);
  const [termoModal, setTermoModal] = useState({ open: false, bem: null, sessao: 0, aGuardar: false });
  const [devolucaoModal, setDevolucaoModal] = useState({ open: false, termo: null, sessao: 0, aGuardar: false });
  const [levantamentoPatrimonial, setLevantamentoPatrimonial] = useState({ open: false, sessao: 0 });
  const [fichaDevolvidos, setFichaDevolvidos] = useState({ open: false, sessao: 0 });
  const [fichaManutencao, setFichaManutencao] = useState({ open: false, sessao: 0, maquinaInicial: null });
  const [fichaGeralManutencao, setFichaGeralManutencao] = useState({ open: false, sessao: 0 });

  const recarregar = useCallback(async () => {
    const [lista, listaDeTermos] = await Promise.allSettled([listarBens(), listarTermos()]);
    if (lista.status === "fulfilled") {
      setBens(Array.isArray(lista.value) ? lista.value : []);
    } else {
      addToast(lista.reason?.response?.data?.erro || "Erro ao carregar o património", "error");
    }
    if (listaDeTermos.status === "fulfilled") {
      setTermos(Array.isArray(listaDeTermos.value) ? listaDeTermos.value : []);
    }
  }, [addToast]);

  useEffect(() => {
    let activo = true;
    (async () => {
      await recarregar();
      try {
        const o = await buscarOrganizacao();
        if (activo && o) setOrg(o);
      } catch {
        // sem organização carregada, o PDF usa o cabeçalho padrão
      }
      if (activo) setCarregando(false);
    })();
    return () => {
      activo = false;
    };
  }, [recarregar]);

  const gerarPdfBem = useCallback(
    async (b) => {
      try {
        await gerarFichaBemPDF(b, org);
      } catch {
        addToast("Erro ao gerar o PDF do bem", "error");
      }
    },
    [org, addToast]
  );

  const tabAtual = searchParams.get("tab") || "bens";

  useEffect(() => {
    const timer = setTimeout(() => {
      if (tabAtual === "inventario") setInventarioAberto(true);
      else if (tabAtual === "historico") setInfoTipo("historico");
      else if (tabAtual === "depreciacao") setInfoTipo("depreciacao");
      else if (tabAtual === "manutencao") setEstadoFiltro("manutencao");
      else {
        setInventarioAberto(false);
        setInfoTipo("");
        setEstadoFiltro("");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [tabAtual]);

  const podeCriar = podeAtual("patrimonio", "criar");
  const podeEditar = podeAtual("patrimonio", "editar");
  const podeEliminar = podeAtual("patrimonio", "eliminar");

  const categorias = useMemo(() => {
    const set = new Set();
    bens.forEach((b) => {
      const c = String(b.categoria || "").trim();
      if (c) set.add(c);
    });
    return [...set].sort((a, b) => a.localeCompare(b, "pt"));
  }, [bens]);

  const todasCategorias = useMemo(() => {
    const vistas = new Set(CATEGORIAS_PADRAO.map((c) => c.toLowerCase()));
    const lista = [...CATEGORIAS_PADRAO];
    categorias.forEach((c) => {
      if (!vistas.has(c.toLowerCase())) {
        lista.push(c);
        vistas.add(c.toLowerCase());
      }
    });
    return lista.sort((a, b) => a.localeCompare(b, "pt"));
  }, [categorias]);

  const familias = useMemo(() => {
    const set = new Set();
    bens.forEach((b) => {
      const f = String(b.familia || "").trim();
      if (f) set.add(f);
    });
    return [...set].sort((a, b) => a.localeCompare(b, "pt"));
  }, [bens]);

  const subfamilias = useMemo(() => {
    const set = new Set();
    bens.forEach((b) => {
      const s = String(b.subfamilia || "").trim();
      if (s) set.add(s);
    });
    return [...set].sort((a, b) => a.localeCompare(b, "pt"));
  }, [bens]);

  const totalValor = useMemo(() => bens.reduce((s, b) => s + toNum(b.valor_aquisicao), 0), [bens]);
  const emUso = useMemo(() => bens.filter((b) => b.estado === "ativo").length, [bens]);
  const emManutencao = useMemo(() => bens.filter((b) => b.estado === "manutencao").length, [bens]);

  const termo = busca.trim().toLowerCase();
  const filtrados = useMemo(() => {
    return bens.filter((b) => {
      if (categoriaAtiva && String(b.categoria || "").trim().toLowerCase() !== categoriaAtiva.toLowerCase()) return false;
      if (estadoFiltro && b.estado !== estadoFiltro) return false;
      if (propriedadeFiltro && (b.propriedade || "proprio") !== propriedadeFiltro) return false;
      if (posseFiltro && (b.posse || "empresa") !== posseFiltro) return false;
      if (termo) {
        const alvo = `${b.codigo || ""} ${b.nome || ""} ${b.categoria || ""} ${b.localizacao || ""} ${b.unidade_setor || ""} ${b.responsavel_guarda || ""} ${b.proprietario || ""} ${PROPRIEDADE_LABEL[b.propriedade || "proprio"] || ""} ${POSSE_LABEL[b.posse || "empresa"] || ""}`.toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }, [bens, categoriaAtiva, estadoFiltro, propriedadeFiltro, posseFiltro, termo]);

  const { visiveis, ...pag } = usePaginacao({ items: filtrados });

  // Termo em aberto por bem: enquanto existir, a ação disponível é a devolução.
  const termoAbertoPorBem = useMemo(() => {
    const mapa = new Map();
    termos.forEach((t) => {
      if (t.estado === "aberto" && !mapa.has(t.bem_id)) mapa.set(t.bem_id, t);
    });
    return mapa;
  }, [termos]);

  const abrirTermo = useCallback(
    (bem) => setTermoModal((s) => ({ open: true, bem, sessao: s.sessao + 1, aGuardar: false })),
    []
  );
  const abrirDevolucao = useCallback(
    (termo) => setDevolucaoModal((s) => ({ open: true, termo, sessao: s.sessao + 1, aGuardar: false })),
    []
  );

  const gerarPdfTermo = useCallback(
    async (termo) => {
      try {
        await gerarTermoGuardaPDF(termo, org);
      } catch {
        addToast("Erro ao gerar o PDF do termo", "error");
      }
    },
    [org, addToast]
  );

  const guardarTermo = useCallback(
    async (dados) => {
      if (!termoModal.bem) return;
      setTermoModal((s) => ({ ...s, aGuardar: true }));
      try {
        await criarTermo({ ...dados, bem_id: termoModal.bem.id });
        await recarregar();
        addToast("Termo de guarda emitido", "success");
        setTermoModal({ open: false, bem: null, sessao: 0, aGuardar: false });
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao emitir o termo de guarda", "error");
        setTermoModal((s) => ({ ...s, aGuardar: false }));
      }
    },
    [termoModal.bem, recarregar, addToast]
  );

  const confirmarDevolucao = useCallback(
    async (dados) => {
      const termo = devolucaoModal.termo;
      if (!termo) return;
      setDevolucaoModal((s) => ({ ...s, aGuardar: true }));
      try {
        await devolverTermo(termo.id, dados);
        await recarregar();
        addToast("Devolução registada — bem sem responsável de guarda", "success");
        setDevolucaoModal({ open: false, termo: null, sessao: 0, aGuardar: false });
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao registar a devolução", "error");
        setDevolucaoModal((s) => ({ ...s, aGuardar: false }));
      }
    },
    [devolucaoModal.termo, recarregar, addToast]
  );

  const filtrarManutencao = useCallback(() => {
    setCategoriaAtiva("");
    setEstadoFiltro((v) => (v === "manutencao" ? "" : "manutencao"));
  }, []);

  const kpis = useMemo(
    () => [
      {
        key: "total",
        icon: "category",
        label: "Total de Bens",
        valor: String(bens.length),
        onClick: () => setInfoTipo("historico"),
      },
      {
        key: "valor",
        icon: "apartment",
        label: "Valor de Aquisição",
        valor: Math.round(totalValor).toLocaleString("pt-AO"),
        sufixo: "Kz",
        onClick: () => setInfoTipo("depreciacao"),
      },
      {
        key: "uso",
        icon: "verified",
        label: "Em Uso",
        valor: String(emUso),
        active: estadoFiltro === "ativo",
        onClick: () => {
          setCategoriaAtiva("");
          setEstadoFiltro((v) => (v === "ativo" ? "" : "ativo"));
        },
      },
      {
        key: "manut",
        icon: "build",
        label: "Em Manutenção",
        valor: String(emManutencao),
        active: estadoFiltro === "manutencao",
        onClick: filtrarManutencao,
      },
    ],
    [bens.length, totalValor, emUso, emManutencao, estadoFiltro, filtrarManutencao]
  );

  const historico = useMemo(() => {
    const mapa = new Map();
    bens.forEach((b) => {
      const ano = b.data_aquisicao ? String(b.data_aquisicao).slice(0, 4) : "";
      if (!ano) return;
      const cur = mapa.get(ano) || { ano, quantidade: 0, valor: 0 };
      cur.quantidade += 1;
      cur.valor += toNum(b.valor_aquisicao);
      mapa.set(ano, cur);
    });
    return [...mapa.values()].sort((a, b) => b.ano.localeCompare(a.ano));
  }, [bens]);

  const depreciacao = useMemo(() => {
    const anual = 1 / VIDA_UTIL_ANOS;
    return bens
      .map((b) => {
        const valor = toNum(b.valor_aquisicao);
        const anos = Math.min(VIDA_UTIL_ANOS, anosDesde(b.data_aquisicao));
        const acumulada = valor * anual * anos;
        return { ...b, valor, anos, acumulada, residual: Math.max(0, valor - acumulada) };
      })
      .sort((a, b) => b.valor - a.valor);
  }, [bens]);

  const totalResidual = useMemo(() => depreciacao.reduce((s, b) => s + b.residual, 0), [depreciacao]);

  const abrirNovo = useCallback(() => setFormModal((s) => ({ open: true, bem: null, sessao: s.sessao + 1, aGuardar: false })), []);
  const abrirEditar = useCallback((bem) => setFormModal((s) => ({ open: true, bem, sessao: s.sessao + 1, aGuardar: false })), []);

  const guardar = useCallback(
    async (dados) => {
      const bem = formModal.bem;
      setFormModal((s) => ({ ...s, aGuardar: true }));
      try {
        if (bem) {
          await atualizarBem(bem.id, dados);
          addToast("Bem atualizado com sucesso", "success");
        } else {
          await criarBem(dados);
          addToast("Bem registado com sucesso", "success");
        }
        await recarregar();
        setFormModal({ open: false, bem: null, sessao: 0, aGuardar: false });
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao guardar o bem", "error");
        setFormModal((s) => ({ ...s, aGuardar: false }));
      }
    },
    [formModal.bem, recarregar, addToast]
  );

  const alterarEstado = useCallback(
    async (bem, estado) => {
      try {
        await atualizarBem(bem.id, { estado });
        await recarregar();
        addToast("Estado atualizado", "success");
      } catch (err) {
        addToast(err.response?.data?.erro || "Erro ao atualizar o estado", "error");
      }
    },
    [recarregar, addToast]
  );

  const confirmarRemocao = useCallback(async () => {
    if (!remocao.bem) return;
    setRemocao((s) => ({ ...s, aRemover: true }));
    try {
      await removerBem(remocao.bem.id);
      await recarregar();
      addToast("Bem removido com sucesso", "success");
      setRemocao({ open: false, bem: null, aRemover: false });
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao remover o bem", "error");
      setRemocao((s) => ({ ...s, aRemover: false }));
    }
  }, [remocao.bem, recarregar, addToast]);

  const carregandoInicial = carregando && bens.length === 0;
  const vazio = !carregandoInicial && visiveis.length === 0;
  const temFiltro = Boolean(termo || estadoFiltro || categoriaAtiva || propriedadeFiltro || posseFiltro);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">Gestão Patrimonial</h1>
          <p className="mt-1 text-xs font-medium text-muted-foreground">Equipamentos, mobiliário e manutenção.</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLevantamentoPatrimonial((s) => ({ open: true, sessao: s.sessao + 1 }))}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Icon name="fact_check" className="text-base" /> Ficha Geral de Levantamento
          </button>
          <button
            type="button"
            onClick={() => setFichaGeralManutencao((s) => ({ open: true, sessao: s.sessao + 1 }))}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Icon name="handyman" className="text-base" /> Ficha Geral de Manutenção
          </button>
          <button
            type="button"
            onClick={() => setFichaDevolvidos((s) => ({ open: true, sessao: s.sessao + 1 }))}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-accent"
          >
            <Icon name="assignment_return" className="text-base" /> Ficha de Bens Devolvidos
          </button>
          {podeCriar && (
            <Button size="sm" onClick={abrirNovo}>
              <Icon name="add" className="text-base" /> Novo Bem
            </Button>
          )}
        </div>
      </div>

      <section
        className="rounded-xl border border-border bg-muted/50 p-1.5"
        aria-label="Indicadores do património"
      >
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <button
              key={k.key}
              type="button"
              onClick={k.onClick}
              aria-pressed={k.active || undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg border bg-card p-3.5 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
                k.active
                  ? "border-primary/40 ring-1 ring-primary/20"
                  : "border-border hover:bg-muted/40"
              )}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border-2 border-background bg-muted text-lg text-muted-foreground shadow-[0_1px_3px_0_rgba(0,0,0,0.14)]">
                <Icon name={k.icon} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">{k.label}</p>
                <p className="text-xl font-bold leading-tight tabular-nums tracking-tight text-foreground">
                  {k.valor}
                  {k.sufixo && <span className="ml-1 text-xs font-semibold text-muted-foreground">{k.sufixo}</span>}
                </p>
              </div>
              <Icon
                name="arrow_forward"
                className="ml-auto hidden text-sm text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 sm:block"
              />
            </button>
          ))}
        </div>
      </section>

      <Ledger rotulo="Património ledger">
        <LedgerHeader titulo="Bens" subtitulo={`${filtrados.length} de ${bens.length} bens`} />

        <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3 pb-1.5">
          <select
            value={categoriaAtiva}
            onChange={(e) => setCategoriaAtiva(e.target.value)}
            aria-label="Filtrar por categoria"
            className="h-8 rounded-lg border border-border bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
          >
            <option value="">Todas as categorias</option>
            {categorias.map((c) => (
              <option key={c} value={c}>{tituloCategoria(c)}</option>
            ))}
          </select>
          <select
            value={estadoFiltro}
            onChange={(e) => setEstadoFiltro(e.target.value)}
            aria-label="Filtrar por estado"
            className="h-8 rounded-lg border border-border bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
          >
            <option value="">Todos os estados</option>
            {OPCOES_ESTADO.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
          <select
            value={propriedadeFiltro}
            onChange={(e) => setPropriedadeFiltro(e.target.value)}
            aria-label="Filtrar por propriedade"
            className="h-8 rounded-lg border border-border bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
          >
            <option value="">Todas as propriedades</option>
            {OPCOES_PROPRIEDADE.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
          <select
            value={posseFiltro}
            onChange={(e) => setPosseFiltro(e.target.value)}
            aria-label="Filtrar por posse"
            className="h-8 rounded-lg border border-border bg-card px-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
          >
            <option value="">Todas as posses</option>
            {OPCOES_POSSE.map((o) => (
              <option key={o.valor} value={o.valor}>{o.label}</option>
            ))}
          </select>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Pesquisar por código, descrição ou localização..."
            aria-label="Pesquisar bens"
            className="h-8 min-w-0 ml-auto w-full basis-40 rounded-lg border border-border bg-card px-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:ring-[3px] focus-visible:ring-ring/50 transition-colors sm:w-64 sm:basis-auto"
          />
          {temFiltro && (
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setEstadoFiltro("");
                setCategoriaAtiva("");
                setPropriedadeFiltro("");
                setPosseFiltro("");
              }}
              className="inline-flex h-8 items-center rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-muted-foreground whitespace-nowrap transition-colors hover:bg-muted/60"
            >
              Limpar
            </button>
          )}
        </div>

        {carregandoInicial ? (
          <div className="p-4">
            <CardSkeleton lines={6} />
          </div>
        ) : (
          <>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Código</LedgerTh>
                  <LedgerTh>Descrição</LedgerTh>
                  <LedgerTh>Categoria</LedgerTh>
                  <LedgerTh>Pertence a</LedgerTh>
                  <LedgerTh className="hidden md:table-cell">Posse</LedgerTh>
                  <LedgerTh className="hidden xl:table-cell">Localização</LedgerTh>
                  <LedgerTh className="hidden 2xl:table-cell">Responsável</LedgerTh>
                  <LedgerTh className="hidden text-right sm:table-cell">Valor</LedgerTh>
                  <LedgerTh>Estado</LedgerTh>
                  <LedgerTh className="w-10" />
                </tr>
              </thead>
              <tbody>
                {visiveis.map((b) => {
                  const st = ESTADOS[b.estado] || ESTADOS.ativo;
                  const itens = [];
                  itens.push({ icone: "picture_as_pdf", rotulo: "Gerar PDF", onClick: () => gerarPdfBem(b) });
                  itens.push({
                    icone: "handyman",
                    rotulo: "Ficha de manutenção",
                    onClick: () => setFichaManutencao((s) => ({ open: true, sessao: s.sessao + 1, maquinaInicial: b })),
                  });
                  if (podeEditar) {
                    itens.push({ icone: "edit", rotulo: "Editar", onClick: () => abrirEditar(b) });
                    const termoAberto = termoAbertoPorBem.get(b.id);
                    if (termoAberto) {
                      itens.push({ icone: "assignment_return", rotulo: "Registar devolução", onClick: () => abrirDevolucao(termoAberto) });
                      itens.push({ icone: "picture_as_pdf", rotulo: "PDF do termo", onClick: () => gerarPdfTermo(termoAberto) });
                    } else {
                      itens.push({ icone: "assignment_ind", rotulo: "Emitir termo de guarda", onClick: () => abrirTermo(b) });
                    }
                    if (b.estado === "ativo") {
                      itens.push({ icone: "build", rotulo: "Marcar em manutenção", onClick: () => alterarEstado(b, "manutencao") });
                      itens.push({ icone: "warning", rotulo: "Marcar avariado", onClick: () => alterarEstado(b, "avariado") });
                    } else {
                      itens.push({ icone: "check_circle", rotulo: "Marcar em uso", onClick: () => alterarEstado(b, "ativo") });
                    }
                  }
                  if (podeEliminar) {
                    itens.push({ icone: "delete", rotulo: "Eliminar", danger: true, onClick: () => setRemocao({ open: true, bem: b, aRemover: false }) });
                  }
                  return (
                    <LedgerTr key={b.id}>
                      <LedgerTd>
                        <IdCell
                          id={b.codigo || `BEM-${b.id}`}
                          aoAbrir={podeEditar ? () => abrirEditar(b) : undefined}
                        />
                      </LedgerTd>
                      <LedgerTd className="max-w-64">
                        <span className="block truncate">{b.nome}</span>
                      </LedgerTd>
                      <LedgerTd className="whitespace-nowrap text-muted-foreground">{b.categoria ? String(b.categoria).toUpperCase() : "—"}</LedgerTd>
                      <LedgerTd className="max-w-40">
                        <span className="block whitespace-nowrap font-medium text-foreground">
                          {PROPRIEDADE_LABEL[b.propriedade || "proprio"]}
                        </span>
                        {b.propriedade !== "proprio" && b.proprietario && (
                          <span className="block truncate text-[11px] text-muted-foreground">{b.proprietario}</span>
                        )}
                      </LedgerTd>
                      <LedgerTd className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                        {POSSE_LABEL[b.posse || "empresa"]}
                      </LedgerTd>
                      <LedgerTd className="hidden max-w-48 xl:table-cell">
                        <span className="block truncate text-muted-foreground">{b.localizacao || "—"}</span>
                      </LedgerTd>
                      <LedgerTd className="hidden max-w-40 2xl:table-cell">
                        <span className="block truncate text-muted-foreground">{b.responsavel_guarda || "—"}</span>
                      </LedgerTd>
                      <LedgerTd className="hidden whitespace-nowrap text-right tabular-nums sm:table-cell">
                        {formatKz(toNum(b.valor_aquisicao))}
                      </LedgerTd>
                      <LedgerTd>
                        <StatusBadge tom={st.tom} className={st.badge}>{st.label}</StatusBadge>
                      </LedgerTd>
                      <LedgerTd>
                        <RowMenu ariaLabel="Ações do bem" itens={itens} />
                      </LedgerTd>
                    </LedgerTr>
                  );
                })}
              </tbody>
            </LedgerTable>
            {vazio && (
              <LedgerEmpty icone="category">
                {temFiltro ? "Nenhum bem corresponde aos filtros" : "Nenhum bem patrimonial registado"}
              </LedgerEmpty>
            )}
            <Paginacao {...pag} label="bens" />
          </>
        )}
      </Ledger>

      <BemModal
        key={`bem-${formModal.sessao}`}
        open={formModal.open}
        bem={formModal.bem}
        categorias={CATEGORIAS_PADRAO}
        familias={familias}
        subfamilias={subfamilias}
        guardando={formModal.aGuardar}
        onClose={() => setFormModal((s) => ({ ...s, open: false }))}
        onConfirm={guardar}
      />

      <ConfirmDialog
        open={remocao.open}
        onClose={() => setRemocao({ open: false, bem: null, aRemover: false })}
        onConfirm={confirmarRemocao}
        loading={remocao.aRemover}
        title="Eliminar bem"
        description={remocao.bem ? `Tem a certeza que deseja eliminar "${remocao.bem.nome}"?` : ""}
      />

      <TermoGuardaModal
        key={`termo-${termoModal.sessao}`}
        open={termoModal.open}
        bem={termoModal.bem}
        guardando={termoModal.aGuardar}
        onClose={() => setTermoModal((s) => ({ ...s, open: false }))}
        onConfirm={guardarTermo}
      />

      <FichaGeralLevantamentoModal
        key={`levantamento-${levantamentoPatrimonial.sessao}`}
        open={levantamentoPatrimonial.open}
        onClose={() => setLevantamentoPatrimonial((s) => ({ ...s, open: false }))}
        bens={bens}
        org={org}
      />

      <FichaBensDevolvidosModal
        key={`devolvidos-${fichaDevolvidos.sessao}`}
        open={fichaDevolvidos.open}
        onClose={() => setFichaDevolvidos((s) => ({ ...s, open: false }))}
        termos={termos}
        org={org}
      />

      <FichaManutencaoModal
        key={`ficha-manut-pat-${fichaManutencao.sessao}`}
        open={fichaManutencao.open}
        maquinaInicial={fichaManutencao.maquinaInicial}
        onClose={() => setFichaManutencao((s) => ({ ...s, open: false }))}
        maquinas={bens.map((b) => ({
          id: b.id,
          nome_comum: b.nome,
          numero_patrimonial: b.codigo,
          numero_serie: b.numero_serie,
          localizacao: b.localizacao,
          manutencao_periodicidade: "",
          manutencoes: [],
        }))}
        org={org}
      />

      <FichaGeralManutencaoModal
        key={`ficha-geral-manut-${fichaGeralManutencao.sessao}`}
        open={fichaGeralManutencao.open}
        onClose={() => setFichaGeralManutencao((s) => ({ ...s, open: false }))}
        bens={bens}
        org={org}
      />

      <InventarioBensModal
        open={inventarioAberto}
                onClose={() => { setInventarioAberto(false); router.replace("/patrimonio?tab=bens", { scroll: false }); }}
        bens={bens}
        org={org}
      />

      <TermoDevolucaoModal
        key={`devolucao-${devolucaoModal.sessao}`}
        open={devolucaoModal.open}
        termo={devolucaoModal.termo}
        guardando={devolucaoModal.aGuardar}
        onClose={() => setDevolucaoModal((s) => ({ ...s, open: false }))}
        onConfirm={confirmarDevolucao}
      />

      <Modal
        open={infoTipo !== ""}
        onClose={() => { setInfoTipo(""); router.replace("/patrimonio?tab=bens", { scroll: false }); }}
        title={infoTipo === "depreciacao" ? "Depreciação estimada" : "Histórico de aquisições"}
        icon={infoTipo === "depreciacao" ? "calculate" : "history"}
        size="lg"
      >
        {infoTipo === "historico" ? (
          historico.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sem aquisições com data registada.</p>
          ) : (
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Ano</LedgerTh>
                  <LedgerTh className="text-right">Nº de Bens</LedgerTh>
                  <LedgerTh className="text-right">Valor (Kz)</LedgerTh>
                </tr>
              </thead>
              <tbody>
                {historico.map((r) => (
                  <LedgerTr key={r.ano}>
                    <LedgerTd className="font-medium">{r.ano}</LedgerTd>
                    <LedgerTd className="text-right tabular-nums">{r.quantidade}</LedgerTd>
                    <LedgerTd className="text-right tabular-nums">{r.valor.toLocaleString("pt-AO")}</LedgerTd>
                  </LedgerTr>
                ))}
              </tbody>
            </LedgerTable>
          )
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Estimativa por método linear com vida útil de {VIDA_UTIL_ANOS} anos. Valor residual total:{" "}
              <span className="font-semibold text-foreground">{formatKz(totalResidual)}</span>.
            </p>
            <LedgerTable>
              <thead>
                <tr className="border-b border-border">
                  <LedgerTh>Bem</LedgerTh>
                  <LedgerTh className="text-right">Aquisição (Kz)</LedgerTh>
                  <LedgerTh className="text-right">Idade</LedgerTh>
                  <LedgerTh className="text-right">Dep. Acumulada</LedgerTh>
                  <LedgerTh className="text-right">Residual</LedgerTh>
                </tr>
              </thead>
              <tbody>
                {depreciacao.map((b) => (
                  <LedgerTr key={b.id}>
                    <LedgerTd className="max-w-48"><span className="block truncate">{b.nome}</span></LedgerTd>
                    <LedgerTd className="text-right tabular-nums">{b.valor.toLocaleString("pt-AO")}</LedgerTd>
                    <LedgerTd className="text-right tabular-nums whitespace-nowrap">{b.anos.toFixed(1)} a</LedgerTd>
                    <LedgerTd className="text-right tabular-nums text-muted-foreground">{Math.round(b.acumulada).toLocaleString("pt-AO")}</LedgerTd>
                    <LedgerTd className="text-right tabular-nums font-medium">{Math.round(b.residual).toLocaleString("pt-AO")}</LedgerTd>
                  </LedgerTr>
                ))}
              </tbody>
            </LedgerTable>
          </div>
        )}
      </Modal>
    </div>
  );
}
