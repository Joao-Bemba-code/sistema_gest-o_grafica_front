"use client";

import { useMemo, useState } from "react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui/Button";
import Icon from "@/components/Icon";
import { formatKz, toNum } from "@/lib/estoque";
import { gerarFichaIndividualPatrimonioPDF } from "@/lib/patrimonioPdf";

// Estilo da ficha em papel (P&B, igual ao modelo PAT-FIC-001).
const thFicha = "border border-black bg-[#ececec] px-2 py-1 text-left text-[11px] font-bold text-black align-middle";
const tdFicha = "border border-black px-2 py-1 align-middle text-[11px] text-black";
const fichaSelect = "border border-black bg-white px-1.5 py-0.5 text-[11px] text-black outline-none";

const CATEGORIAS_MODELO = [
  { id: "maquinas", label: "Máquinas/Produção" },
  { id: "informatica", label: "Informática/TI" },
  { id: "mobiliario", label: "Mobiliário" },
  { id: "ferramentas", label: "Ferramentas" },
  { id: "outro", label: "Outro" },
];

const ESTADOS_MODELO = [
  { id: "novo", label: "Novo" },
  { id: "bom", label: "Bom" },
  { id: "desgaste", label: "Operacional c/ Desgaste" },
  { id: "manutencao", label: "Em Manutenção" },
  { id: "baixa", label: "Inoperante/Baixa" },
];

function dataCurta(v) {
  if (!v) return "____/____/20____";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "____/____/20____" : d.toLocaleDateString("pt-AO");
}

// Categoria do bem no KAMGEST -> caixa do modelo PAT-FIC-001.
export function categoriaModelo(categoria) {
  const c = String(categoria || "").toLowerCase();
  if (c.includes("maquin") || c.includes("industrial") || c.includes("produç") || c.includes("produ")) return "maquinas";
  if (c.includes("inform") || c.includes("comunica") || c.includes("intang")) return "informatica";
  if (c.includes("mobili")) return "mobiliario";
  if (c.includes("ferramenta")) return "ferramentas";
  return "outro";
}

// Estado do bem no KAMGEST -> caixa do modelo PAT-FIC-001.
export function estadoModelo(estado) {
  if (estado === "manutencao") return "manutencao";
  if (estado === "avariado" || estado === "abate") return "baixa";
  return "bom";
}

function Caixas({ opcoes, selecionado }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 py-0.5">
      {opcoes.map((o) => (
        <span key={o.id} className="inline-flex items-center gap-1.5 text-[11px] whitespace-nowrap">
          <span className="inline-flex h-3.5 w-3.5 items-center justify-center border border-black text-[9px] font-bold leading-none">
            {selecionado === o.id ? "X" : ""}
          </span>
          {o.label}
        </span>
      ))}
    </div>
  );
}

function Barra({ numero, texto }) {
  return (
    <div className="mt-3 bg-[#111111] text-white px-2.5 py-1 text-[11px] font-bold tracking-wide">
      {numero}. {texto}
    </div>
  );
}

// Ficha Individual de Inventário Patrimonial (PAT-FIC-001): registo técnico,
// contabilístico e de localização por ativo, com a organização e as cores do
// modelo em papel.
export default function FichaIndividualPatrimonioModal({ open, onClose, bens = [], org = {}, bemInicial = null }) {
  const lista = useMemo(
    () => [...bens].sort((a, b) => String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt")),
    [bens]
  );
  const [bemId, setBemId] = useState(() => {
    if (bemInicial?.id != null) return String(bemInicial.id);
    return lista[0]?.id != null ? String(lista[0].id) : "";
  });
  const bem = lista.find((b) => String(b.id) === String(bemId)) || lista[0] || null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ficha Individual de Inventário Patrimonial"
      description="PAT-FIC-001 · Registo técnico, contabilístico e de localização por ativo."
      icon="assignment"
      size="full"
      centralizado
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
          <Button disabled={!bem} onClick={() => bem && gerarFichaIndividualPatrimonioPDF(bem, org)}>
            <Icon name="print" className="text-lg" /> Imprimir (PDF)
          </Button>
        </>
      }
    >
      <div className="bg-white text-black text-[11px] leading-snug mx-auto max-w-4xl" style={{ colorScheme: "light" }}>
        {/* Cabeçalho do modelo */}
        <div className="flex items-stretch border border-black">
          <div className="flex-1 px-3 py-2">
            <p className="text-lg font-extrabold tracking-tight leading-tight">FICHA INDIVIDUAL DE INVENTÁRIO PATRIMONIAL</p>
            <p className="text-[11px] text-neutral-600">Registo técnico, contabilístico e de localização por ativo</p>
          </div>
          <div className="w-72 shrink-0 border-l border-black px-3 py-2 text-[11px] leading-snug">
            <p><b>Código:</b> PAT-FIC-001</p>
            <p className="mt-1 flex items-center gap-1.5">
              <b>Cód. Ativo:</b>
              <select
                value={bem ? String(bem.id) : ""}
                onChange={(e) => setBemId(e.target.value)}
                className={`${fichaSelect} max-w-[10rem]`}
                aria-label="Escolher o bem"
              >
                {lista.length === 0 && <option value="">Sem bens registados</option>}
                {lista.map((b) => (
                  <option key={b.id} value={b.id}>{b.codigo || `BEM-${b.id}`} · {b.nome}</option>
                ))}
              </select>
            </p>
            <p className="mt-1 font-bold">{bem ? (bem.codigo || `PAT-${bem.id}`) : "PAT-______"}</p>
          </div>
        </div>

        {/* 1. Identificação e especificações técnicas */}
        <Barra numero="1" texto="IDENTIFICAÇÃO E ESPECIFICAÇÕES TÉCNICAS" />
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr>
              <th className={`${thFicha} w-[22%]`}>Descrição do Bem:</th>
              <td className={tdFicha} colSpan={3}>{bem?.nome || ""}</td>
            </tr>
            <tr>
              <th className={thFicha}>Categoria:</th>
              <td className={tdFicha} colSpan={3}>
                <Caixas opcoes={CATEGORIAS_MODELO} selecionado={bem ? categoriaModelo(bem.categoria) : ""} />
              </td>
            </tr>
            <tr>
              <th className={thFicha}>Marca:</th>
              <td className={`${tdFicha} w-[28%]`}>{bem?.marca || ""}</td>
              <th className={`${thFicha} w-[22%]`}>Modelo:</th>
              <td className={tdFicha}>{bem?.modelo || ""}</td>
            </tr>
            <tr>
              <th className={thFicha}>Nº de Série:</th>
              <td className={tdFicha}>{bem?.numero_serie || ""}</td>
              <th className={thFicha}>Ano Fabrico:</th>
              <td className={tdFicha}>{bem?.ano_fabrico ? String(bem.ano_fabrico) : ""}</td>
            </tr>
          </tbody>
        </table>

        {/* 2. Dados de aquisição e garantia */}
        <Barra numero="2" texto="DADOS DE AQUISIÇÃO E GARANTIA" />
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr>
              <th className={`${thFicha} w-[22%]`}>Fornecedor:</th>
              <td className={`${tdFicha} w-[46%]`}>{bem?.fornecedor || ""}</td>
              <th className={`${thFicha} w-[14%]`}>Nº Fatura:</th>
              <td className={tdFicha} />
            </tr>
            <tr>
              <th className={thFicha}>Data Aquisição:</th>
              <td className={tdFicha}>{dataCurta(bem?.data_aquisicao)}</td>
              <th className={thFicha}>Valor Aquisição:</th>
              <td className={`${tdFicha} text-right tabular-nums pr-2 font-semibold`}>
                {bem && toNum(bem.valor_aquisicao) > 0 ? formatKz(toNum(bem.valor_aquisicao)) : ""}
              </td>
            </tr>
            <tr>
              <th className={thFicha}>Garantia Até:</th>
              <td className={tdFicha}>{dataCurta(bem?.garantia_ate)}</td>
              <th className={thFicha}>Ref. OC:</th>
              <td className={tdFicha}>{bem?.referencia_oc || ""}</td>
            </tr>
          </tbody>
        </table>

        {/* 3. Alocação e estado de conservação */}
        <Barra numero="3" texto="ALOCAÇÃO E ESTADO DE CONSERVAÇÃO" />
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr>
              <th className={`${thFicha} w-[22%]`}>Unidade / Setor:</th>
              <td className={`${tdFicha} w-[42%]`}>{bem?.unidade_setor || ""}</td>
              <th className={`${thFicha} w-[14%]`}>Responsável:</th>
              <td className={tdFicha}>{bem?.responsavel_guarda || ""}</td>
            </tr>
            <tr>
              <th className={thFicha}>Propriedade:</th>
              <td className={tdFicha}>{bem?.propriedade === "terceiro" ? "Bem de terceiro" : bem?.propriedade === "estado" ? "Bem do Estado" : "Bem próprio da empresa"}</td>
              <th className={thFicha}>Proprietário:</th>
              <td className={tdFicha}>{bem?.proprietario || ""}</td>
            </tr>
            <tr>
              <th className={thFicha}>Posse / Onde está:</th>
              <td className={tdFicha}>
                {bem?.posse === "colaborador" ? "Com colaborador" : bem?.posse === "terceiro" ? "Com terceiro" : "Na empresa"}
              </td>
              <th className={thFicha}>Localização:</th>
              <td className={tdFicha}>{bem?.localizacao || ""}</td>
            </tr>
            <tr>
              <th className={thFicha}>Estado Atual:</th>
              <td className={tdFicha} colSpan={3}>
                <Caixas opcoes={ESTADOS_MODELO} selecionado={bem ? estadoModelo(bem.estado) : ""} />
              </td>
            </tr>
            <tr>
              <th className={thFicha}>Observações:</th>
              <td className={tdFicha} colSpan={3}>
                <span className="whitespace-pre-wrap">{bem?.observacoes || ""}</span>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Assinaturas do modelo */}
        <div className="flex gap-2 mt-3">
          {["Controlo Patrimonial (Conferência)", "Responsável pelo Setor / Utilizador"].map((rotulo) => (
            <div key={rotulo} className="flex-1 border border-black px-2 pt-6 pb-1.5 text-center text-[10px]">
              <div className="border-t border-black mb-1" />
              {rotulo}
            </div>
          ))}
        </div>

        <p className="mt-2 text-[10px] text-neutral-600">
          Nº Fatura não é guardado no KAMGEST; fica em branco para preencher na ficha em papel.
          Estado: &quot;Em uso&quot; marca Bom; &quot;Em manutenção&quot; marca Em Manutenção; &quot;Avariado&quot;/&quot;Abatido&quot; marca Inoperante/Baixa.
        </p>
      </div>
    </Modal>
  );
}
