import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fixture from "../test/fixtures/hedge-nov-2026.json" with { type: "json" };
import { acumuladoPorCommodity, blocosAgricolas, checagensHedge, competenciaDoNome, fluxoAcumulado, indicadoresHedge, numeroBR, posicaoDaSafra, prepararImportacaoHedge, resumoAbates, sensibilidadeHedge, type HedgeExtracao } from "./hedge";

// Leitura do "Relatório Estratégico - Novembro 2026.pdf"; os valores esperados vêm do pedido do usuário.
const e = fixture as HedgeExtracao;
const perto = (valor: number | null | undefined, esperado: number, casas: number) =>
  assert.ok(valor != null && Math.abs(valor - esperado) < 0.5 * 10 ** -casas, `${valor} deveria ser ${esperado}`);
const ind = indicadoresHedge(e, "2026-11-01");
const pos = posicaoDaSafra(e, 2026);
const soma = (f: (l: (typeof pos)[number]) => number | null) => pos.reduce((s, l) => s + (f(l) ?? 0), 0);

describe("números no padrão brasileiro", () => {
  test("converte moeda, negativos, traço e vazio", () => {
    assert.equal(numeroBR("1.234,56"), 1234.56);
    assert.equal(numeroBR("-R$ 26.571,05"), -26571.05);
    assert.equal(numeroBR("R$ -"), 0);
    assert.equal(numeroBR(""), null);
    assert.equal(numeroBR("232.650 @"), 232650);
    assert.equal(numeroBR("85,28%"), 85.28);
  });
  test("sugere a competência pelo nome do arquivo", () => {
    assert.equal(competenciaDoNome("Relatório Estratégico - Novembro 2026.pdf"), "2026-11-01");
    assert.equal(competenciaDoNome("hedge.pdf"), null);
  });
});

describe("conferência com o relatório de novembro/2026", () => {
  test("pecuária: planejado, abatido e arrobas", () => {
    assert.equal(ind.animaisPlanejados, 49558);
    assert.equal(ind.animaisAbatidos, 35225);
    assert.equal(ind.arrobasPlanejadas, 976505);
    assert.equal(ind.arrobasProtegidas, 232650);
  });
  test("posição em aberto: preço fixado médio, resultado e cobertura", () => {
    perto(ind.precoFixado, 374.67, 2);
    perto(ind.resultadoAberto, -19148475.66, 0);
    perto(ind.cobertura, 85.28, 2);
    assert.equal(ind.situacaoCobertura, "Exposição");
  });
  test("rolagens + MTM", () => {
    perto(soma(l => l.resultado_abate), -8166783.71, 1);
    perto(soma(l => l.rolagem_1), -7842431.94, 1);
    perto(soma(l => l.rolagem_2), -133426.01, 1);
    perto(ind.mtmAberto, -3005834, 1);
  });
  test("estratégia: 705 contratos em trava a R$ 396,25", () => {
    const trava = e.boi_estrategias.find(s => s.estrategia === "TRAVA");
    assert.equal(e.boi_estrategias.reduce((s, l) => s + (l.contratos ?? 0), 0), 705);
    assert.equal(trava?.contratos, 705);
    assert.equal(trava?.preco_trava, 396.25);
  });
  test("abates de novembro com médias ponderadas por animais", () => {
    assert.equal(ind.abatesDoMes.abates, 17);
    assert.equal(ind.abatesDoMes.animais, 5387);
    perto(ind.abatesDoMes.realizado, 375.78, 2);
    perto(ind.abatesDoMes.projetado, 386.37, 2);
    perto(ind.abatesDoMes.eficiencia, 97.3, 1);
  });
  test("agricultura por commodity e safra", () => {
    const bloco = (c: string, s: number) => blocosAgricolas(e).find(b => b.commodity === c && b.safra === s && !b.finalizado);
    const soja = bloco("SOJA", 2026);
    assert.deepEqual([soja?.sacasPlanejadas, soja?.sacasProtegidas, soja?.resultadoBolsa, soja?.precoFinal], [300000, 210000, 1619949.97, 118.85]);
    assert.equal(bloco("SOJA", 2027)?.resultadoBolsa, -1051414.35);
    assert.equal(bloco("MILHO", 2027)?.resultadoBolsa, -169718.67);
  });
  test("resultado mensal acumulado", () => {
    perto(ind.resultadoBoi, -10331160.21, 0);
    perto(ind.resultadoSoja, 1619949.97, 0);
    perto(ind.resultadoTotal, -8711210.24, 0);
  });
  test("fluxo de recursos", () => {
    const fluxo = fluxoAcumulado(e);
    perto(fluxo.reduce((s, l) => s + l.resgate, 0), -13538172.6, 1);
    perto(fluxo.reduce((s, l) => s + l.envio, 0), 20346329.72, 1);
    perto(fluxo.at(-1)?.acumulado, 6808157.12, 1);
  });
  test("todas as checagens automáticas passam", () => {
    assert.deepEqual(checagensHedge(e).filter(c => !c.ok), []);
  });
});

describe("regras de cálculo", () => {
  test("resultado dos meses selecionados soma só os meses marcados", () => {
    const meses = ["2026-12-01", "2027-01-01"];
    perto(pos.filter(l => meses.includes(l.mes ?? "")).reduce((t, l) => t + (l.resultado ?? 0), 0), -5629412.64 - 2319788, 2);
  });
  test("cobertura acima de 100% é sobre-hedge", () => {
    const d = { ...e, boi_posicao: pos.map(l => ({ ...l, arrobas_protegidas: (l.arrobas_em_aberto ?? 0) * 1.2 })) };
    assert.equal(indicadoresHedge(d, "2026-11-01").situacaoCobertura, "Sobre-hedge");
  });
  test("sensibilidade: hedge de venda ganha quando o preço cai", () => {
    const s = sensibilidadeHedge(pos, null);
    assert.equal(s.arrobas, 232650);
    assert.equal(s.porReal, -232650);
    assert.equal(s.porDezReais, -2326500);
    const queda = sensibilidadeHedge(pos, 360), alta = sensibilidadeHedge(pos, 420);
    perto(queda.meses.find(m => m.mes === "2026-12-01")?.resultadoSimulado, (370.35 - 360) * 147180, 2);
    assert.ok((queda.resultadoSimulado ?? 0) > 0);
    assert.ok((alta.resultadoSimulado ?? 0) < 0);
  });
  test("percentual de abates com eficiência a partir de 100%", () => {
    const r = resumoAbates([
      { numero: 1, data_abate: "2026-11-01", mes_referencia: "2026-11-01", animais: 100, resultado_por_arroba: 0, preco_realizado: 400, preco_projetado: 380, eficiencia: 105 },
      { numero: 2, data_abate: "2026-11-02", mes_referencia: "2026-11-01", animais: 300, resultado_por_arroba: 0, preco_realizado: 360, preco_projetado: 380, eficiencia: 95 },
    ]);
    assert.equal(r.realizado, 370);
    assert.equal(r.eficiencia, 97.5);
    assert.equal(r.pctEficientes, 50);
  });
  test("checagem acusa total de rolagens divergente", () => {
    const errado = { ...e, boi_posicao: e.boi_posicao.map(l => l.mes === "2026-12-01" ? { ...l, resultado_total: 0 } : l) };
    assert.equal(checagensHedge(errado).find(c => c.titulo.startsWith("Total de cada linha"))?.ok, false);
  });
  test("acumulado por commodity soma soja e milho na agricultura", () => {
    const a = acumuladoPorCommodity(e);
    perto(a.soja, 568535.62, 1);
    perto(a.agricultura, a.soja + a.milho, 2);
    assert.equal(a.pecuaria, a.boi);
  });
  test("importação mantém só as colunas gravadas e as linhas válidas", () => {
    const p = prepararImportacaoHedge({ ...e, boi_abates: [...e.boi_abates, { ...e.boi_abates[0]!, data_abate: null }] });
    assert.equal(p.boi_abates.length, 105);
    assert.deepEqual(Object.keys(p.fluxo_recursos[0] ?? {}), ["ano", "resgate", "envio", "saldo"]);
  });
});
