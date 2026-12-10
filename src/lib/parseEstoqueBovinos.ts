// src/lib/parseEstoqueBovinos.ts
// Lê a planilha de movimentação de gado (.xlsm/.xlsx) e devolve, por mês e categoria,
// apenas: quantidade de cabeças, valor por cabeça e valor contábil (saldo final).
// Dependência: npm i xlsx
import * as XLSX from "xlsx";

export type Regime = "PASTO" | "CONFINAMENTO";
export type Sexo = "MACHO" | "FEMEA";

/** Matrizes, reprodutores e touros: ativos depreciáveis; o estoque usa o valor líquido de depreciação. */
export function categoriaDepreciavel(categoria: string) {
  const c = categoria.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  return /\b(MATRIZ|MATRIZES|REPRODUTOR|REPRODUTORES|TOUROS?)\b/.test(c);
}

export function sexoDaCategoria(categoria: string): Sexo | null {
  const c = categoria.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  if (categoriaDepreciavel(categoria)) return null;
  if (/\b(BEZERRAS?|NOVILHAS?)\b/.test(c)) return "FEMEA";
  if (/\b(BEZERROS?|NOVILHOS?|GARROTES?|BOIS)\b/.test(c)) return "MACHO";
  return null;
}

export interface EstoqueLinha {
  competencia: string;      // "AAAA-MM-01"
  regime: Regime;
  sexo: Sexo | null;
  categoria: string;        // ex.: MATRIZES, BEZERROS ATÉ 1 ANO, BOVINOS EM CONFINAMENTO
  codigoConta: string | null;
  ordem: number;            // ordem da categoria na planilha (para exibir na mesma sequência)
  quantidade: number;       // cabeças no saldo final do mês
  valorPorCabeca: number;   // valorContabil / quantidade
  valorContabil: number;    // R$ saldo final do mês, já líquido da depreciação acumulada
  depreciacaoAcumulada: number; // R$ abatidos do saldo (só matrizes, reprodutores e touros do Pasto)
  depreciacaoMes: number;       // R$ de depreciação lançada no mês
}

const MESES: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const txt = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const limpa = (v: number) => (Math.abs(v) < 1e-6 ? 0 : Math.round(v * 100) / 100);

/** "Novembro 2026" = pasto; "Novembro 2026 CONF" = confinamento.
 *  Ignora guias DADOS..., ...ANTES, Contabilizações e guias antigas sem ano. */
export function identificarGuia(nome: string) {
  const m = semAcento(nome).trim().match(/^([a-z]+)\s+(\d{4})(\s+conf)?$/i);
  if (!m) return null;
  const mes = MESES[m[1].toLowerCase()];
  if (!mes) return null;
  return {
    competencia: `${m[2]}-${String(mes).padStart(2, "0")}-01`,
    regime: (m[3] ? "CONFINAMENTO" : "PASTO") as Regime,
  };
}

function parseGuia(rows: unknown[][], competencia: string, regime: Regime): EstoqueLinha[] {
  const out: EstoqueLinha[] = [];

  for (let r = 0; r < rows.length; r++) {
    const a = txt(rows[r]?.[0]);
    // na guia de pasto, depois de "Movimentação de Animais de Serviços" vêm cavalos, mulas etc. — não são bovinos
    if (/animais de servi/i.test(semAcento(a))) break;

    // cada categoria começa num cabeçalho DATA | HISTORICO
    if (a.toUpperCase() !== "DATA" || !/^HIST/i.test(txt(rows[r]?.[1]))) continue;

    // título e código da conta ficam nas linhas acima do cabeçalho
    let categoria = "";
    let codigo: string | null = null;
    for (let k = r - 1; k >= Math.max(0, r - 6); k--) {
      const v = rows[k]?.[0];
      const s = txt(v);
      if (!codigo && typeof v === "number") codigo = String(v);
      if (!codigo && /^cod/i.test(s)) codigo = s.replace(/\D/g, "") || null;
      if (s && !/^cod/i.test(s) && !/FISICO/i.test(s)) { categoria = s.replace(/\s+/g, " ").trim(); break; }
    }
    if (!categoria) continue;
    // blocos "... DEPRECIAÇÃO NORMAL" não são estoque de animais: o saldo acumulado
    // de matrizes e reprodutores do Pasto é abatido da categoria correspondente
    if (/DEPRECIA/i.test(semAcento(categoria))) {
      const base = categoria.replace(/\s*DEPRECIA.*$/i, "").trim();
      const alvo = out.find((l) => l.categoria === base);
      if (!alvo || regime !== "PASTO" || !categoriaDepreciavel(base)) continue;
      const mov: unknown[][] = [];
      for (let k = r + 1; k < rows.length && txt(rows[k]?.[1]); k++) mov.push(rows[k] ?? []);
      const final = [...mov].reverse().find((l) => typeof l[8] === "number");
      if (!final) continue;
      const bruto = alvo.valorContabil + alvo.depreciacaoAcumulada;
      alvo.depreciacaoAcumulada = limpa(Math.abs(num(final[8])));   // coluna I = saldo acumulado (R$)
      alvo.depreciacaoMes = limpa(mov.filter((l) => /DEPRECIA/i.test(semAcento(txt(l[1])))).reduce((s, l) => s + Math.abs(num(l[6])), 0)); // coluna G = entrada do mês
      alvo.valorContabil = limpa(bruto - alvo.depreciacaoAcumulada);
      alvo.valorPorCabeca = alvo.quantidade ? limpa(alvo.valorContabil / alvo.quantidade) : 0;
      continue;
    }
    categoria = categoria.replace(/DE 24 A 36 MESES/i, "DE 25 A 36 MESES");

    // linhas de movimento até a primeira linha sem histórico (coluna B)
    const linhas: unknown[][] = [];
    for (let k = r + 1; k < rows.length && txt(rows[k]?.[1]); k++) linhas.push(rows[k]);
    if (!linhas.length) continue;

    // saldo final = última linha com saldo numérico, ignorando "CUSTO APROPRIADO" (ajuste lançado depois do fechamento)
    const fechamento = linhas.filter((l) => !/CUSTO APROPRIADO/i.test(txt(l[1])));
    const ultima = [...fechamento].reverse().find((l) => typeof l[4] === "number");
    if (!ultima) continue;

    const quantidade = Math.round(num(ultima[4]));  // coluna E = SALDO (cabeças)
    const valorContabil = limpa(num(ultima[8]));    // coluna I = SALDO (R$)

    out.push({
      competencia,
      regime,
      sexo: regime === "PASTO" ? sexoDaCategoria(categoria) : null,
      categoria,
      codigoConta: codigo,
      ordem: out.length + 1,
      quantidade,
      valorContabil,
      valorPorCabeca: quantidade ? limpa(valorContabil / quantidade) : 0,
      depreciacaoAcumulada: 0,
      depreciacaoMes: 0,
    });
  }
  return out;
}

/** Competência mínima importada: dados anteriores a abril/2025 são ignorados. */
export const COMPETENCIA_INICIAL = "2025-04-01";

/** Lê o arquivo e devolve todos os meses a partir de abril/2025 (pasto + confinamento). */
export function parseEstoqueBovinos(data: ArrayBuffer): EstoqueLinha[] {
  const wb = XLSX.read(data, { type: "array" });
  const linhas: EstoqueLinha[] = [];
  for (const nome of wb.SheetNames) {
    const id = identificarGuia(nome);
    if (!id || id.competencia < COMPETENCIA_INICIAL) continue;
    const rows = XLSX.utils
      .sheet_to_json<unknown[]>(wb.Sheets[nome], { header: 1, raw: true, defval: null })
      .map((row) => row.map((v) => (typeof v === "string" && v.startsWith("#") ? null : v))); // #REF! etc.
    linhas.push(...parseGuia(rows, id.competencia, id.regime));
  }
  return linhas.sort((a, b) => a.competencia.localeCompare(b.competencia) || a.regime.localeCompare(b.regime) || a.ordem - b.ordem);
}
