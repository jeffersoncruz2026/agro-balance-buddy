import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { arrobasHedge, corValor, dataHedge, inteiroHedge, mesHedge, moedaHedge, numeroBR, pctHedge, posicaoDaSafra, resumoAbates, safraPrincipal, sensibilidadeHedge, type BoiAbate, type BoiPosicao, type HedgeDados } from "@/lib/hedge";
import { Cartao, Secao, Tabela, milhares, milhoes, type Coluna } from "./comum";

const config = {
  planejado: { label: "Planejado", color: "var(--chart-3)" }, abatido: { label: "Abatido", color: "var(--chart-1)" }, protegidas: { label: "Arrobas protegidas", color: "var(--chart-2)" },
  realizado: { label: "Preço realizado", color: "var(--chart-1)" }, projetado: { label: "Preço projetado", color: "var(--chart-2)" }, eficiencia: { label: "Eficiência", color: "var(--chart-1)" }, faixa: { label: "Resultado" },
};
const nomes: Record<string, string> = { planejado: "Animais planejados", abatido: "Animais abatidos", protegidas: "Arrobas protegidas", realizado: "Preço realizado", projetado: "Preço projetado", eficiencia: "Eficiência" };
const soma = <T,>(l: T[], f: (x: T) => number | null) => l.reduce((s, x) => s + (f(x) ?? 0), 0);
const corTravado = (v: number | null) => v == null ? "" : v > 100 ? "bg-negative/15 font-semibold text-negative" : v < 50 ? "bg-chart-2/20 font-semibold" : "";

function colunasAberto(pos: BoiPosicao[]): Coluna<BoiPosicao>[] {
  const protegidas = soma(pos, l => l.arrobas_protegidas), aberto = soma(pos, l => l.arrobas_em_aberto);
  return [
    { titulo: "Mês", esquerda: true, valor: l => mesHedge(l.mes), rodape: "Total" },
    { titulo: "Animais em aberto", valor: l => inteiroHedge(l.animais_em_aberto), rodape: inteiroHedge(soma(pos, l => l.animais_em_aberto)) },
    { titulo: "Arrobas em aberto", valor: l => arrobasHedge(l.arrobas_em_aberto), rodape: arrobasHedge(aberto) },
    { titulo: "Arrobas protegidas", valor: l => arrobasHedge(l.arrobas_protegidas), rodape: arrobasHedge(protegidas) },
    { titulo: "% travado", valor: l => pctHedge(l.pct_travado), classe: l => corTravado(l.pct_travado), rodape: pctHedge(aberto ? protegidas / aberto * 100 : null) },
    { titulo: "Preço fixado B3", valor: l => moedaHedge(l.preco_fixado_b3) },
    { titulo: "Preço atual B3", valor: l => moedaHedge(l.preco_atual_b3) },
    { titulo: "Resultado", valor: l => moedaHedge(l.resultado), classe: l => corValor(l.resultado), rodape: moedaHedge(soma(pos, l => l.resultado)) },
  ];
}

export function HedgePecuaria({ dados }: { dados: HedgeDados }) {
  const [mesAbate, setMesAbate] = useState("TODOS");
  const [simulado, setSimulado] = useState("");
  const safra = safraPrincipal(dados);
  const pos = posicaoDaSafra(dados, safra);
  const [marcados, setMarcados] = useState<string[]>([]);
  const alternar = (mes: string, marcar: boolean) => setMarcados(atual => marcar ? [...atual.filter(m => m !== mes), mes] : atual.filter(m => m !== mes));
  const selecionados = pos.filter(l => marcados.includes(l.mes ?? ""));
  const somaSelecionados = soma(selecionados, l => l.resultado);
  const outras = [...new Set(dados.boi_posicao.map(l => l.safra).filter((s): s is number => s != null && s !== safra))].sort();
  const grafico = pos.map(l => ({ mes: l.mes ?? "", planejado: l.animais_planejado ?? 0, abatido: l.animais_abatidos ?? 0, protegidas: l.arrobas_protegidas ?? 0 }));
  const rolagens = pos.filter(l => l.resultado_total != null || l.resultado_abate != null || l.rolagem_1 != null || l.mtm != null);
  const partes = [["Abate", soma(pos, l => l.resultado_abate)], ["Rolagem 1", soma(pos, l => l.rolagem_1)], ["Rolagem 2", soma(pos, l => l.rolagem_2)], ["Rolagem 3", soma(pos, l => l.rolagem_3)], ["MTM", soma(pos, l => l.mtm)]] as const;
  let corrente = 0;
  const cascata = [...partes.map(([nome, valor]) => { const inicio = corrente; corrente += valor; return { nome, valor, faixa: [Math.min(inicio, corrente), Math.max(inicio, corrente)], total: false }; }),
    { nome: "Resultado total", valor: corrente, faixa: [Math.min(0, corrente), Math.max(0, corrente)], total: true }];
  const precoSimulado = numeroBR(simulado);
  const sens = sensibilidadeHedge(pos, precoSimulado);
  const mesesAbate = [...new Set(dados.boi_abates.map(a => a.mes_referencia).filter((m): m is string => !!m))].sort();
  const abates = dados.boi_abates.filter(a => mesAbate === "TODOS" || a.mes_referencia === mesAbate);
  const total = resumoAbates(abates);
  const serie = abates.map(a => ({ data: a.data_abate ?? "", realizado: a.preco_realizado, projetado: a.preco_projetado, eficiencia: a.eficiencia, numero: a.numero }));
  const resumo = mesesAbate.map(m => ({ mes: m, ...resumoAbates(dados.boi_abates.filter(a => a.mes_referencia === m)) }));
  const geral = resumoAbates(dados.boi_abates);

  return <div className="space-y-10">
    <Secao titulo={`Planejado × Abatido${safra ? ` · safra ${safra}` : ""}`} descricao="Animais por mês de abate e arrobas protegidas">
      {grafico.length ? <div className="overflow-x-auto"><ChartContainer config={config} className="aspect-auto h-[360px] w-full min-w-[640px]">
        <ComposedChart accessibilityLayer data={grafico} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="mes" tickFormatter={m => mesHedge(String(m))} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis yAxisId="animais" width={52} tickFormatter={v => inteiroHedge(Number(v))} tickLine={false} axisLine={false} />
          <YAxis yAxisId="arrobas" orientation="right" width={62} tickFormatter={v => milhares(Number(v))} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => mesHedge(String(p[0]?.payload?.mes ?? ""), true)} formatter={(v, n) => <span>{nomes[String(n)]}: {n === "protegidas" ? arrobasHedge(Number(v)) : inteiroHedge(Number(v))}</span>} />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar yAxisId="animais" dataKey="planejado" fill="var(--color-planejado)" maxBarSize={22} isAnimationActive={false} />
          <Bar yAxisId="animais" dataKey="abatido" fill="var(--color-abatido)" maxBarSize={22} isAnimationActive={false} />
          <Line yAxisId="arrobas" dataKey="protegidas" type="monotone" stroke="var(--color-protegidas)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
        </ComposedChart>
      </ChartContainer></div> : <p className="py-16 text-center text-sm text-muted-foreground">Sem posição de pecuária neste relatório.</p>}
    </Secao>

    <Secao titulo="Posição em aberto" descricao="% travado acima de 100% em vermelho e abaixo de 50% em amarelo · marque os meses para somar o resultado">
      <Tabela colunas={[{ titulo: "Somar", esquerda: true, valor: l => <Checkbox aria-label={`Somar ${mesHedge(l.mes)}`} checked={marcados.includes(l.mes ?? "")} onCheckedChange={v => alternar(l.mes ?? "", v === true)} />,
        rodape: <Checkbox aria-label="Somar todos os meses" checked={!!pos.length && selecionados.length === pos.length} onCheckedChange={v => setMarcados(v === true ? pos.map(l => l.mes ?? "") : [])} /> } as Coluna<BoiPosicao>, ...colunasAberto(pos)]}
        linhas={pos} chave={l => l.mes ?? ""} minWidth={920} destaque={l => marcados.includes(l.mes ?? "")} />
      <div role="status" className="max-w-md rounded-md border border-border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">Resultado dos meses selecionados</p>
        <p className={`mt-1 text-2xl font-semibold tabular-nums ${selecionados.length ? corValor(somaSelecionados) : ""}`}>{selecionados.length ? moedaHedge(somaSelecionados) : "—"}</p>
        <p className="mt-1 text-xs text-muted-foreground">{selecionados.length ? `${selecionados.length} ${selecionados.length === 1 ? "mês" : "meses"}: ${selecionados.map(l => mesHedge(l.mes)).join(", ")}` : "Marque um ou mais meses na tabela."}</p>
        {!!selecionados.length && <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => setMarcados([])}>Limpar seleção</Button>}
      </div>
    </Secao>

    <Secao titulo="Rolagens + MTM" descricao="Como Abate, Rolagens e MTM formam o resultado total">
      <div className="grid gap-6 2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Tabela linhas={rolagens} chave={l => l.mes ?? ""} minWidth={760} colunas={[
          { titulo: "Mês", esquerda: true, valor: l => mesHedge(l.mes), rodape: "Total" },
          ...(["resultado_abate", "rolagem_1", "rolagem_2", "rolagem_3", "mtm", "resultado_total"] as const).map((k, i): Coluna<BoiPosicao> => ({
            titulo: ["Abate", "Rolagem 1", "Rolagem 2", "Rolagem 3", "Extrato MTM", "Total"][i] ?? k, valor: l => moedaHedge(l[k]), classe: l => corValor(l[k]), rodape: moedaHedge(soma(pos, l => l[k])) })),
        ]} />
        <div className="min-w-0 overflow-x-auto"><ChartContainer config={config} className="aspect-auto h-[340px] w-full min-w-[420px]">
          <BarChart accessibilityLayer data={cascata} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="nome" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={0} />
            <YAxis width={62} tickFormatter={v => milhoes(Number(v))} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent hideIndicator formatter={(_, __, item) => <span>{moedaHedge(Number((item.payload as { valor: number }).valor))}</span>} />} />
            <ReferenceLine y={0} stroke="var(--foreground)" strokeOpacity={0.4} />
            <Bar dataKey="faixa" maxBarSize={48} isAnimationActive={false}>{cascata.map(b => <Cell key={b.nome} fill={b.total ? "var(--foreground)" : b.valor < 0 ? "var(--negative)" : "var(--positive)"} fillOpacity={b.total ? 0.75 : 1} />)}</Bar>
          </BarChart>
        </ChartContainer></div>
      </div>
    </Secao>

    <div className="grid gap-8 2xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Secao titulo="Estratégia">
        <Tabela linhas={dados.boi_estrategias} chave={(l, i) => `${l.estrategia}-${i}`} minWidth={680} colunas={[
          { titulo: "Estratégia", esquerda: true, valor: l => l.estrategia ?? "—", rodape: "Total" },
          { titulo: "Contratos", valor: l => inteiroHedge(l.contratos), rodape: inteiroHedge(soma(dados.boi_estrategias, l => l.contratos)) },
          { titulo: "Preço trava", valor: l => l.preco_trava ? moedaHedge(l.preco_trava) : "—" }, { titulo: "Piso", valor: l => l.piso ? moedaHedge(l.piso) : "—" },
          { titulo: "Piso inferior", valor: l => l.piso_inferior ? moedaHedge(l.piso_inferior) : "—" }, { titulo: "Teto", valor: l => l.teto ? moedaHedge(l.teto) : "—" },
          { titulo: "Gatilho", valor: l => l.gatilho ? moedaHedge(l.gatilho) : "—" }, { titulo: "% da estratégia", valor: l => pctHedge(l.pct) },
        ]} />
      </Secao>
      <Secao titulo="Vencimentos">
        {(() => { const contratos = soma(dados.boi_vencimentos, l => l.contratos); const medio = contratos ? soma(dados.boi_vencimentos, l => (l.contratos ?? 0) * (l.preco_medio ?? 0)) / contratos : null;
          return <Tabela linhas={dados.boi_vencimentos} chave={(l, i) => `${l.vencimento}-${i}`} minWidth={360} colunas={[
            { titulo: "Vencimento", esquerda: true, valor: l => mesHedge(l.vencimento), rodape: "Total" },
            { titulo: "Contratos", valor: l => inteiroHedge(l.contratos), rodape: inteiroHedge(contratos) },
            { titulo: "Preço médio", valor: l => l.contratos ? moedaHedge(l.preco_medio) : "—", rodape: moedaHedge(medio) },
          ]} />; })()}
      </Secao>
    </div>

    <Secao titulo="Sensibilidade ao preço B3" descricao="Hedge de venda: o resultado melhora quando o preço cai e piora quando sobe">
      <div className="grid gap-4 min-[400px]:grid-cols-2 xl:grid-cols-4">
        <Cartao titulo="Arrobas protegidas em aberto" valor={arrobasHedge(sens.arrobas)} />
        <Cartao titulo="A cada R$ 1/@ de alta" valor={moedaHedge(sens.porReal)} cor={corValor(sens.porReal)}><p className="mt-2 text-xs text-muted-foreground">Queda de R$ 1/@: <span className={corValor(-sens.porReal)}>{moedaHedge(-sens.porReal)}</span></p></Cartao>
        <Cartao titulo="A cada R$ 10/@ de alta" valor={moedaHedge(sens.porDezReais)} cor={corValor(sens.porDezReais)}><p className="mt-2 text-xs text-muted-foreground">Queda de R$ 10/@: <span className={corValor(-sens.porDezReais)}>{moedaHedge(-sens.porDezReais)}</span></p></Cartao>
        <Cartao titulo="Resultado estimado no preço simulado" valor={moedaHedge(sens.resultadoSimulado)} cor={corValor(sens.resultadoSimulado)}>
          <label htmlFor="hedge-simulado" className="mt-3 block text-xs text-muted-foreground">Preço B3 simulado (R$/@)</label>
          <Input id="hedge-simulado" inputMode="decimal" placeholder="Ex.: 400,00" value={simulado} onChange={e => setSimulado(e.target.value)} className="mt-1" />
        </Cartao>
      </div>
      <Tabela linhas={sens.meses} chave={l => l.mes ?? ""} minWidth={760} vazio="Não há arrobas protegidas com preço fixado neste relatório." colunas={[
        { titulo: "Mês", esquerda: true, valor: l => mesHedge(l.mes), rodape: "Total" },
        { titulo: "Arrobas protegidas", valor: l => arrobasHedge(l.arrobas), rodape: arrobasHedge(sens.arrobas) },
        { titulo: "Preço fixado", valor: l => moedaHedge(l.fixado) }, { titulo: "Preço atual B3", valor: l => moedaHedge(l.precoAtual) },
        { titulo: "Resultado no preço atual", valor: l => moedaHedge(l.resultadoAtual), classe: l => corValor(l.resultadoAtual), rodape: moedaHedge(sens.resultadoAtual) },
        { titulo: "Resultado no preço simulado", valor: l => moedaHedge(l.resultadoSimulado), classe: l => corValor(l.resultadoSimulado), rodape: moedaHedge(sens.resultadoSimulado) },
      ]} />
    </Secao>

    <Secao titulo="Abates" descricao={`${inteiroHedge(total.abates)} abates · ${inteiroHedge(total.animais)} animais · eficiência média ${pctHedge(total.eficiencia)}`}
      acoes={<div className="space-y-1"><label htmlFor="hedge-mes-abate" className="text-xs font-medium text-muted-foreground">Mês dos abates</label>
        <Select value={mesAbate} onValueChange={setMesAbate}><SelectTrigger id="hedge-mes-abate" className="w-full sm:w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="TODOS">Todos os meses</SelectItem>{mesesAbate.map(m => <SelectItem key={m} value={m}>{mesHedge(m, true)}</SelectItem>)}</SelectContent></Select></div>}>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="min-w-0 overflow-x-auto"><p className="mb-2 text-xs font-medium text-muted-foreground">Preço realizado × projetado por data de abate (R$/@)</p><ChartContainer config={config} className="aspect-auto h-[300px] w-full min-w-[520px]">
          <LineChart accessibilityLayer data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="data" tickFormatter={v => dataHedge(String(v)).slice(0, 5)} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis width={48} domain={["auto", "auto"]} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => dataHedge(String(p[0]?.payload?.data ?? ""))} formatter={(v, n) => <span>{nomes[String(n)]}: {moedaHedge(Number(v))}</span>} />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line dataKey="realizado" type="monotone" stroke="var(--color-realizado)" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="projetado" type="monotone" stroke="var(--color-projetado)" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ChartContainer></div>
        <div className="min-w-0 overflow-x-auto"><p className="mb-2 text-xs font-medium text-muted-foreground">Eficiência do hedge por abate (%) · referência em 100%</p><ChartContainer config={config} className="aspect-auto h-[300px] w-full min-w-[520px]">
          <BarChart accessibilityLayer data={serie} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="data" tickFormatter={v => dataHedge(String(v)).slice(0, 5)} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} minTickGap={24} />
            <YAxis width={44} domain={[(min: number) => Math.floor(Math.min(min, 95) - 1), (max: number) => Math.ceil(Math.max(max, 101))]} tickLine={false} axisLine={false} allowDataOverflow />
            <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => dataHedge(String(p[0]?.payload?.data ?? ""))} formatter={v => <span>Eficiência: {pctHedge(Number(v))}</span>} />} />
            <Bar dataKey="eficiencia" maxBarSize={14} isAnimationActive={false}>{serie.map((a, i) => <Cell key={i} fill={(a.eficiencia ?? 0) >= 100 ? "var(--positive)" : "var(--chart-2)"} />)}</Bar>
            <ReferenceLine y={100} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "100%", position: "insideTopRight", fontSize: 10 }} />
          </BarChart>
        </ChartContainer></div>
      </div>
      <div className="max-h-[420px] overflow-y-auto rounded-md"><Tabela<BoiAbate> linhas={abates} chave={(l, i) => `${l.numero}-${i}`} minWidth={760} vazio="Nenhum abate neste mês." colunas={[
        { titulo: "#", esquerda: true, valor: l => inteiroHedge(l.numero) }, { titulo: "Data do abate", esquerda: true, valor: l => dataHedge(l.data_abate) },
        { titulo: "Mês", esquerda: true, valor: l => mesHedge(l.mes_referencia) }, { titulo: "Animais", valor: l => inteiroHedge(l.animais) },
        { titulo: "Resultado R$/@", valor: l => moedaHedge(l.resultado_por_arroba), classe: l => corValor(l.resultado_por_arroba) },
        { titulo: "Preço realizado", valor: l => moedaHedge(l.preco_realizado) }, { titulo: "Preço projetado", valor: l => moedaHedge(l.preco_projetado) },
        { titulo: "Eficiência", valor: l => pctHedge(l.eficiencia), classe: l => (l.eficiencia ?? 0) >= 100 ? "text-positive" : "" },
      ]} /></div>
      <div><p className="mb-2 text-xs font-medium text-muted-foreground">Resumo por mês · médias ponderadas pelo número de animais</p>
        <Tabela linhas={resumo} chave={l => l.mes} minWidth={820} colunas={[
          { titulo: "Mês", esquerda: true, valor: l => mesHedge(l.mes), rodape: "Total" },
          { titulo: "Nº de abates", valor: l => inteiroHedge(l.abates), rodape: inteiroHedge(geral.abates) }, { titulo: "Animais", valor: l => inteiroHedge(l.animais), rodape: inteiroHedge(geral.animais) },
          { titulo: "Preço realizado médio", valor: l => moedaHedge(l.realizado), rodape: moedaHedge(geral.realizado) }, { titulo: "Preço projetado médio", valor: l => moedaHedge(l.projetado), rodape: moedaHedge(geral.projetado) },
          { titulo: "Eficiência média", valor: l => pctHedge(l.eficiencia), rodape: pctHedge(geral.eficiencia) }, { titulo: "Abates com eficiência ≥ 100%", valor: l => pctHedge(l.pctEficientes), rodape: pctHedge(geral.pctEficientes) },
        ]} /></div>
    </Secao>

    {outras.map(s => { const linhas = posicaoDaSafra(dados, s); return <Secao key={s} titulo={`Safra ${s}`} descricao="Posição da safra seguinte">
      <Tabela linhas={linhas} chave={l => l.mes ?? ""} minWidth={980} colunas={[
        { titulo: "Mês", esquerda: true, valor: l => mesHedge(l.mes) }, { titulo: "Animais planejado", valor: l => inteiroHedge(l.animais_planejado) },
        ...colunasAberto(linhas).slice(1).map(col => ({ ...col, rodape: undefined })),
      ]} />
    </Secao>; })}
  </div>;
}
