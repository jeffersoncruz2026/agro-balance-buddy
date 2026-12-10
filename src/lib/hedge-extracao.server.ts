import { streamResponse } from "@lovable.dev/ai-gateway";
import { TABELAS_HEDGE, ORDEM_TABELAS, type Campo, type HedgeExtracao } from "./hedge";

const MODELO = "openai/gpt-6.1-sol";

function esquemaCampo(campo: Campo) {
  if (campo.opcoes) return { type: ["string", "null"], enum: [...campo.opcoes, null] };
  switch (campo.tipo) {
    case "int": return { type: ["integer", "null"] };
    case "bool": return { type: ["boolean", "null"] };
    case "data": return { type: ["string", "null"], description: "Data no formato AAAA-MM-DD" };
    case "mes": return { type: ["string", "null"], description: "Primeiro dia do mês, AAAA-MM-01" };
    case "texto": return { type: ["string", "null"] };
    case "pct": return { type: ["number", "null"], description: "Em pontos percentuais: 85,28% vira 85.28" };
    default: return { type: ["number", "null"] };
  }
}
function esquema() {
  const tabelas = Object.fromEntries(ORDEM_TABELAS.map(t => {
    const campos = TABELAS_HEDGE[t].campos;
    return [t, { type: "array", items: { type: "object", additionalProperties: false, required: campos.map(c => c.key),
      properties: Object.fromEntries(campos.map(c => [c.key, esquemaCampo(c)])) } }];
  }));
  const totais = ["animais_planejados", "animais_abatidos", "arrobas_planejadas", "arrobas_protegidas", "resultado_total"];
  return { type: "object", additionalProperties: false, required: ["competencia", "totais", ...ORDEM_TABELAS], properties: {
    competencia: { type: ["string", "null"], description: "Mês da capa do relatório, AAAA-MM-01" },
    totais: { type: "object", additionalProperties: false, required: totais, properties: Object.fromEntries(totais.map(k => [k, { type: ["number", "null"] }])) },
    ...tabelas,
  } };
}

const INSTRUCOES = `Você extrai dados do "Relatório Mensal de Hedge" (pecuária de boi gordo, soja e milho) e devolve somente o JSON do esquema.

Regras obrigatórias:
- Números no padrão brasileiro: "1.234,56" vira 1234.56; "-R$ 26.571,05" vira -26571.05; "R$ -" ou "-" isolado vira 0; "15.200 @" vira 15200; célula vazia vira null.
- Percentuais em pontos percentuais: "85,28%" vira 85.28; "101,1%" vira 101.1.
- Meses como "novembro-26" viram "2026-11-01". Datas "04/11/2026" viram "2026-11-04".
- Nunca invente, calcule ou estime valores. Se um valor não estiver no relatório, devolva null.
- Nunca inclua as linhas "Total" nas tabelas, exceto onde indicado abaixo.

competencia: mês da capa (ex.: "NOVEMBRO/2026" vira "2026-11-01").

totais: animais_planejados, animais_abatidos, arrobas_planejadas e arrobas_protegidas vêm dos cartões do topo da página de Pecuária; resultado_total é o "Resultado Total" da linha TOTAL do Resultado Mensal.

boi_posicao: uma linha por safra e mês de abate, juntando as tabelas pelo mês.
- safra: o ano do título da tabela (ex.: "POSIÇÃO GLOBAL 2026" é 2026, mesmo para os meses de janeiro e fevereiro de 2027; "GLOBAL 2027" é 2027).
- animais_plan_recria, arrobas_plan_recria, animais_plan_compra, arrobas_plan_compra: tabela "Posição Recria/TIP | Posição Compra".
- animais_planejado, animais_abatidos, arrobas_planejado, arrobas_abatidas: tabela "POSIÇÃO GLOBAL".
- animais_em_aberto, arrobas_em_aberto, arrobas_protegidas, preco_fixado_b3, preco_atual_b3, resultado, pct_travado, pct_em_aberto: tabela "DETALHAMENTO EM ABERTO - GLOBAL" (não use as colunas de mesmo nome da Posição Global nem os preços da tabela de rolagens).
- resultado_abate, rolagem_1, rolagem_2, rolagem_3, mtm, resultado_total: tabela "ROLAGENS + MTM" (Abate, Rolagem 1, 2, 3, Extrato MTM, Total). Respeite a coluna de cada valor pela posição na página.

boi_abates: todas as linhas de todas as tabelas "Abates - <mês>". mes_referencia é o mês do título da tabela em que o abate aparece, mesmo que a data do abate seja de outro mês. numero é a coluna "#". resultado_por_arroba é a coluna "Resultado financeiro".

boi_estrategias: as três linhas da tabela ESTRATÉGIA (sem a linha TOTAL). pct em pontos percentuais.

boi_vencimentos: linhas da tabela VENCIMENTO (sem TOTAL). O vencimento é o primeiro dia do mês; use o ano que faz o vencimento cair no mês do relatório ou depois dele.

agricola: todas as linhas de todas as tabelas "Posição Agricultura - <Soja|Milho> <safra>", inclusive as "(finalizado)", na ordem em que aparecem.
- commodity SOJA ou MILHO; safra é o ano do título; finalizado é true nas tabelas "(finalizado)".
- tipo: "OPERACAO" para cada operação individual; "SUBTOTAL" para a linha que resume um mês; "TOTAL" para a linha Total da tabela (aqui a linha Total deve ser incluída, com mes null).
- mes: o mês do grupo a que a linha pertence (a célula de mês costuma estar mesclada).
- ordem: posição da linha dentro da tabela, começando em 1.
- Nas tabelas normais: sacas_planejadas, sacas_protegidas, modelo, resultado_bolsa, preco_final_basis_medio, preco_final_basis_atual (ou preco_fixado_b3 e preco_atual_b3 quando a tabela tiver essas colunas), pct_travado, pct_em_aberto.
- Nas tabelas "(finalizado)": sacas_protegidas, valor_projetado_saca, resultado_bolsa, resultado_por_saca, bolsa_venda_fisico, valor_final_saca.

resultado_mensal: uma linha por mês das tabelas "Resultado Mensal <ano>" (sem a linha TOTAL), com o ano do título.

fluxo_recursos: uma linha por ano, com resgate (negativo), envio (positivo) e saldo anual; não inclua as linhas de total.`;

export type ProgressoExtracao = (caracteres: number) => void;

/** Lê o PDF com a IA e devolve os dados no esquema das tabelas de hedge. */
export async function extrairRelatorioHedge(pdfBase64: string, nomeArquivo: string, progresso?: ProgressoExtracao): Promise<HedgeExtracao> {
  const stream = await streamResponse({
    model: MODELO,
    instructions: INSTRUCOES,
    input: [{ role: "user", content: [
      { type: "input_file", filename: nomeArquivo || "relatorio.pdf", file_data: `data:application/pdf;base64,${pdfBase64}` },
      { type: "input_text", text: "Extraia todos os dados deste relatório no formato JSON do esquema." },
    ] }],
    text: { format: { type: "json_schema", name: "relatorio_hedge", strict: true, schema: esquema() } },
  });
  let texto = "";
  let final: string | null = null;
  for await (const evento of stream) {
    if (evento.type === "response.output_text.delta") { texto += evento.delta; progresso?.(texto.length); }
    else if (evento.type === "response.output_text.done") final = evento.text;
  }
  const json = final ?? texto;
  if (!json.trim()) throw new Error("A leitura não devolveu dados.");
  return JSON.parse(json) as HedgeExtracao;
}
