import { test } from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { identificarGuia, parseEstoqueBovinos } from "./parseEstoqueBovinos";
import { mesAnteriorEstoque, resumoEstoque, prepararImportacaoEstoque, variacaoEstoque } from "./estoque-bovinos";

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
test("ignora depreciação e animais de serviço", () => {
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
  assert.deepEqual(prepararImportacaoEstoque(linhas)[0], { competencia: "2026-11-01", regime: "PASTO", categoria: "MATRIZES", codigo_conta: "600138", ordem: 1, quantidade: 1797, valor_por_cabeca: 2901.95, valor_contabil: 5214809.46 });
});
test("compara somente mês anterior civil e não calcula variação sem base", () => {
  assert.equal(mesAnteriorEstoque("2026-01-01"), "2025-12-01");
  assert.equal(mesAnteriorEstoque("2025-04-01"), "2025-03-01");
  assert.equal(variacaoEstoque(110, 100), 10); assert.equal(variacaoEstoque(100, 0), null);
});
