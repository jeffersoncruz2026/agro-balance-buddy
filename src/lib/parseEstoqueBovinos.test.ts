import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { identificarGuia, parseEstoqueBovinos, sexoDaCategoria } from "./parseEstoqueBovinos";
import { depreciacaoEstoque, mesAnteriorEstoque, resumoEstoque, prepararImportacaoEstoque, variacaoEstoque, grupoDoPasto, filtrarGrupoPasto } from "./estoque-bovinos";

function categoria(nome: string, qtd: number, valor: number): unknown[][] {
  return [[nome], [600138], ["DATA", "HISTORICO"], [null, "SALDO INICIAL", null, null, 1, null, null, null, 100], [null, "SALDO FINAL", null, null, qtd, null, null, null, valor], [null, "CUSTO APROPRIADO", null, null, 9999, null, null, null, 999999], []];
}
function arquivo(guias: Record<string, unknown[][]>) {
  const wb = XLSX.utils.book_new();
  for (const [nome, rows] of Object.entries(guias)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), nome);
  const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return parseEstoqueBovinos(bytes);
}
test("importa somente a partir de abril/2025", () => {
  const linhas = arquivo({ "Março 2025": categoria("MATRIZES", 20, 1000), "Abril 2025": categoria("MATRIZES", 30, 1500) });
  assert.equal(linhas.length, 1); assert.equal(linhas[0]?.competencia, "2025-04-01");
});
test("o período vem exclusivamente do nome da guia e CONF identifica confinamento", () => {
  assert.deepEqual(identificarGuia("Novembro 2026 CONF"), { competencia: "2026-11-01", regime: "CONFINAMENTO" });
  assert.deepEqual(identificarGuia("Março 2026"), { competencia: "2026-03-01", regime: "PASTO" });
  const rows = categoria("MATRIZES", 1, 10); rows[4] = [new Date(2020, 1, 1), "SALDO FINAL", null, null, 1, null, null, null, 10];
  assert.equal(arquivo({ "Novembro 2026": rows })[0]?.competencia, "2026-11-01");
});
test("ignora guias auxiliares e guias sem ano", () => {
  for (const nome of ["DADOS Novembro 2026", "Novembro 2026 ANTES", "Contabilizações", "Parametros", "Novembro"]) assert.equal(identificarGuia(nome), null);
});
test("usa último saldo E/I, ignora custo apropriado e calcula valor por cabeça de Matrizes", () => {
  const l = arquivo({ "Novembro 2026": categoria("MATRIZES", 1797, 5214809.46) })[0];
  assert.equal(l?.quantidade, 1797); assert.equal(l?.valorContabil, 5214809.46); assert.equal(l?.valorPorCabeca, 2901.95);
});
test("blocos de depreciação e animais de serviço não viram categorias de estoque", () => {
  const rows = [...categoria("MATRIZES", 1797, 5214809.46), ...categoria("MATRIZES DEPRECIAÇÃO NORMAL", 99, 100), ["Movimentação de Animais de Serviços"], ...categoria("CAVALOS", 50, 500)];
  assert.deepEqual(arquivo({ "Novembro 2026": rows }).map(l => l.categoria), ["MATRIZES"]);
});
test("mantém ordem de categorias e valor por cabeça zero quando quantidade é zero", () => {
  const linhas = arquivo({ "Novembro 2026": [...categoria("MATRIZES", 0, 0), ...categoria("REPRODUTORES", 141, 1214145.43)] });
  assert.deepEqual(linhas.map(l => [l.categoria, l.ordem]), [["MATRIZES", 1], ["REPRODUTORES", 2]]);
  assert.equal(linhas[0]?.valorPorCabeca, 0);
});
test("totais de novembro/2026 combinam Pasto e Confinamento com média ponderada", () => {
  const linhas = arquivo({ "Novembro 2026": categoria("ESTOQUE PASTO", 22718, 99366637.14), "Novembro 2026 CONF": categoria("BOVINOS EM CONFINAMENTO", 14246, 91717493.61) });
  const total = resumoEstoque(linhas);
  assert.equal(total.quantidade, 36964); assert.equal(total.valor, 191084130.75); assert.equal(total.media, 191084130.75 / 36964);
});
test("prepara o upsert com competência, regime e categoria preservados", () => {
  const linhas = arquivo({ "Novembro 2026": categoria("MATRIZES", 1797, 5214809.46) });
  assert.deepEqual(prepararImportacaoEstoque(linhas)[0], { competencia: "2026-11-01", regime: "PASTO", categoria: "MATRIZES", sexo: null, codigo_conta: "600138", ordem: 1, quantidade: 1797, valor_por_cabeca: 2901.95, valor_contabil: 5214809.46, depreciacao_acumulada: 0, depreciacao_mes: 0 });
});
test("compara somente mês anterior civil e não calcula variação sem base", () => {
  assert.equal(mesAnteriorEstoque("2026-01-01"), "2025-12-01");
  assert.equal(mesAnteriorEstoque("2025-04-01"), "2025-03-01");
  assert.equal(variacaoEstoque(110, 100), 10); assert.equal(variacaoEstoque(100, 0), null);
});
test("classifica bezerros, novilhos, garrotes e bois como machos em todas as idades", () => {
  for (const nome of ["BEZERROS ATÉ 1 ANO", "BEZERROS DE 1 A 2 ANOS", "NOVILHOS + 36 MESES", "GARROTES", "BOIS"]) assert.equal(sexoDaCategoria(nome), "MACHO");
});
test("classifica bezerras e novilhas como fêmeas em todas as idades", () => {
  for (const nome of ["BEZERRAS ATÉ 1 ANO", "BEZERRAS DE 7 A 12 MESES", "NOVILHAS DE 25 A 36 MESES"]) assert.equal(sexoDaCategoria(nome), "FEMEA");
});
test("matrizes, reprodutores e touros ficam no grupo próprio e continuam no Pasto", () => {
  const linhas = arquivo({ "Novembro 2026": [...categoria("MATRIZES", 1797, 5214809.46), ...categoria("REPRODUTORES", 141, 1214145.43), ...categoria("TOUROS", 0, 0)] });
  assert.ok(linhas.every(l => l.sexo === null && grupoDoPasto(l) === "MATRIZES"));
  const total = resumoEstoque(linhas); assert.equal(total.quantidade, 1938); assert.equal(total.valor, 6428954.89); assert.equal(Number(total.media.toFixed(2)), 3317.31);
});
test("confinamento não é separado por sexo nem afetado pelo filtro de grupo do Pasto", () => {
  const linhas = arquivo({ "Novembro 2026 CONF": categoria("NOVILHOS", 14246, 91717493.61) });
  assert.equal(linhas[0]?.sexo, null); assert.equal(linhas[0] ? grupoDoPasto(linhas[0]) : "ausente", null);
  assert.equal(resumoEstoque(filtrarGrupoPasto(linhas, "FEMEA")).quantidade, 14246);
});
test("normaliza 24 a 36 meses para 25 a 36 meses na categoria e no upsert", () => {
  const linhas = arquivo({ "Novembro 2026": categoria("NOVILHAS DE 24 A 36 MESES", 20, 50000) });
  assert.equal(linhas[0]?.categoria, "NOVILHAS DE 25 A 36 MESES"); assert.equal(prepararImportacaoEstoque(linhas)[0]?.sexo, "FEMEA");
});
test("custo por cabeça dos grupos é ponderado pela quantidade e não pela média de categorias", () => {
  const linhas = arquivo({ "Novembro 2026": [...categoria("BEZERROS ATÉ 1 ANO", 10, 10000), ...categoria("NOVILHOS + 36 MESES", 30, 90000)] });
  assert.equal(resumoEstoque(linhas).media, 2500); assert.notEqual(resumoEstoque(linhas).media, 2000);
});
test("novembro/2026 mantém os totais dos três grupos e o total do Pasto", () => {
  const linhas = arquivo({ "Novembro 2026": [...categoria("NOVILHOS", 16272, 77006572.10), ...categoria("NOVILHAS", 4508, 15931110.15), ...categoria("MATRIZES", 1938, 6428954.89)] });
  const machos = resumoEstoque(filtrarGrupoPasto(linhas, "MACHO")); const femeas = resumoEstoque(filtrarGrupoPasto(linhas, "FEMEA"));
  assert.equal(machos.quantidade, 16272); assert.equal(machos.valor, 77006572.10); assert.equal(Number(machos.media.toFixed(2)), 4732.46);
  assert.equal(femeas.quantidade, 4508); assert.equal(femeas.valor, 15931110.15); assert.equal(Number(femeas.media.toFixed(2)), 3533.96);
  assert.equal(resumoEstoque(linhas).quantidade, 22718); assert.equal(resumoEstoque(linhas).valor, 99366637.14);
});

function comDepreciacao(nome: string, qtd: number, valor: number, depMes: number, depAcumulada: number): unknown[][] {
  return [...categoria(nome, qtd, valor), [`${nome} DEPRECIAÇÃO NORMAL`], ["cod:600142"], ["DATA", "HISTORICO"], [null, "SALDO", null, null, qtd, null, null, null, depAcumulada - depMes], [null, "DEPRECIAÇÃO MES", null, null, qtd, null, depMes, null, depAcumulada], []];
}
test("custo médio do touro em novembro/2026 desconta a depreciação acumulada: 8.610,96 − 232,63 = 8.378,33", () => {
  const l = arquivo({ "Novembro 2026": comDepreciacao("REPRODUTORES", 141, 1214145.43, 15705.4, 32800.73) })[0];
  assert.equal(l?.valorPorCabeca, 8378.33); assert.equal(l?.valorContabil, 1181344.7);
  assert.equal(l?.depreciacaoAcumulada, 32800.73); assert.equal(l?.depreciacaoMes, 15705.4);
});
test("depreciação é acumulada mês a mês: dezembro parte do custo já depreciado de novembro", () => {
  const linhas = arquivo({ "Novembro 2026": comDepreciacao("REPRODUTORES", 141, 1214145.43, 15705.4, 32800.73), "Dezembro 2026": comDepreciacao("REPRODUTORES", 141, 1214145.43, 15705.4, 48506.13) });
  const dez = linhas.find(l => l.competencia === "2026-12-01");
  assert.equal(dez?.valorContabil, 1165639.3); assert.equal(dez?.valorPorCabeca, Math.round((1181344.7 - 15705.4) / 141 * 100) / 100);
});
test("a depreciação abatida do estoque é igual ao saldo de depreciação acumulada de matrizes e reprodutores", () => {
  const linhas = arquivo({ "Novembro 2026": [...comDepreciacao("MATRIZES", 1797, 5214809.46, 46598.68, 806039.3), ...comDepreciacao("REPRODUTORES", 141, 1214145.43, 15705.4, 32800.73)] });
  const d = depreciacaoEstoque(linhas);
  assert.equal(d.acumulada, 838840.03); assert.equal(d.mes, 62304.08); assert.equal(d.bruto, 6428954.89); assert.equal(d.liquido, 5590114.86);
  assert.equal(resumoEstoque(linhas).valor, 5590114.86);
});
test("recria, engorda e confinamento não são depreciados mesmo com bloco de depreciação na planilha", () => {
  const linhas = arquivo({ "Novembro 2026": comDepreciacao("NOVILHOS + 36 MESES", 100, 500000, 1000, 5000), "Novembro 2026 CONF": comDepreciacao("TOUROS CONFINAMENTO", 10, 80000, 500, 900) });
  for (const l of linhas) { assert.equal(l.depreciacaoAcumulada, 0); assert.equal(l.depreciacaoMes, 0); }
  assert.deepEqual(linhas.map(l => l.valorContabil).sort((a, b) => a - b), [80000, 500000]);
});
