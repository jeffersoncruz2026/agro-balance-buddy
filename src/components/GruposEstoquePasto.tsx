import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { depreciacaoEstoque, tituloCategoria, GRUPOS_PASTO, grupoDoPasto, nomeGrupoPasto, resumoEstoque, mesEstoque, mesAnteriorEstoque, moedaEstoque, quantidadeEstoque, variacaoEstoque } from "@/lib/estoque-bovinos";
import type { EstoqueLinha } from "@/lib/parseEstoqueBovinos";

const cores = { MACHO: "border-t-stock-male text-stock-male", FEMEA: "border-t-stock-female text-stock-female", MATRIZES: "border-t-stock-breeding text-stock-breeding" };
const config = {
  MACHO: { label: "Machos", color: "var(--stock-male)" },
  FEMEA: { label: "Fêmeas", color: "var(--stock-female)" },
  MATRIZES: { label: "Matrizes e Reprodutores", color: "var(--stock-breeding)" },
};
function VariacaoGrupo({ atual, anterior, nome }: { atual: number; anterior: number; nome: string }) {
  const v = variacaoEstoque(atual, anterior);
  if (v === null) return <span className="text-muted-foreground">— {nome}</span>;
  const Icon = v < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className={`inline-flex items-center gap-1 ${v < 0 ? "text-negative" : "text-positive"}`}><Icon className="size-3" />{v > 0 ? "+" : ""}{v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% {nome}</span>;
}
export function CartoesGruposPasto({ linhas, mes }: { linhas: EstoqueLinha[]; mes: string }) {
  const anterior = mesAnteriorEstoque(mes);
  return <section aria-label="Grupos do Pasto"><div className="grid gap-4 lg:grid-cols-3">{GRUPOS_PASTO.map(grupo => {
    const atuais = linhas.filter(l => l.competencia === mes && grupoDoPasto(l) === grupo);
    const anteriores = linhas.filter(l => l.competencia === anterior && grupoDoPasto(l) === grupo);
    const saldo = resumoEstoque(atuais); const base = resumoEstoque(anteriores);
    return <Card key={grupo} className={`border-t-2 shadow-sm ${cores[grupo]}`}><CardContent className="p-4 sm:p-5">
      <h2 className="mb-4 min-h-5 text-sm font-semibold">Pasto – {nomeGrupoPasto(grupo)}</h2>
      <p className="text-xs text-muted-foreground">Quantidade de cabeças</p><p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{quantidadeEstoque(saldo.quantidade)}</p>
      <dl className="mt-4 space-y-2 text-sm text-foreground"><div className="flex flex-wrap justify-between gap-2"><dt className="text-muted-foreground">Valor contábil</dt><dd className="font-semibold tabular-nums">{moedaEstoque(saldo.valor)}</dd></div><div className="flex flex-wrap justify-between gap-2"><dt className="text-muted-foreground">Custo por cabeça</dt><dd className="tabular-nums">{moedaEstoque(saldo.media)}</dd></div></dl>
      {!!anteriores.length && <div className="mt-4 border-t border-border pt-3"><p className="mb-1 text-[11px] text-muted-foreground">Em relação a {mesEstoque(anterior, true)}</p><div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums"><VariacaoGrupo atual={saldo.quantidade} anterior={base.quantidade} nome="cabeças" /><VariacaoGrupo atual={saldo.valor} anterior={base.valor} nome="valor" /><VariacaoGrupo atual={saldo.media} anterior={base.media} nome="custo/cabeça" /></div></div>}
    </CardContent></Card>;
  })}</div></section>;
}
export function DepreciacaoReprodutores({ linhas, mes }: { linhas: EstoqueLinha[]; mes: string }) {
  const itens = linhas.filter(l => l.competencia === mes && grupoDoPasto(l) === "MATRIZES").sort((a, b) => a.ordem - b.ordem);
  if (!itens.length) return null;
  const total = depreciacaoEstoque(itens);
  const celula = "px-2.5 py-2.5 text-right whitespace-nowrap tabular-nums";
  const linha = (nome: string, d: ReturnType<typeof depreciacaoEstoque>, destaque = false) => <tr key={nome} className={`border-t border-border ${destaque ? "bg-muted/50 font-semibold" : ""}`}>
    <td className="px-2.5 py-2.5">{nome}</td><td className={celula}>{quantidadeEstoque(d.quantidade)}</td>
    <td className={celula}>{moedaEstoque(d.brutoCabeca)}</td><td className={`${celula} text-negative`}>{d.acumuladaCabeca ? `– ${moedaEstoque(d.acumuladaCabeca)}` : moedaEstoque(0)}</td><td className={`${celula} font-semibold`}>{moedaEstoque(d.liquidoCabeca)}</td>
    <td className={celula}>{moedaEstoque(d.bruto)}</td><td className={celula}>{moedaEstoque(d.mes)}</td><td className={`${celula} text-negative`}>{d.acumulada ? `– ${moedaEstoque(d.acumulada)}` : moedaEstoque(0)}</td><td className={`${celula} font-semibold`}>{moedaEstoque(d.liquido)}</td>
  </tr>;
  return <section aria-label="Depreciação de matrizes e reprodutores">
    <h2 className="font-display text-base font-semibold">Depreciação · Matrizes e Reprodutores</h2>
    <p className="mt-1 text-xs text-muted-foreground">O custo médio e o valor contábil destes itens já estão líquidos da depreciação acumulada até {mesEstoque(mes)}. Recria e engorda não são depreciadas.</p>
    <div className="mt-3 overflow-x-auto rounded-md border border-border bg-card"><table className="w-full min-w-[860px] text-[13px]">
      <thead className="bg-muted text-xs"><tr><th className="px-2.5 py-3 text-left">Categoria</th><th className="px-2.5 py-3 text-right">Cabeças</th><th className="px-2.5 py-3 text-right">Custo médio bruto</th><th className="px-2.5 py-3 text-right">(–) Depreciação/cabeça</th><th className="px-2.5 py-3 text-right">Custo médio líquido</th><th className="px-2.5 py-3 text-right">Valor bruto</th><th className="px-2.5 py-3 text-right">Depreciação do mês</th><th className="px-2.5 py-3 text-right">(–) Depreciação acumulada</th><th className="px-2.5 py-3 text-right">Valor líquido</th></tr></thead>
      <tbody>{itens.map(l => linha(tituloCategoria(l.categoria), depreciacaoEstoque([l])))}{linha("Total", total, true)}</tbody>
    </table></div>
  </section>;
}
export function GraficoCustoPasto({ linhas, meses, mes }: { linhas: EstoqueLinha[]; meses: string[]; mes: string }) {
  const dados = meses.slice().reverse().map(competencia => {
    const medias = Object.fromEntries(GRUPOS_PASTO.map(grupo => {
      const saldos = linhas.filter(l => l.competencia === competencia && grupoDoPasto(l) === grupo);
      const resumo = resumoEstoque(saldos);
      return [grupo, resumo.quantidade ? resumo.media : null];
    }));
    return { competencia, ...medias };
  });
  return <section className="min-w-0 border-t border-border pt-6" aria-label="Evolução do custo por cabeça do Pasto">
    <h2 className="font-display text-base font-semibold">Custo por cabeça · Grupos do Pasto</h2>
    <p className="mt-1 text-xs text-muted-foreground">Machos, Fêmeas e Matrizes e Reprodutores · {mesEstoque(mes)}</p>
    <div className="mt-4 overflow-x-auto"><ChartContainer config={config} className="h-[360px] min-w-[650px] aspect-auto w-full"><LineChart accessibilityLayer data={dados} margin={{ top: 16, right: 20, bottom: 16, left: 8 }}>
      <CartesianGrid vertical={false} stroke="var(--border)" />
      <XAxis dataKey="competencia" tickFormatter={v => mesEstoque(String(v), true)} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} angle={-35} height={58} textAnchor="end" />
      <YAxis width={85} tickFormatter={v => moedaEstoque(Number(v))} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
      <ChartTooltip content={<ChartTooltipContent labelFormatter={v => mesEstoque(String(v))} formatter={(v, nome) => <span>{config[nome === "MACHO" ? "MACHO" : nome === "FEMEA" ? "FEMEA" : "MATRIZES"].label}: {moedaEstoque(Number(v))}</span>} />} />
      <ChartLegend content={<ChartLegendContent />} /><ReferenceLine x={mes} stroke="var(--foreground)" strokeDasharray="4 4" />
      {GRUPOS_PASTO.map(grupo => <Line key={grupo} dataKey={grupo} type="monotone" stroke={config[grupo].color} strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />)}
    </LineChart></ChartContainer></div>
  </section>;
}