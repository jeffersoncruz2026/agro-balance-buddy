import { Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from "@/components/ui/chart";
import { mesEstoque, moedaEstoque, quantidadeEstoque, resumoEstoque, tituloCategoria } from "@/lib/estoque-bovinos";
import type { EstoqueLinha, Regime } from "@/lib/parseEstoqueBovinos";

const config = {
  pasto: { label: "Pasto", color: "var(--chart-1)" },
  confinamento: { label: "Confinamento", color: "var(--chart-2)" },
  valor: { label: "Valor contábil", color: "var(--chart-3)" },
};
export function GraficosEstoqueBovinos({ linhas, categorias, meses, mes, regime }: {
  linhas: EstoqueLinha[]; categorias: EstoqueLinha[]; meses: string[]; mes: string; regime: Regime | "TODOS";
}) {
  const evolucao = meses.slice().reverse().map(competencia => {
    const saldos = linhas.filter(l => l.competencia === competencia && (regime === "TODOS" || l.regime === regime));
    return { competencia, pasto: resumoEstoque(saldos.filter(l => l.regime === "PASTO")).quantidade,
      confinamento: resumoEstoque(saldos.filter(l => l.regime === "CONFINAMENTO")).quantidade, valor: resumoEstoque(saldos).valor };
  });
  const composicao = categorias.map(l => ({ categoria: `${tituloCategoria(l.categoria)} · ${l.regime === "PASTO" ? "Pasto" : "Conf."}`, valor: l.valorContabil }));
  return <div className="grid gap-8 border-t border-border pt-6 xl:grid-cols-2">
    <section className="min-w-0">
      <h2 className="font-display text-base font-semibold">Composição do estoque</h2>
      <p className="mt-1 text-xs text-muted-foreground">Valor contábil por categoria · {mesEstoque(mes)}</p>
      {composicao.length ? <div className="mt-4 overflow-x-auto"><ChartContainer config={config} className="h-[420px] min-w-[570px] aspect-auto w-full">
        <BarChart accessibilityLayer data={composicao} layout="vertical" margin={{ left: 8, right: 28, top: 8, bottom: 8 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis type="number" tickFormatter={v => `${(Number(v) / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="categoria" width={215} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={0} />
          <ChartTooltip content={<ChartTooltipContent formatter={v => moedaEstoque(Number(v))} />} />
          <Bar dataKey="valor" fill="var(--chart-1)" radius={[0, 3, 3, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ChartContainer></div> : <p className="py-16 text-center text-sm text-muted-foreground">Nenhuma categoria com saldo no filtro selecionado.</p>}
    </section>
    <section className="min-w-0">
      <h2 className="font-display text-base font-semibold">Evolução mensal</h2>
      <p className="mt-1 text-xs text-muted-foreground">Cabeças por regime e valor contábil total</p>
      <div className="mt-4 overflow-x-auto"><ChartContainer config={config} className="h-[420px] min-w-[580px] aspect-auto w-full">
        <ComposedChart accessibilityLayer data={evolucao} margin={{ top: 12, right: 12, left: 0, bottom: 16 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="competencia" tickFormatter={c => mesEstoque(String(c), true)} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} angle={-35} height={58} textAnchor="end" />
          <YAxis yAxisId="qtd" width={55} tickFormatter={v => `${(Number(v) / 1000).toLocaleString("pt-BR")} mil`} tickLine={false} axisLine={false} />
          <YAxis yAxisId="valor" orientation="right" width={65} tickFormatter={v => `${(Number(v) / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mi`} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={c => mesEstoque(String(c))} formatter={(v, name) => <span>{name === "valor" ? "Valor contábil" : name === "pasto" ? "Pasto" : "Confinamento"}: {name === "valor" ? moedaEstoque(Number(v)) : `${quantidadeEstoque(Number(v))} cabeças`}</span>} />} />
          <ChartLegend content={<ChartLegendContent />} />
          <ReferenceLine yAxisId="qtd" x={mes} stroke="var(--foreground)" strokeDasharray="4 4" />
          {regime !== "CONFINAMENTO" && <Bar yAxisId="qtd" dataKey="pasto" stackId="qtd" fill="var(--chart-1)" maxBarSize={26} isAnimationActive={false} />}
          {regime !== "PASTO" && <Bar yAxisId="qtd" dataKey="confinamento" stackId="qtd" fill="var(--chart-2)" maxBarSize={26} isAnimationActive={false} />}
          <Line yAxisId="valor" dataKey="valor" type="monotone" stroke="var(--chart-3)" strokeWidth={2} dot={false} isAnimationActive={false} />
        </ComposedChart>
      </ChartContainer></div>
    </section>
  </div>;
}
