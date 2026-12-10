import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Badge } from "@/components/ui/badge";
import { acumuladoPorCommodity, arrobasHedge, corValor, inteiroHedge, mesHedge, moedaHedge, pctHedge, type HedgeDados, type IndicadoresHedge } from "@/lib/hedge";
import { Cartao, Delta, Detalhe, Secao, milhoes } from "./comum";

const config = {
  boi: { label: "Boi", color: "var(--chart-1)" }, soja: { label: "Soja", color: "var(--chart-2)" }, milho: { label: "Milho", color: "var(--chart-3)" },
  acumulado: { label: "Acumulado", color: "var(--foreground)" }, valor: { label: "Resultado" },
};
const nomes: Record<string, string> = { boi: "Boi", soja: "Soja", milho: "Milho", acumulado: "Acumulado", valor: "Resultado" };

export function HedgeVisaoGeral({ dados, ind, anterior, competencia, mesAnterior }: { dados: HedgeDados; ind: IndicadoresHedge; anterior: IndicadoresHedge | null; competencia: string; mesAnterior: string | null }) {
  let acumulado = 0;
  const mensal = dados.resultado_mensal.map(l => {
    acumulado += (l.resultado_boi ?? 0) + (l.resultado_milho ?? 0) + (l.resultado_soja ?? 0);
    return { mes: l.mes ?? "", boi: l.resultado_boi ?? 0, soja: l.resultado_soja ?? 0, milho: l.resultado_milho ?? 0, acumulado };
  });
  const ac = acumuladoPorCommodity(dados);
  const barras = [{ nome: "Boi Gordo", valor: ac.boi }, { nome: "Soja", valor: ac.soja }, { nome: "Milho", valor: ac.milho }, { nome: "Pecuária", valor: ac.pecuaria }, { nome: "Agricultura", valor: ac.agricultura }];
  const d = (atual: number | null, chave: (i: IndicadoresHedge) => number | null, tipo: "moeda" | "pp" | "numero") => <Delta atual={atual} anterior={anterior ? chave(anterior) : null} tipo={tipo} mesAnterior={mesAnterior} />;
  return <div className="space-y-8">
    <div className="grid gap-4 min-[400px]:grid-cols-2 xl:grid-cols-3">
      <Cartao titulo="Resultado total do hedge" valor={moedaHedge(ind.resultadoTotal)} cor={corValor(ind.resultadoTotal)}>
        <dl className="mt-3 space-y-1"><Detalhe rotulo="Boi" valor={moedaHedge(ind.resultadoBoi)} cor={corValor(ind.resultadoBoi)} /><Detalhe rotulo="Soja" valor={moedaHedge(ind.resultadoSoja)} cor={corValor(ind.resultadoSoja)} /><Detalhe rotulo="Milho" valor={moedaHedge(ind.resultadoMilho)} cor={corValor(ind.resultadoMilho)} /></dl>
        {d(ind.resultadoTotal, i => i.resultadoTotal, "moeda")}
      </Cartao>
      <Cartao titulo="Resultado em aberto (MTM) do boi" valor={moedaHedge(ind.mtmAberto)} cor={corValor(ind.mtmAberto)}>
        <dl className="mt-3 space-y-1"><Detalhe rotulo="Resultado da posição em aberto" valor={moedaHedge(ind.resultadoAberto)} cor={corValor(ind.resultadoAberto)} /></dl>
        {d(ind.mtmAberto, i => i.mtmAberto, "moeda")}
      </Cartao>
      <Cartao titulo="Execução da pecuária" valor={pctHedge(ind.execucaoAnimais)}>
        <dl className="mt-3 space-y-1"><Detalhe rotulo="Animais abatidos ÷ planejados" valor={`${inteiroHedge(ind.animaisAbatidos)} de ${inteiroHedge(ind.animaisPlanejados)}`} /><Detalhe rotulo="Arrobas abatidas ÷ planejadas" valor={pctHedge(ind.execucaoArrobas)} /></dl>
        {d(ind.execucaoAnimais, i => i.execucaoAnimais, "pp")}
      </Cartao>
      <Cartao titulo="Cobertura do hedge" valor={pctHedge(ind.cobertura)} selo={ind.situacaoCobertura && <Badge variant={ind.situacaoCobertura === "Cobertura total" ? "secondary" : "outline"} className={ind.situacaoCobertura === "Sobre-hedge" ? "border-negative text-negative" : ""}>{ind.situacaoCobertura}</Badge>}>
        <dl className="mt-3 space-y-1"><Detalhe rotulo="Arrobas protegidas" valor={arrobasHedge(ind.arrobasProtegidas)} /><Detalhe rotulo="Arrobas em aberto" valor={arrobasHedge(ind.arrobasEmAberto)} /></dl>
        {d(ind.cobertura, i => i.cobertura, "pp")}
      </Cartao>
      <Cartao titulo="Preço médio travado (R$/@)" valor={moedaHedge(ind.precoFixado)}>
        <dl className="mt-3 space-y-1"><Detalhe rotulo="Preço atual B3" valor={moedaHedge(ind.precoAtual)} /><Detalhe rotulo="Diferença (travado − atual)" valor={moedaHedge(ind.diferencaPreco)} cor={corValor(ind.diferencaPreco)} /></dl>
        {d(ind.precoFixado, i => i.precoFixado, "moeda")}
      </Cartao>
      <Cartao titulo={`Eficiência média do hedge · ${mesHedge(competencia)}`} valor={pctHedge(ind.abatesDoMes.eficiencia)}>
        <dl className="mt-3 space-y-1"><Detalhe rotulo="Abates no mês" valor={`${inteiroHedge(ind.abatesDoMes.abates)} · ${inteiroHedge(ind.abatesDoMes.animais)} animais`} /><Detalhe rotulo="Realizado × projetado" valor={`${moedaHedge(ind.abatesDoMes.realizado)} × ${moedaHedge(ind.abatesDoMes.projetado)}`} /></dl>
        {d(ind.abatesDoMes.eficiencia, i => i.abatesDoMes.eficiencia, "pp")}
      </Cartao>
    </div>
    <div className="grid gap-8 xl:grid-cols-2">
      <Secao titulo="Resultado mensal por commodity" descricao="Barras por commodity e linha de resultado acumulado">
        {mensal.length ? <div className="overflow-x-auto"><ChartContainer config={config} className="aspect-auto h-[360px] w-full min-w-[560px]">
          <ComposedChart accessibilityLayer data={mensal} stackOffset="sign" margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="mes" tickFormatter={m => mesHedge(String(m))} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis width={62} tickFormatter={v => milhoes(Number(v))} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => mesHedge(String(p[0]?.payload?.mes ?? ""), true)} formatter={(v, n) => <span>{nomes[String(n)] ?? String(n)}: {moedaHedge(Number(v))}</span>} />} />
            <ChartLegend content={<ChartLegendContent />} />
            <ReferenceLine y={0} stroke="var(--foreground)" strokeOpacity={0.4} />
            <Bar dataKey="boi" stackId="r" fill="var(--color-boi)" maxBarSize={28} isAnimationActive={false} />
            <Bar dataKey="soja" stackId="r" fill="var(--color-soja)" maxBarSize={28} isAnimationActive={false} />
            <Bar dataKey="milho" stackId="r" fill="var(--color-milho)" maxBarSize={28} isAnimationActive={false} />
            <Line dataKey="acumulado" type="monotone" stroke="var(--color-acumulado)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ChartContainer></div> : <p className="py-16 text-center text-sm text-muted-foreground">Sem resultado mensal neste relatório.</p>}
      </Secao>
      <Secao titulo="Resultado acumulado" descricao="Por commodity e por atividade · inclui posições em aberto">
        <div className="overflow-x-auto"><ChartContainer config={config} className="aspect-auto h-[360px] w-full min-w-[480px]">
          <BarChart accessibilityLayer data={barras} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="nome" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={0} />
            <YAxis width={62} tickFormatter={v => milhoes(Number(v))} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent formatter={v => moedaHedge(Number(v))} />} />
            <ReferenceLine y={0} stroke="var(--foreground)" strokeOpacity={0.4} />
            <ReferenceLine x="Pecuária" stroke="var(--border)" strokeDasharray="4 4" />
            <Bar dataKey="valor" maxBarSize={56} isAnimationActive={false}>{barras.map(b => <Cell key={b.nome} fill={b.valor < 0 ? "var(--negative)" : "var(--positive)"} />)}</Bar>
          </BarChart>
        </ChartContainer></div>
      </Secao>
    </div>
  </div>;
}
