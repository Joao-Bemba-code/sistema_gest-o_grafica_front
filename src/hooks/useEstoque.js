"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  listar,
  criar as criarMaterial,
  atualizar as atualizarMaterial,
  movimentar,
  converter,
  listarReservas,
  cancelarReserva,
  reservar,
  listarFormatos,
} from "@/services/materiais";
import { criar as criarMaquina, atualizar as atualizarMaquina, listar as listarMaquinas } from "@/services/maquinas";
import { listar as listarCategorias, criar as criarCategoria } from "@/services/categorias";
import { listar as listarFornecedores } from "@/services/fornecedores";
import { listar as listarClientes } from "@/services/clientes";
import { buscarOrganizacao } from "@/services/configuracoes";
import { getUsuario } from "@/services/auth";
import { useToast } from "@/components/Toast";
import { dadosBaixaStock } from "@/lib/requisicaoStock";
import { statusDe, toNum, especificacoesObjeto, ehEquipamento, moverEstoqueDe, tipoChaveDe, familiaChaveDe, tipoRecursoOptions } from "@/lib/estoque";

function chaveCategoria(texto) {
  return String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

// Grupos conhecidos são guardados pela chave; grupos escritos à mão mantêm o texto.
function tipoDeGrupo(texto) {
  const bruto = String(texto || "").trim();
  if (!bruto) return "materia_prima";
  const chave = tipoChaveDe(bruto);
  return tipoRecursoOptions.some((o) => o.valor === chave) ? chave : bruto;
}

// Quando o utilizador escreve uma categoria que ainda não existe no cadastro,
// regista-a com a família, subfamília e grupo indicados no formulário, para
// passar a aparecer nas sugestões e nos filtros como as restantes.
async function registarCategoriaNova(espec, categorias) {
  const nome = String(espec.categoria || "").trim();
  if (!nome) return false;
  const chave = chaveCategoria(nome);
  if (categorias.some((c) => chaveCategoria(c.nome) === chave)) return false;
  try {
    await criarCategoria({
      nome,
      familia: familiaChaveDe(espec.familia) || "papeis",
      subfamilia: String(espec.subfamilia || "").trim(),
      tipo: tipoDeGrupo(espec.grupo),
    });
    return true;
  } catch (err) {
    if (err.response?.status === 409) return false;
    throw err;
  }
}

const camposNumericos = [
  "gramagem", "largura", "altura", "percentual_quebra",
  "estoque_min", "estoque_max", "ponto_ressuprimento", "custo_unit", "lucro",
];

async function sincronizarMaquina(dados, id) {
  const esp = especificacoesObjeto(dados.especificacoes);
  const maquinaDados = {
    codigo: dados.codigo || "",
    nome_comum: dados.nome || "",
    nome_tecnico: dados.nome_tecnico || "",
    descricao: dados.descricao || "",
    categoria_id: dados.categoria_id || null,
    subfamilia: esp.subfamilia || "",
    fornecedor: dados.fornecedor || "",
    unidade: dados.unidade || "un",
    marca: esp.marca || "",
    modelo: esp.modelo || "",
    numero_serie: esp.numero_serie || "",
    localizacao: dados.localizacao || "",
    custo_unit: toNum(dados.custo_unit),
    estoque_min: toNum(dados.estoque_min),
    estoque_max: toNum(dados.estoque_max),
  };
  const maquinas = await listarMaquinas();
  const arr = Array.isArray(maquinas) ? maquinas : maquinas?.data || [];
  const reais = arr.filter((m) => !m.origem || m.origem !== "stock");
  const alvo =
    reais.find((m) => m.codigo && m.codigo === maquinaDados.codigo) ||
    reais.find((m) => m.nome_comum === maquinaDados.nome_comum);
  if (alvo) await atualizarMaquina(alvo.id, maquinaDados);
  else await criarMaquina({ ...maquinaDados, estado: "operacional" });
}

export default function useEstoque() {
  const { addToast } = useToast();
  const [materiais, setMateriais] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [org, setOrg] = useState({});
  const [formatos, setFormatos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const nomeUsuario = useMemo(() => getUsuario()?.nome || "", []);

  const carregar = useCallback(async function carregarDados(tentativa = 0) {
    setCarregando(true);
    const resultados = await Promise.allSettled([
      listar(),
      listarCategorias(),
      listarFornecedores(),
      listarClientes({ tipo: "cliente" }),
      listarFormatos(),
      buscarOrganizacao(),
    ]);
    const [m, c, f, cl, fm, o] = resultados;
    if (m.status === "rejected" && tentativa === 0) {
      return carregarDados(1);
    }
    const mats = m.status === "fulfilled" && Array.isArray(m.value) ? m.value : [];
    setMateriais(mats);
    const idsUsados = new Set(mats.map((x) => x.categoria_id).filter(Boolean));
    const nomesUsados = new Set();
    mats.forEach((x) => {
      const n = String(x.categoria?.nome || "").trim().toLowerCase();
      if (n) nomesUsados.add(n);
      const esp = especificacoesObjeto(x.especificacoes);
      const en = String(esp.categoria || "").trim().toLowerCase();
      if (en) nomesUsados.add(en);
    });
    setCategorias(
      c.status === "fulfilled" && Array.isArray(c.value)
        ? c.value.filter((cat) => cat.tipo !== "servico" && (idsUsados.has(cat.id) || nomesUsados.has(String(cat.nome || "").trim().toLowerCase())))
        : []
    );
    setFornecedores(f.status === "fulfilled" && Array.isArray(f.value) ? f.value : []);
    setClientes(cl.status === "fulfilled" && Array.isArray(cl.value) ? cl.value : []);
    setFormatos(fm.status === "fulfilled" && Array.isArray(fm.value) ? fm.value : []);
    setOrg(o.status === "fulfilled" ? o.value || {} : {});
    setErro(
      m.status === "rejected"
        ? m.reason?.response?.data?.erro || m.reason?.message || "Não foi possível obter os materiais do servidor."
        : null
    );
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === "visible") carregar();
    };
    window.addEventListener("focus", aoVoltar);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      window.removeEventListener("focus", aoVoltar);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [carregar]);

  const salvarMaterial = useCallback(async (dados, id) => {
    setCarregando(true);
    try {
      const dadosNum = { ...dados };
      delete dadosNum.categoria_id;
      camposNumericos.forEach((k) => {
        dadosNum[k] = Number(dados[k]) || 0;
      });
      const espec = especificacoesObjeto(dados.especificacoes);
      const pseudoCategoria = { familia: espec.familia || "", tipo: tipoChaveDe(espec.grupo) };
      if (dadosNum.mover_estoque === undefined) {
        dadosNum.mover_estoque = moverEstoqueDe(pseudoCategoria);
      }
      if (id) await atualizarMaterial(id, dadosNum);
      else await criarMaterial(dadosNum);
      let categoriaNova = false;
      try {
        categoriaNova = await registarCategoriaNova(espec, categorias);
      } catch (err) {
        addToast(err.response?.data?.erro || "Material guardado, mas a nova categoria não ficou registada", "warning");
      }
      if (ehEquipamento(pseudoCategoria)) {
        try {
          await sincronizarMaquina(dadosNum, id);
        } catch (err) {
          addToast(err.response?.data?.erro || "Material guardado, mas houve erro ao registar a máquina", "warning");
        }
      }
      await carregar();
      addToast(
        categoriaNova
          ? "Material guardado e nova categoria registada com sucesso"
          : id ? "Material atualizado com sucesso" : "Material cadastrado com sucesso",
        "success"
      );
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro na operação", "error");
      return false;
    } finally {
      setCarregando(false);
    }
  }, [addToast, carregar, categorias]);

  const registrarMovimentacao = useCallback(async ({ item, tipo, dados }) => {
    const qtd = Number(dados.quantidade);
    const isEntrada = tipo === "entrada";
    const motivos = { entrada: "Entrada manual", saida: "Saída manual", perda: `Perda — ${dados.motivo || ""}`, desperdicio: `Desperdício — ${dados.motivo || ""}` };
    // A API em produção não aceita saída sem contraparte: a requisição interna
    // usa "Consumo interno" e leva o destino no motivo, porque a base ainda não
    // tem colunas próprias para tipo_requisicao/destino.
    const interna = tipo === "saida" && dados.tipo_requisicao === "interna";
    const baixa = tipo === "saida" ? dadosBaixaStock(dados) : null;
    const payload = {
      material_id: item.id,
      tipo,
      quantidade: qtd,
      motivo: baixa ? baixa.motivo : motivos[tipo] || tipo,
      ...(isEntrada ? { fornecedor_nome: dados.fornecedor } : baixa ? { cliente_nome: baixa.cliente_nome } : {}),
      solicitado_por: dados.solicitado_por || undefined,
      permitido_por: dados.permitido_por || undefined,
      lote: dados.lote || undefined,
      validade: dados.validade || undefined,
      observacoes: (interna ? baixa.observacoes : dados.detalhes || dados.observacoes) || undefined,
    };
    const antes = materiais;
    setMateriais((prev) =>
      prev.map((m) => {
        if (m.id !== item.id) return m;
        const delta = isEntrada ? qtd : -qtd;
        const proximo = { ...m, quantidade: Math.max(0, toNum(m.quantidade) + delta), estoque_disponivel: Math.max(0, toNum(m.estoque_disponivel) + delta) };
        return { ...proximo, status: statusDe(proximo) };
      })
    );
    try {
      await movimentar(payload);
      await carregar();
      addToast("Movimentação registada com sucesso", "success");
      return true;
    } catch (err) {
      setMateriais(antes);
      addToast(err.response?.data?.erro || "Erro na operação", "error");
      return false;
    }
  }, [materiais, addToast, carregar]);

  const registrarTransferencia = useCallback(async ({ material_origem_id, quantidade, armazem_externo, responsavel, autorizado_por, data, observacoes }) => {
    const qtd = Number(quantidade);
    const antes = materiais;
    setMateriais((prev) =>
      prev.map((m) => {
        if (m.id === material_origem_id) {
          const proximo = { ...m, quantidade: Math.max(0, toNum(m.quantidade) - qtd), estoque_disponivel: Math.max(0, toNum(m.estoque_disponivel) - qtd) };
          return { ...proximo, status: statusDe(proximo) };
        }
        return m;
      })
    );
    try {
      await movimentar({
        material_id: material_origem_id,
        tipo: "saida",
        quantidade: qtd,
        motivo: `Transferência para armazém externo: ${armazem_externo}`,
        solicitado_por: responsavel,
        permitido_por: autorizado_por,
        observacoes: `Destino: ${armazem_externo}${data ? ` | Data: ${data}` : ""}${observacoes ? ` | ${observacoes}` : ""}`,
      });
      await carregar();
      addToast("Transferência para armazém externo registada", "success");
      return true;
    } catch (err) {
      setMateriais(antes);
      addToast(err.response?.data?.erro || "Erro na transferência", "error");
      return false;
    }
  }, [materiais, addToast, carregar]);

  const converterFormatos = useCallback(async (dados) => {
    try {
      return await converter(dados);
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao converter formatos", "error");
      return null;
    }
  }, [addToast]);

  const carregarReservas = useCallback(async (itemId) => {
    try {
      const r = await listarReservas();
      return Array.isArray(r) ? r.filter((x) => x.material_id === itemId) : [];
    } catch (err) {
      addToast("Erro ao carregar reservas", "error");
      return [];
    }
  }, [addToast]);

  const cancelarReservaDe = useCallback(async (reserva) => {
    try {
      await cancelarReserva(reserva.id);
      await carregar();
      addToast("Reserva cancelada", "success");
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao cancelar reserva", "error");
      return false;
    }
  }, [addToast, carregar]);

  const reservarMaterial = useCallback(async (dados) => {
    try {
      await reservar({ itens: [{ material_id: dados.material_id, quantidade: dados.quantidade, lote: dados.lote }] });
      await carregar();
      addToast("Material reservado com sucesso", "success");
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao reservar material", "error");
      return false;
    }
  }, [addToast, carregar]);

  // Acerto de inventário: a contagem física corrige o stock. Cada diferença
  // entra como entrada (contou mais) ou saída (contou menos), com o motivo
  // próprio para o extrato distinguir este acerto de uma venda ou compra.
  const ajustarInventario = useCallback(async (ajustes) => {
    const movimentos = [];
    for (const { material, quantidade } of ajustes) {
      if (!material || String(quantidade ?? "").trim() === "") continue;
      const contada = Number(quantidade);
      if (!Number.isFinite(contada)) continue;
      const sistema = toNum(material.quantidade);
      const diff = Number((contada - sistema).toFixed(4));
      if (diff === 0) continue;
      const unidade = material.unidade || "un";
      movimentos.push({
        material_id: material.id,
        tipo: diff > 0 ? "entrada" : "saida",
        quantidade: Math.abs(diff),
        motivo: "Inventário físico — acerto de contagem",
        observacoes: `Contagem física: ${contada} ${unidade} · Sistema: ${sistema} ${unidade}`,
      });
    }
    if (movimentos.length === 0) {
      addToast("A contagem não tem diferenças para guardar", "warning");
      return true;
    }
    try {
      for (const mov of movimentos) await movimentar(mov);
      await carregar();
      addToast(
        movimentos.length === 1
          ? "Inventário actualizado — 1 ajuste registado"
          : `Inventário actualizado — ${movimentos.length} ajustes registados`,
        "success"
      );
      return true;
    } catch (err) {
      addToast(err.response?.data?.erro || "Erro ao guardar a contagem do inventário", "error");
      await carregar();
      return false;
    }
  }, [addToast, carregar]);

  const alertas = useMemo(
    () => materiais.filter((i) => i.mover_estoque !== false && (i.status === "repor" || i.status === "esgotado")),
    [materiais]
  );

  const totais = useMemo(() => {
    return {
      itens: materiais.length,
      stock: materiais.reduce((s, i) => s + toNum(i.quantidade), 0),
      reservado: materiais.reduce((s, i) => s + toNum(i.estoque_reservado), 0),
      disponivel: materiais.reduce((s, i) => s + toNum(i.estoque_disponivel), 0),
    };
  }, [materiais]);

  return {
    materiais, categorias, fornecedores, clientes, org, formatos,
    carregando, erro, carregar, nomeUsuario, totais, alertas,
    salvarMaterial, registrarMovimentacao, registrarTransferencia, converterFormatos, ajustarInventario,
    carregarReservas, cancelarReservaDe, reservarMaterial,
  };
}
