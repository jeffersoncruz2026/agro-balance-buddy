// Regras e formatos compartilhados da guia Hedge (prévia de importação, tela e testes).

export type TipoCampo = "int" | "num" | "moeda" | "pct" | "data" | "mes" | "texto" | "bool";
export type Campo = { key: string; label: string; tipo: TipoCampo; opcoes?: readonly string[] };

type Num<K extends string> = { [P in K]: number | null };

export type BoiPosicao = { mes: string | null } & Num<
  "safra" | "animais_plan_recria" | "arrobas_plan_recria" | "animais_plan_compra" | "arrobas_plan_compra"
  | "animais_planejado" | "animais_abatidos" | "animais_em_aberto" | "arrobas_planejado" | "arrobas_abatidas"
  | "arrobas_em_aberto" | "arrobas_protegidas" | "preco_fixado_b3" | "preco_atual_b3" | "resultado"
  | "pct_travado" | "pct_em_aberto" | "resultado_abate" | "rolagem_1" | "rolagem_2" | "rolagem_3" | "mtm" | "resultado_total">;
export type BoiAbate = { data_abate: string | null; mes_referencia: string | null } & Num<
  "numero" | "animais" | "resultado_por_arroba" | "preco_realizado" | "preco_projetado" | "eficiencia">;
export type BoiEstrategia = { estrategia: string | null } & Num<"contratos" | "preco_trava" | "piso" | "piso_inferior" | "teto" | "gatilho" | "pct">;
export type BoiVencimento = { vencimento: string | null } & Num<"contratos" | "preco_medio">;
export type Agricola = { commodity: string | null; mes: string | null; finalizado: boolean | null; tipo: string | null; modelo: string | null } & Num<
  "safra" | "ordem" | "sacas_planejadas" | "sacas_protegidas" | "resultado_bolsa" | "preco_fixado_b3" | "preco_atual_b3"
  | "preco_final_basis_medio" | "preco_final_basis_atual" | "valor_projetado_saca" | "resultado_por_saca"
  | "bolsa_venda_fisico" | "valor_final_saca" | "pct_travado" | "pct_em_aberto">;
export type ResultadoMensal = { mes: string | null } & Num<"resultado_boi" | "resultado_milho" | "resultado_soja" | "resultado_total">;
export type FluxoRecursos = Num<"ano" | "resgate" | "envio" | "saldo">;

export type HedgeDados = {
  boi_posicao: BoiPosicao[]; boi_abates: BoiAbate[]; boi_estrategias: BoiEstrategia[]; boi_vencimentos: BoiVencimento[];
  agricola: Agricola[]; resultado_mensal: ResultadoMensal[]; fluxo_recursos: FluxoRecursos[];
};
export type HedgeTotais = Num<"animais_planejados" | "animais_abatidos" | "arrobas_planejadas" | "arrobas_protegidas" | "resultado_total">;
export type HedgeExtracao = HedgeDados & { competencia: string | null; totais: HedgeTotais };
export type TabelaHedge = keyof HedgeDados;

const c = (key: string, label: string, tipo: TipoCampo, opcoes?: readonly string[]): Campo => opcoes ? { key, label, tipo, opcoes } : { key, label, tipo };

export const TABELAS_HEDGE: Record<TabelaHedge, { titulo: string; campos: Campo[] }> = {
  boi_posicao: { titulo: "Pecuária · posição por mês", campos: [
    c("safra", "Safra", "int"), c("mes", "Mês", "mes"),
    c("animais_plan_recria", "Animais recria/TIP", "int"), c("arrobas_plan_recria", "@ recria/TIP", "num"),
    c("animais_plan_compra", "Animais compra", "int"), c("arrobas_plan_compra", "@ compra", "num"),
    c("animais_planejado", "Animais planejado", "int"), c("animais_abatidos", "Animais abatidos", "int"), c("animais_em_aberto", "Animais em aberto", "int"),
    c("arrobas_planejado", "@ planejado", "num"), c("arrobas_abatidas", "@ abatidas", "num"), c("arrobas_em_aberto", "@ em aberto", "num"), c("arrobas_protegidas", "@ protegidas", "num"),
    c("preco_fixado_b3", "Preço fixado B3", "moeda"), c("preco_atual_b3", "Preço atual B3", "moeda"), c("resultado", "Resultado", "moeda"),
    c("pct_travado", "% travado", "pct"), c("pct_em_aberto", "% em aberto", "pct"),
    c("resultado_abate", "Abate", "moeda"), c("rolagem_1", "Rolagem 1", "moeda"), c("rolagem_2", "Rolagem 2", "moeda"), c("rolagem_3", "Rolagem 3", "moeda"),
    c("mtm", "Extrato MTM", "moeda"), c("resultado_total", "Total", "moeda"),
  ] },
  boi_abates: { titulo: "Pecuária · abates", campos: [
    c("numero", "#", "int"), c("data_abate", "Data do abate", "data"), c("mes_referencia", "Mês da tabela", "mes"), c("animais", "Animais", "int"),
    c("resultado_por_arroba", "Resultado R$/@", "moeda"), c("preco_realizado", "Preço realizado", "moeda"), c("preco_projetado", "Preço projetado", "moeda"), c("eficiencia", "Eficiência", "pct"),
  ] },
  boi_estrategias: { titulo: "Pecuária · estratégias", campos: [
    c("estrategia", "Estratégia", "texto"), c("contratos", "Contratos", "int"), c("preco_trava", "Preço trava", "moeda"), c("piso", "Piso", "moeda"),
    c("piso_inferior", "Piso inferior", "moeda"), c("teto", "Teto", "moeda"), c("gatilho", "Gatilho", "moeda"), c("pct", "% da estratégia", "pct"),
  ] },
  boi_vencimentos: { titulo: "Pecuária · vencimentos", campos: [c("vencimento", "Vencimento", "mes"), c("contratos", "Contratos", "int"), c("preco_medio", "Preço médio", "moeda")] },
  agricola: { titulo: "Agricultura · Soja e Milho", campos: [
    c("commodity", "Commodity", "texto", ["SOJA", "MILHO"]), c("safra", "Safra", "int"), c("mes", "Mês", "mes"), c("finalizado", "Finalizado", "bool"),
    c("tipo", "Linha", "texto", ["OPERACAO", "SUBTOTAL", "TOTAL"]), c("ordem", "Ordem", "int"),
    c("sacas_planejadas", "Sacas planejadas", "num"), c("sacas_protegidas", "Sacas protegidas", "num"), c("modelo", "Modelo", "texto"),
    c("resultado_bolsa", "Resultado bolsa", "moeda"), c("preco_fixado_b3", "Preço fixado B3", "moeda"), c("preco_atual_b3", "Preço atual B3", "moeda"),
    c("preco_final_basis_medio", "Preço final basis médio", "moeda"), c("preco_final_basis_atual", "Preço final basis atual", "moeda"),
    c("valor_projetado_saca", "Valor projetado/sc", "moeda"), c("resultado_por_saca", "Resultado/sc", "moeda"),
    c("bolsa_venda_fisico", "Venda físico", "moeda"), c("valor_final_saca", "Valor final/sc", "moeda"),
    c("pct_travado", "% travado", "pct"), c("pct_em_aberto", "% em aberto", "pct"),
  ] },
  resultado_mensal: { titulo: "Conta · resultado mensal", campos: [
    c("mes", "Mês", "mes"), c("resultado_boi", "Boi", "moeda"), c("resultado_milho", "Milho", "moeda"), c("resultado_soja", "Soja", "moeda"), c("resultado_total", "Total", "moeda"),
  ] },
  fluxo_recursos: { titulo: "Conta · fluxo de recursos", campos: [c("ano", "Ano", "int"), c("resgate", "Resgate", "moeda"), c("envio", "Envio", "moeda"), c("saldo", "Saldo", "moeda")] },
};
export const ORDEM_TABELAS = Object.keys(TABELAS_HEDGE) as TabelaHedge[];
export const hedgeVazio = (): HedgeDados => ({ boi_posicao: [], boi_abates: [], boi_estrategias: [], boi_vencimentos: [], agricola: [], resultado_mensal: [], fluxo_recursos: [] });

// ---------- Formatação ----------
const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_LONGOS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
export function mesHedge(iso: string | null | undefined, longo = false) {
  if (!iso) return "—";
  const [a, m] = iso.split("-");
  const i = Number(m) - 1;
  if (!a || !(i >= 0 && i < 12)) return "—";
  return longo ? `${MESES_LONGOS[i]}/${a}` : `${MESES_CURTOS[i]}/${a.slice(2)}`;
}
export function dataHedge(iso: string | null | undefined) {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-");
  return a && m && d ? `${d}/${m}/${a}` : "—";
}
const fmt = (v: number, min: number, max: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: min, maximumFractionDigits: max });
export const moedaHedge = (v: number | null | undefined) => v == null ? "—" : `${v < 0 ? "-" : ""}R$ ${fmt(Math.abs(v), 2, 2)}`;
export const inteiroHedge = (v: number | null | undefined) => v == null ? "—" : fmt(v, 0, 0);
export const arrobasHedge = (v: number | null | undefined) => v == null ? "—" : `${fmt(v, 0, 0)} @`;
export const sacasHedge = (v: number | null | undefined) => v == null ? "—" : `${fmt(v, 0, 0)} sc`;
export const pctHedge = (v: number | null | undefined) => v == null ? "—" : `${fmt(v, 1, 1)}%`;
export const corValor = (v: number | null | undefined) => v == null || v === 0 ? "" : v < 0 ? "text-negative" : "text-positive";

/** Converte texto no padrão brasileiro ("-R$ 26.571,05", "85,28%", "232.650 @", "R$ -") em número. */
export function numeroBR(texto: string): number | null {
  const t = texto.replace(/\s/g, "");
  if (!t) return null;
  const negativo = /^[-–(]|-R\$|R\$-\d/.test(t);
  const limpo = t.replace(/[^\d.,]/g, "");
  if (!limpo) return /R\$|-/.test(t) ? 0 : null;
  const normal = limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(limpo) ? limpo.replace(/\./g, "") : limpo;
  const n = Number(normal);
  return Number.isFinite(n) ? (negativo ? -n : n) : null;
}
const NOMES_MES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** Sugere a competência (YYYY-MM-01) a partir de textos como "Relatório Estratégico - Novembro 2026.pdf". */
export function competenciaDoNome(nome: string): string | null {
  const t = nome.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const ano = /(20\d{2})/.exec(t)?.[1];
  const i = NOMES_MES.findIndex(m => t.includes(m));
  if (!ano || i < 0) return null;
  return `${ano}-${String(i + 1).padStart(2, "0")}-01`;
}

// ---------- Cálculos ----------
const soma = <T,>(linhas: T[], f: (l: T) => number | null | undefined) => linhas.reduce((s, l) => s + (f(l) ?? 0), 0);
function ponderada<T>(linhas: T[], valor: (l: T) => number | null, peso: (l: T) => number | null): number | null {
  let num = 0, den = 0;
  for (const l of linhas) { const v = valor(l), p = peso(l); if (v != null && p != null && p > 0) { num += v * p; den += p; } }
  return den ? num / den : null;
}
const razao = (a: number, b: number) => b ? a / b * 100 : null;

export function safraPrincipal(d: HedgeDados): number | null {
  const safras = d.boi_posicao.map(l => l.safra).filter((s): s is number => s != null);
  return safras.length ? Math.min(...safras) : null;
}
export const posicaoDaSafra = (d: HedgeDados, safra: number | null) =>
  d.boi_posicao.filter(l => l.safra === safra).sort((a, b) => (a.mes ?? "").localeCompare(b.mes ?? ""));

export type ResumoAbates = { abates: number; animais: number; realizado: number | null; projetado: number | null; eficiencia: number | null; pctEficientes: number | null };
/** Resumo dos abates com médias ponderadas pelo número de animais. */
export function resumoAbates(abates: BoiAbate[]): ResumoAbates {
  const peso = (a: BoiAbate) => a.animais;
  return {
    abates: abates.length, animais: soma(abates, peso),
    realizado: ponderada(abates, a => a.preco_realizado, peso), projetado: ponderada(abates, a => a.preco_projetado, peso),
    eficiencia: ponderada(abates, a => a.eficiencia, peso),
    pctEficientes: abates.length ? abates.filter(a => (a.eficiencia ?? 0) >= 100).length / abates.length * 100 : null,
  };
}

export type IndicadoresHedge = ReturnType<typeof indicadoresHedge>;
export function indicadoresHedge(d: HedgeDados, competencia: string) {
  const pos = posicaoDaSafra(d, safraPrincipal(d));
  const boi = soma(d.resultado_mensal, l => l.resultado_boi), milho = soma(d.resultado_mensal, l => l.resultado_milho), soja = soma(d.resultado_mensal, l => l.resultado_soja);
  const protegidas = soma(pos, l => l.arrobas_protegidas), emAberto = soma(pos, l => l.arrobas_em_aberto);
  const fixado = ponderada(pos, l => l.preco_fixado_b3, l => l.arrobas_protegidas);
  const atual = ponderada(pos.filter(l => l.preco_fixado_b3 != null), l => l.preco_atual_b3, l => l.arrobas_protegidas);
  const cobertura = razao(protegidas, emAberto);
  const proximo = d.boi_posicao.filter(l => l.preco_atual_b3 != null && (l.mes ?? "") >= competencia).sort((a, b) => (a.mes ?? "").localeCompare(b.mes ?? ""))[0];
  return {
    resultadoTotal: boi + milho + soja, resultadoBoi: boi, resultadoMilho: milho, resultadoSoja: soja,
    // MTM dos meses que ainda não tiveram abate.
    mtmAberto: soma(d.boi_posicao.filter(l => !((l.animais_abatidos ?? 0) > 0)), l => l.mtm),
    resultadoAberto: soma(pos, l => l.resultado),
    animaisPlanejados: soma(pos, l => l.animais_planejado), animaisAbatidos: soma(pos, l => l.animais_abatidos),
    arrobasPlanejadas: soma(pos, l => l.arrobas_planejado), arrobasAbatidas: soma(pos, l => l.arrobas_abatidas),
    execucaoAnimais: razao(soma(pos, l => l.animais_abatidos), soma(pos, l => l.animais_planejado)),
    execucaoArrobas: razao(soma(pos, l => l.arrobas_abatidas), soma(pos, l => l.arrobas_planejado)),
    arrobasProtegidas: protegidas, arrobasEmAberto: emAberto, cobertura,
    situacaoCobertura: cobertura == null ? null : cobertura > 100 ? "Sobre-hedge" as const : cobertura < 100 ? "Exposição" as const : "Cobertura total" as const,
    precoFixado: fixado, precoAtual: atual, diferencaPreco: fixado != null && atual != null ? fixado - atual : null,
    precoProximoVencimento: proximo?.preco_atual_b3 ?? null, mesProximoVencimento: proximo?.mes ?? null,
    abatesDoMes: resumoAbates(d.boi_abates.filter(a => a.mes_referencia === competencia)),
  };
}

/** Sensibilidade de um hedge de venda: ganha quando o preço cai. Por mês: (preço fixado − preço simulado) × arrobas protegidas. */
export function sensibilidadeHedge(pos: BoiPosicao[], precoSimulado: number | null) {
  const meses = pos.filter(l => (l.arrobas_protegidas ?? 0) > 0 && l.preco_fixado_b3 != null).map(l => {
    const arrobas = l.arrobas_protegidas ?? 0, fixado = l.preco_fixado_b3 ?? 0;
    const atual = l.preco_atual_b3 == null ? null : (fixado - l.preco_atual_b3) * arrobas;
    const simulado = precoSimulado == null ? null : (fixado - precoSimulado) * arrobas;
    return { mes: l.mes, arrobas, fixado, precoAtual: l.preco_atual_b3, resultadoAtual: atual, resultadoSimulado: simulado };
  });
  const arrobas = soma(meses, m => m.arrobas);
  return { meses, arrobas, porReal: -arrobas, porDezReais: -arrobas * 10,
    resultadoAtual: soma(meses, m => m.resultadoAtual), resultadoSimulado: precoSimulado == null ? null : soma(meses, m => m.resultadoSimulado) };
}

/** Resultado acumulado por commodity: boi pela posição em aberto de todas as safras; grãos pelo total das posições não finalizadas. */
export function acumuladoPorCommodity(d: HedgeDados) {
  const boi = soma(d.boi_posicao, l => l.resultado);
  const graos = (commodity: string) => soma(blocosAgricolas(d).filter(b => b.commodity === commodity && !b.finalizado), b => b.resultadoBolsa);
  const soja = graos("SOJA"), milho = graos("MILHO");
  return { boi, soja, milho, pecuaria: boi, agricultura: soja + milho };
}

export type BlocoAgricola = ReturnType<typeof blocosAgricolas>[number];
/** Agrupa a agricultura por commodity, safra e situação; os cartões usam a linha Total do relatório quando ela existe. */
export function blocosAgricolas(d: HedgeDados) {
  const chaves = [...new Set(d.agricola.map(l => `${l.commodity}|${l.safra}|${l.finalizado ? 1 : 0}`))];
  return chaves.map(chave => {
    const [commodity = "", safra = "", fin = "0"] = chave.split("|");
    const linhas = d.agricola.filter(l => `${l.commodity}|${l.safra}|${l.finalizado ? 1 : 0}` === chave).sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
    const total = linhas.find(l => l.tipo === "TOTAL");
    const ops = linhas.filter(l => l.tipo === "OPERACAO");
    const planejadas = total?.sacas_planejadas ?? soma(ops, l => l.sacas_planejadas);
    const protegidas = total?.sacas_protegidas ?? soma(ops, l => l.sacas_protegidas);
    return {
      commodity, safra: Number(safra), finalizado: fin === "1", linhas: linhas.filter(l => l.tipo !== "TOTAL"), total,
      sacasPlanejadas: planejadas, sacasProtegidas: protegidas,
      pctTravado: total?.pct_travado ?? razao(protegidas, planejadas),
      resultadoBolsa: total?.resultado_bolsa ?? soma(ops, l => l.resultado_bolsa),
      precoFinal: total?.preco_final_basis_medio ?? ponderada(ops, l => l.preco_final_basis_medio, l => l.sacas_protegidas),
    };
  }).sort((a, b) => b.commodity.localeCompare(a.commodity) || a.safra - b.safra || Number(a.finalizado) - Number(b.finalizado));
}

export function fluxoAcumulado(d: HedgeDados) {
  let acumulado = 0;
  return d.fluxo_recursos.slice().sort((a, b) => (a.ano ?? 0) - (b.ano ?? 0)).map(l => {
    const saldo = l.saldo ?? (l.resgate ?? 0) + (l.envio ?? 0);
    acumulado += saldo;
    return { ano: l.ano, resgate: l.resgate ?? 0, envio: l.envio ?? 0, saldo, acumulado };
  });
}

// ---------- Checagens da prévia ----------
export type Checagem = { titulo: string; ok: boolean; detalhe: string };
const igual = (a: number, b: number, tolerancia: number) => Math.abs(a - b) <= tolerancia;
export function checagensHedge(e: HedgeExtracao): Checagem[] {
  const pos = posicaoDaSafra(e, safraPrincipal(e));
  const t = e.totais;
  const comparar = (titulo: string, calculado: number, informado: number | null, f: (v: number) => string, tol: number): Checagem =>
    informado == null ? { titulo, ok: false, detalhe: `Soma ${f(calculado)} · total do relatório não encontrado` }
      : { titulo, ok: igual(calculado, informado, tol), detalhe: `Soma ${f(calculado)} · relatório ${f(informado)}` };
  const abatidos = soma(pos, l => l.animais_abatidos), abates = soma(e.boi_abates, a => a.animais);
  const rolagens = pos.filter(l => l.resultado_total != null || l.resultado_abate != null || l.rolagem_1 != null || l.mtm != null);
  const divergentes = rolagens.filter(l => !igual((l.resultado_abate ?? 0) + (l.rolagem_1 ?? 0) + (l.rolagem_2 ?? 0) + (l.rolagem_3 ?? 0) + (l.mtm ?? 0), l.resultado_total ?? 0, 0.05));
  const meses = soma(e.resultado_mensal, l => l.resultado_total);
  const partes = soma(e.resultado_mensal, l => (l.resultado_boi ?? 0) + (l.resultado_milho ?? 0) + (l.resultado_soja ?? 0));
  return [
    comparar("Animais planejados por mês = total do relatório", soma(pos, l => l.animais_planejado), t.animais_planejados, inteiroHedge, 0),
    comparar("Animais abatidos por mês = total do relatório", abatidos, t.animais_abatidos, inteiroHedge, 0),
    { titulo: "Animais abatidos por mês = soma dos abates individuais", ok: abatidos === abates && abates > 0, detalhe: `Por mês ${inteiroHedge(abatidos)} · abates ${inteiroHedge(abates)}` },
    comparar("Arrobas protegidas por mês = total do relatório", soma(pos, l => l.arrobas_protegidas), t.arrobas_protegidas, arrobasHedge, 1),
    { titulo: "Total de cada linha de Rolagens + MTM = soma das colunas", ok: rolagens.length > 0 && !divergentes.length,
      detalhe: !rolagens.length ? "Nenhuma linha de rolagens encontrada" : divergentes.length ? `Divergência em ${divergentes.map(l => mesHedge(l.mes)).join(", ")}` : `${rolagens.length} meses conferidos` },
    { titulo: "Resultado total (Boi + Milho + Soja) = soma dos meses", ok: e.resultado_mensal.length > 0 && igual(meses, partes, 0.05) && (t.resultado_total == null || igual(meses, t.resultado_total, 0.05)),
      detalhe: `Meses ${moedaHedge(meses)} · commodities ${moedaHedge(partes)}${t.resultado_total == null ? "" : ` · relatório ${moedaHedge(t.resultado_total)}`}` },
  ];
}

/** Mantém apenas as colunas gravadas no banco, descartando linhas sem as chaves obrigatórias. */
export function prepararImportacaoHedge(d: HedgeDados): HedgeDados {
  const limpar = <T extends object>(tabela: TabelaHedge, linhas: T[]) => linhas.map(l => {
    const r = l as Record<string, unknown>;
    return Object.fromEntries(TABELAS_HEDGE[tabela].campos.map(campo => [campo.key, r[campo.key] ?? null])) as T;
  });
  return {
    boi_posicao: limpar("boi_posicao", d.boi_posicao).filter(l => l.safra != null && l.mes),
    boi_abates: limpar("boi_abates", d.boi_abates).filter(l => l.data_abate && l.mes_referencia),
    boi_estrategias: limpar("boi_estrategias", d.boi_estrategias), boi_vencimentos: limpar("boi_vencimentos", d.boi_vencimentos),
    agricola: limpar("agricola", d.agricola).filter(l => l.commodity === "SOJA" || l.commodity === "MILHO"),
    resultado_mensal: limpar("resultado_mensal", d.resultado_mensal).filter(l => l.mes), fluxo_recursos: limpar("fluxo_recursos", d.fluxo_recursos).filter(l => l.ano != null),
  };
}
