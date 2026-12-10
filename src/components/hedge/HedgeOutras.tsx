import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { blocosAgricolas, corValor, fluxoAcumulado, mesHedge, moedaHedge, pctHedge, sacasHedge, type Agricola, type HedgeDados, type IndicadoresHedge } from "@/lib/hedge";
import { Cartao, Secao, Tabela, milhoes } from "./comum";

const nomeCommodity = (c: string) => c === "SOJA" ? "Soja" : c === "MILHO" ? "Milho" : c;
const rotuloLinha = (l: Agricola) => l.tipo === "SUBTOTAL" ? `Subtotal ${mesHedge(l.mes)}` : mesHedge(l.mes);

export function HedgeAgricultura({ dados }: { dados: HedgeDados }) {
  const blocos = blocosAgricolas(dados);
  const abertos = blocos.filter(b => !b.finalizado);
  if (!blocos.length) return <p className="py-16 text-center text-sm text-muted-foreground">Sem posições de soja ou milho neste relatório.</p>;
  return <div className="space-y-10">{abertos.map(b => {
    const fin = blocos.find(f => f.finalizado && f.commodity === b.commodity && f.safra === b.safra);
    const comB3 = b.linhas.some(l => l.preco_fixado_b3 != null || l.preco_atual_b3 != null);
    return <Secao key={`${b.commodity}-${b.safra}`} titulo={`${nomeCommodity(b.commodity)} ${b.safra}`} descricao="Posição por mês e operação">
      <div className="grid gap-4 min-[400px]:grid-cols-2 xl:grid-cols-5">
        <Cartao titulo="Sacas planejadas" valor={sacasHedge(b.sacasPlanejadas)} /><Cartao titulo="Sacas protegidas" valor={sacasHedge(b.sacasProtegidas)} />
        <Cartao titulo="% travado" valor={pctHedge(b.pctTravado)} /><Cartao titulo="Resultado em bolsa" valor={moedaHedge(b.resultadoBolsa)} cor={corValor(b.resultadoBolsa)} />
        <Cartao titulo="Preço final médio (R$/saca)" valor={moedaHedge(b.precoFinal)} />
      </div>
      <Tabela linhas={b.linhas} chave={(l, i) => `${l.ordem}-${i}`} minWidth={820} destaque={l => l.tipo === "SUBTOTAL"} colunas={[
        { titulo: "Mês", esquerda: true, valor: rotuloLinha, rodape: "Total" }, { titulo: "Modelo", esquerda: true, valor: l => l.modelo ?? "—" },
        { titulo: "Sacas planejadas", valor: l => sacasHedge(l.sacas_planejadas), rodape: sacasHedge(b.sacasPlanejadas) },
        { titulo: "Sacas protegidas", valor: l => sacasHedge(l.sacas_protegidas), rodape: sacasHedge(b.sacasProtegidas) },
        { titulo: "Resultado em bolsa", valor: l => moedaHedge(l.resultado_bolsa), classe: l => corValor(l.resultado_bolsa), rodape: moedaHedge(b.resultadoBolsa) },
        ...(comB3 ? [{ titulo: "Preço fixado B3", valor: (l: Agricola) => moedaHedge(l.preco_fixado_b3) }, { titulo: "Preço atual B3", valor: (l: Agricola) => moedaHedge(l.preco_atual_b3) }]
          : [{ titulo: "Preço final basis médio", valor: (l: Agricola) => moedaHedge(l.preco_final_basis_medio), rodape: moedaHedge(b.precoFinal) }, { titulo: "Preço final basis atual", valor: (l: Agricola) => moedaHedge(l.preco_final_basis_atual) }]),
        { titulo: "% travado", valor: l => pctHedge(l.pct_travado), rodape: pctHedge(b.pctTravado) },
      ]} />
      {fin && <div><p className="mb-2 text-xs font-medium text-muted-foreground">Posições finalizadas · valor projetado × valor final por saca</p>
        <Tabela linhas={fin.linhas} chave={(l, i) => `${l.ordem}-${i}`} minWidth={820} destaque={l => l.tipo === "SUBTOTAL"} colunas={[
          { titulo: "Mês", esquerda: true, valor: rotuloLinha, rodape: "Total" },
          { titulo: "Sacas protegidas", valor: l => sacasHedge(l.sacas_protegidas), rodape: sacasHedge(fin.sacasProtegidas) },
          { titulo: "Valor projetado/saca", valor: l => moedaHedge(l.valor_projetado_saca) },
          { titulo: "Resultado em bolsa", valor: l => moedaHedge(l.resultado_bolsa), classe: l => corValor(l.resultado_bolsa), rodape: moedaHedge(fin.resultadoBolsa) },
          { titulo: "Resultado/saca", valor: l => moedaHedge(l.resultado_por_saca), classe: l => corValor(l.resultado_por_saca), rodape: moedaHedge(fin.total?.resultado_por_saca) },
          { titulo: "Venda físico", valor: l => moedaHedge(l.bolsa_venda_fisico) }, { titulo: "Valor final/saca", valor: l => moedaHedge(l.valor_final_saca) },
          { titulo: "Final − projetado", valor: l => moedaHedge(l.valor_final_saca != null && l.valor_projetado_saca != null ? l.valor_final_saca - l.valor_projetado_saca : null),
            classe: l => corValor(l.valor_final_saca != null && l.valor_projetado_saca != null ? l.valor_final_saca - l.valor_projetado_saca : null) },
        ]} /></div>}
    </Secao>;
  })}</div>;
}

const configFluxo = { resgate: { label: "Resgate", color: "var(--negative)" }, envio: { label: "Envio", color: "var(--positive)" }, acumulado: { label: "Saldo acumulado", color: "var(--foreground)" } };
const nomesFluxo: Record<string, string> = { resgate: "Resgate", envio: "Envio", acumulado: "Saldo acumulado" };
export function HedgeFluxo({ dados }: { dados: HedgeDados }) {
  const fluxo = fluxoAcumulado(dados);
  const t = (f: (l: (typeof fluxo)[number]) => number) => fluxo.reduce((s, l) => s + f(l), 0);
  if (!fluxo.length) return <p className="py-16 text-center text-sm text-muted-foreground">Sem fluxo de recursos neste relatório.</p>;
  return <div className="grid gap-8 xl:grid-cols-2">
    <Secao titulo="Resgate × Envio de recursos" descricao="Por ano, com saldo acumulado">
      <div className="overflow-x-auto"><ChartContainer config={configFluxo} className="aspect-auto h-[380px] w-full min-w-[540px]">
        <ComposedChart accessibilityLayer data={fluxo} stackOffset="sign" margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="ano" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis width={62} tickFormatter={v => milhoes(Number(v))} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent formatter={(v, n) => <span>{nomesFluxo[String(n)]}: {moedaHedge(Number(v))}</span>} />} />
          <ChartLegend content={<ChartLegendContent />} />
          <ReferenceLine y={0} stroke="var(--foreground)" strokeOpacity={0.4} />
          <Bar dataKey="resgate" stackId="f" fill="var(--color-resgate)" maxBarSize={30} isAnimationActive={false} />
          <Bar dataKey="envio" stackId="f" fill="var(--color-envio)" maxBarSize={30} isAnimationActive={false} />
          <Line dataKey="acumulado" type="monotone" stroke="var(--color-acumulado)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </ComposedChart>
      </ChartContainer></div>
    </Secao>
    <Secao titulo="Fluxo por ano">
      <Tabela linhas={fluxo} chave={l => l.ano ?? 0} minWidth={520} colunas={[
        { titulo: "Ano", esquerda: true, valor: l => l.ano ?? "—", rodape: "Total" },
        { titulo: "Resgate", valor: l => moedaHedge(l.resgate), classe: l => corValor(l.resgate), rodape: moedaHedge(t(l => l.resgate)) },
        { titulo: "Envio", valor: l => moedaHedge(l.envio), classe: l => corValor(l.envio), rodape: moedaHedge(t(l => l.envio)) },
        { titulo: "Saldo anual", valor: l => moedaHedge(l.saldo), classe: l => corValor(l.saldo), rodape: moedaHedge(t(l => l.saldo)) },
        { titulo: "Saldo acumulado", valor: l => moedaHedge(l.acumulado), classe: l => corValor(l.acumulado) },
      ]} />
    </Secao>
  </div>;
}

const configEvolucao = { resultado: { label: "Resultado acumulado do ano", color: "var(--chart-1)" }, mtm: { label: "MTM em aberto", color: "var(--chart-2)" } };
export function HedgeEvolucao({ serie }: { serie: { competencia: string; ind: IndicadoresHedge }[] }) {
  const pontos = serie.map(s => ({ competencia: s.competencia, resultado: s.ind.resultadoTotal, mtm: s.ind.mtmAberto }));
  return <div className="space-y-8">
    <Secao titulo="Evolução relatório a relatório" descricao="Resultado acumulado do ano e MTM em aberto">
      <div className="overflow-x-auto"><ChartContainer config={configEvolucao} className="aspect-auto h-[340px] w-full min-w-[520px]">
        <ComposedChart accessibilityLayer data={pontos} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="competencia" tickFormatter={m => mesHedge(String(m))} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis width={62} tickFormatter={v => milhoes(Number(v))} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => mesHedge(String(p[0]?.payload?.competencia ?? ""), true)} formatter={(v, n) => <span>{n === "mtm" ? "MTM em aberto" : "Resultado acumulado"}: {moedaHedge(Number(v))}</span>} />} />
          <ChartLegend content={<ChartLegendContent />} />
          <ReferenceLine y={0} stroke="var(--foreground)" strokeOpacity={0.4} />
          <Line dataKey="resultado" type="monotone" stroke="var(--color-resultado)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
          <Line dataKey="mtm" type="monotone" stroke="var(--color-mtm)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </ComposedChart>
      </ChartContainer></div>
    </Secao>
    <Tabela linhas={serie} chave={l => l.competencia} minWidth={820} colunas={[
      { titulo: "Relatório", esquerda: true, valor: l => mesHedge(l.competencia, true) },
      { titulo: "Resultado acumulado do ano", valor: l => moedaHedge(l.ind.resultadoTotal), classe: l => corValor(l.ind.resultadoTotal) },
      { titulo: "MTM em aberto", valor: l => moedaHedge(l.ind.mtmAberto), classe: l => corValor(l.ind.mtmAberto) },
      { titulo: "Preço atual B3 · próximo vencimento", valor: l => l.ind.precoProximoVencimento == null ? "—" : `${moedaHedge(l.ind.precoProximoVencimento)} (${mesHedge(l.ind.mesProximoVencimento)})` },
      { titulo: "Cobertura", valor: l => pctHedge(l.ind.cobertura) }, { titulo: "Eficiência média", valor: l => pctHedge(l.ind.abatesDoMes.eficiencia) },
    ]} />
  </div>;
}
