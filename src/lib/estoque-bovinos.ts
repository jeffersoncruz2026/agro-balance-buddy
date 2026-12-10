import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { categoriaDepreciavel, type EstoqueLinha, type Regime } from "./parseEstoqueBovinos";

export const GRUPOS_PASTO = ["MACHO", "FEMEA", "MATRIZES"] as const;
export type GrupoPasto = typeof GRUPOS_PASTO[number];
export const nomeGrupoPasto = (grupo: GrupoPasto) => grupo === "MACHO" ? "Machos" : grupo === "FEMEA" ? "Fêmeas" : "Matrizes e Reprodutores";
export function grupoDoPasto(linha: EstoqueLinha): GrupoPasto | null {
  if (linha.regime !== "PASTO") return null;
  if (linha.sexo) return linha.sexo;
  return categoriaDepreciavel(linha.categoria) ? "MATRIZES" : null;
}
export function filtrarGrupoPasto(linhas: EstoqueLinha[], grupo: GrupoPasto | "TODOS") {
  return linhas.filter(l => grupo === "TODOS" || l.regime !== "PASTO" || grupoDoPasto(l) === grupo);
}

export const REGIMES: Regime[] = ["PASTO", "CONFINAMENTO"];
export const nomeRegime = (regime: Regime) => regime === "PASTO" ? "Pasto" : "Confinamento";
export const moedaEstoque = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const quantidadeEstoque = (valor: number) => valor.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
export function mesEstoque(competencia: string, curto = false) {
  const data = new Date(`${competencia}T12:00:00`);
  const mes = data.toLocaleDateString("pt-BR", { month: curto ? "short" : "long" }).replace(".", "");
  return `${mes.charAt(0).toUpperCase()}${mes.slice(1)}/${data.getFullYear()}`;
}
export function mesAnteriorEstoque(competencia: string) {
  const [ano, mes] = competencia.split("-").map(Number);
  return `${mes === 1 ? ano - 1 : ano}-${String(mes === 1 ? 12 : mes - 1).padStart(2, "0")}-01`;
}
export function tituloCategoria(nome: string) {
  return nome.toLocaleLowerCase("pt-BR").replace(/(^|\s)(\p{L})/gu, (match) => match.toLocaleUpperCase("pt-BR"))
    .replace(/(?<=\s)(Até|De|A|Em|E|Anos?|Meses)(?=\s|$)/g, (match) => match.toLowerCase());
}
export function resumoEstoque(linhas: EstoqueLinha[]) {
  const quantidade = linhas.reduce((s, l) => s + l.quantidade, 0);
  const valor = Math.round(linhas.reduce((s, l) => s + l.valorContabil, 0) * 100) / 100;
  return { quantidade, valor, media: quantidade ? valor / quantidade : 0 };
}
/** Valor bruto, depreciação e valor líquido das categorias depreciáveis (matrizes, reprodutores e touros). */
export function depreciacaoEstoque(linhas: EstoqueLinha[]) {
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const quantidade = linhas.reduce((s, l) => s + l.quantidade, 0);
  const liquido = r2(linhas.reduce((s, l) => s + l.valorContabil, 0));
  const acumulada = r2(linhas.reduce((s, l) => s + l.depreciacaoAcumulada, 0));
  const mes = r2(linhas.reduce((s, l) => s + l.depreciacaoMes, 0));
  const bruto = r2(liquido + acumulada);
  const porCabeca = (v: number) => quantidade ? r2(v / quantidade) : 0;
  return { quantidade, bruto, acumulada, mes, liquido, brutoCabeca: porCabeca(bruto), acumuladaCabeca: porCabeca(acumulada), liquidoCabeca: porCabeca(liquido) };
}
export function variacaoEstoque(atual: number, anterior: number) {
  return anterior ? (atual - anterior) / Math.abs(anterior) * 100 : null;
}
export function mesesEstoque(linhas: EstoqueLinha[]) {
  return [...new Set(linhas.map(l => l.competencia))].sort().reverse();
}
export function prepararImportacaoEstoque(linhas: EstoqueLinha[]) {
  return linhas.map(l => ({ competencia: l.competencia, regime: l.regime, categoria: l.categoria,
    codigo_conta: l.codigoConta, sexo: l.sexo, ordem: l.ordem, quantidade: l.quantidade,
    valor_por_cabeca: l.valorPorCabeca, valor_contabil: l.valorContabil,
    depreciacao_acumulada: l.depreciacaoAcumulada, depreciacao_mes: l.depreciacaoMes }));
}
export const estoqueQueryOptions = () => queryOptions({
  queryKey: ["estoque-bovinos"],
  queryFn: async (): Promise<EstoqueLinha[]> => {
    const linhas: EstoqueLinha[] = [];
    for (let inicio = 0; ; inicio += 1000) {
      const { data, error } = await supabase.from("estoque_bovinos")
        .select("competencia,regime,categoria,sexo,codigo_conta,ordem,quantidade,valor_por_cabeca,valor_contabil,depreciacao_acumulada,depreciacao_mes")
        .order("competencia", { ascending: false }).order("regime").order("ordem").order("categoria").range(inicio, inicio + 999);
      if (error) throw new Error("Não foi possível carregar o estoque. Tente novamente.");
      for (const l of data ?? []) linhas.push({ competencia: l.competencia, regime: l.regime as Regime,
        categoria: l.categoria, sexo: l.sexo === "MACHO" || l.sexo === "FEMEA" ? l.sexo : null, codigoConta: l.codigo_conta, ordem: l.ordem, quantidade: l.quantidade,
        valorPorCabeca: Number(l.valor_por_cabeca), valorContabil: Number(l.valor_contabil),
        depreciacaoAcumulada: Number(l.depreciacao_acumulada), depreciacaoMes: Number(l.depreciacao_mes) });
      if (!data || data.length < 1000) break;
    }
    return linhas;
  },
});
