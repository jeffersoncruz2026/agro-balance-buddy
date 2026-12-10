import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Download, Beef, Sprout, Warehouse } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { ImportarEstoqueBovinos } from "@/components/ImportarEstoqueBovinos";
import { CartoesGruposPasto, DepreciacaoReprodutores, GraficoCustoPasto } from "@/components/GruposEstoquePasto";
import { GraficosEstoqueBovinos } from "@/components/GraficosEstoqueBovinos";
import { useLogado } from "@/hooks/useSessao";
import { exportarPlanilha } from "@/lib/excel";
import { estoqueQueryOptions, mesesEstoque, mesEstoque, mesAnteriorEstoque, resumoEstoque, moedaEstoque, quantidadeEstoque, tituloCategoria, variacaoEstoque, REGIMES, nomeRegime, GRUPOS_PASTO, nomeGrupoPasto, grupoDoPasto, filtrarGrupoPasto, type GrupoPasto } from "@/lib/estoque-bovinos";
import type { Regime } from "@/lib/parseEstoqueBovinos";

export const Route = createFileRoute("/estoque-bovinos")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Estoque Bovinos | Balancete Gerencial" },
    { name: "description", content: "Estoque mensal de bovinos por categoria: quantidade, valor por cabeça e valor contábil de Pasto e Confinamento." },
    { property: "og:title", content: "Estoque Bovinos | Balancete Gerencial" },
    { property: "og:description", content: "Saldos mensais de bovinos por categoria e regime, com evolução e comparação com o mês anterior." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(estoqueQueryOptions()),
  component: EstoqueBovinos,
});

function Variacao({ atual, anterior, label }: { atual: number; anterior: number; label: string }) {
  const v = variacaoEstoque(atual, anterior);
  if (v === null) return null;
  const Icon = v < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className={`inline-flex items-center gap-1 text-xs tabular-nums ${v < 0 ? "text-negative" : "text-positive"}`}><Icon className="size-3.5" />{v > 0 ? "+" : ""}{v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% {label}</span>;
}
function EstoqueBovinos() {
  const { data: logado } = useLogado();
  const { data: linhas } = useSuspenseQuery(estoqueQueryOptions());
  const [mesEscolhido, setMesEscolhido] = useState("");
  const [regime, setRegime] = useState<Regime | "TODOS">("TODOS");
  const [grupoPasto, setGrupoPasto] = useState<GrupoPasto | "TODOS">("TODOS");
  const [ocultarZeradas, setOcultarZeradas] = useState(true);
  const meses = mesesEstoque(linhas);
  const mes = meses.includes(mesEscolhido) ? mesEscolhido : meses[0] ?? "";
  const anterior = mes ? mesAnteriorEstoque(mes) : "";
  const saldos = filtrarGrupoPasto(linhas.filter(l => l.competencia === mes && (regime === "TODOS" || l.regime === regime)), grupoPasto);
  const saldosAnterior = filtrarGrupoPasto(linhas.filter(l => l.competencia === anterior && (regime === "TODOS" || l.regime === regime)), grupoPasto);
  const categorias = saldos.filter(l => !ocultarZeradas || l.quantidade !== 0 || l.valorContabil !== 0)
    .sort((a, b) => REGIMES.indexOf(a.regime) - REGIMES.indexOf(b.regime) || a.ordem - b.ordem || a.categoria.localeCompare(b.categoria));
  const total = resumoEstoque(saldos);
  const pct = (v: number) => total.valor ? v / total.valor * 100 : 0;
  function exportar() {
    const rows: Record<string, unknown>[] = [];
    for (const r of REGIMES) {
      if (regime !== "TODOS" && regime !== r) continue;
      for (const l of categorias.filter(l => l.regime === r)) rows.push({ Competência: mesEstoque(mes), Regime: nomeRegime(r), Grupo: grupoDoPasto(l) ? nomeGrupoPasto(grupoDoPasto(l) as GrupoPasto) : "—", Categoria: tituloCategoria(l.categoria), Quantidade: l.quantidade, "Valor por cabeça (R$)": l.valorPorCabeca, "Valor contábil (R$)": l.valorContabil, "% do valor total": pct(l.valorContabil), "Valor bruto (R$)": l.valorContabil + l.depreciacaoAcumulada, "Depreciação do mês (R$)": l.depreciacaoMes, "Depreciação acumulada (R$)": l.depreciacaoAcumulada });
      if (r === "PASTO") for (const grupo of GRUPOS_PASTO) {
        if (grupoPasto !== "TODOS" && grupoPasto !== grupo) continue;
        const saldoGrupo = resumoEstoque(saldos.filter(l => grupoDoPasto(l) === grupo));
        rows.push({ Competência: mesEstoque(mes), Regime: "Pasto", Grupo: nomeGrupoPasto(grupo), Categoria: `Subtotal ${nomeGrupoPasto(grupo)}`, Quantidade: saldoGrupo.quantidade, "Valor por cabeça (R$)": saldoGrupo.media, "Valor contábil (R$)": saldoGrupo.valor, "% do valor total": pct(saldoGrupo.valor) });
      }
      const subtotal = resumoEstoque(saldos.filter(l => l.regime === r));
      rows.push({ Competência: mesEstoque(mes), Regime: nomeRegime(r), Categoria: `Subtotal ${nomeRegime(r)}`, Quantidade: subtotal.quantidade, "Valor por cabeça (R$)": subtotal.media, "Valor contábil (R$)": subtotal.valor, "% do valor total": pct(subtotal.valor) });
    }
    rows.push({ Competência: mesEstoque(mes), Regime: "Total", Categoria: "Total geral", Quantidade: total.quantidade, "Valor por cabeça (R$)": total.media, "Valor contábil (R$)": total.valor, "% do valor total": pct(total.valor) });
    exportarPlanilha(rows, `Estoque_Bovinos_${mes.slice(0, 7)}_${regime}_${grupoPasto}.xlsx`);
  }
  return <AppLayout titulo="Estoque Bovinos" descricao="Saldo final mensal · Pasto e Confinamento" acoes={logado ? <ImportarEstoqueBovinos linhas={linhas} onImportado={setMesEscolhido} /> : undefined}>
    {!mes ? <div className="py-20 text-center"><Beef className="mx-auto mb-4 size-10 text-primary" /><h2 className="text-lg font-semibold">Nenhum estoque importado</h2><p className="mt-2 text-sm text-muted-foreground">Ainda não há saldos mensais a partir de abril/2025.</p></div> : <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 border-b border-border pb-5">
        <div className="space-y-1.5"><label htmlFor="estoque-mes" className="text-xs font-medium text-muted-foreground">Mês/Ano</label><Select value={mes} onValueChange={setMesEscolhido}><SelectTrigger id="estoque-mes" className="w-52"><SelectValue /></SelectTrigger><SelectContent>{meses.map(m => <SelectItem key={m} value={m}>{mesEstoque(m)}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><label htmlFor="estoque-regime" className="text-xs font-medium text-muted-foreground">Regime</label><Select value={regime} onValueChange={v => { if (v === "TODOS" || v === "PASTO" || v === "CONFINAMENTO") setRegime(v); }}><SelectTrigger id="estoque-regime" className="w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="TODOS">Todos</SelectItem><SelectItem value="PASTO">Pasto</SelectItem><SelectItem value="CONFINAMENTO">Confinamento</SelectItem></SelectContent></Select></div>
        <div className="space-y-1.5"><label htmlFor="estoque-grupo" className="text-xs font-medium text-muted-foreground">Grupo do pasto</label><Select value={grupoPasto} disabled={regime === "CONFINAMENTO"} onValueChange={v => { if (v === "TODOS" || v === "MACHO" || v === "FEMEA" || v === "MATRIZES") setGrupoPasto(v); }}><SelectTrigger id="estoque-grupo" className="w-60"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="TODOS">Todos</SelectItem>{GRUPOS_PASTO.map(g => <SelectItem key={g} value={g}>{nomeGrupoPasto(g)}</SelectItem>)}</SelectContent></Select></div>
        <span className="pb-2 text-xs text-muted-foreground">{meses.length} meses disponíveis</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {([{ key: "TODOS", label: "Total", Icon: Beef }, { key: "PASTO", label: "Pasto", Icon: Sprout }, { key: "CONFINAMENTO", label: "Confinamento", Icon: Warehouse }] as const).map(({ key, label, Icon }) => {
          const atuais = key === "TODOS" ? saldos : saldos.filter(l => l.regime === key);
          const anteriores = key === "TODOS" ? saldosAnterior : saldosAnterior.filter(l => l.regime === key);
          const grupo = resumoEstoque(atuais); const base = resumoEstoque(anteriores);
          const ativo = key === "TODOS" || regime === "TODOS" || regime === key;
          return <Card key={key} className={ativo ? "shadow-sm" : "bg-muted/30 shadow-none"}><CardContent className="p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold">{label}</h2><Icon className={`size-5 ${key === "CONFINAMENTO" ? "text-chart-2" : "text-primary"}`} /></div>
            <p className="text-xs text-muted-foreground">Quantidade de cabeças</p><p className="mt-1 text-2xl font-semibold tabular-nums">{ativo ? quantidadeEstoque(grupo.quantidade) : "—"}</p>
            <dl className="mt-4 space-y-2 text-sm"><div className="flex flex-wrap justify-between gap-x-2"><dt className="text-muted-foreground">Valor contábil</dt><dd className="font-semibold tabular-nums">{ativo ? moedaEstoque(grupo.valor) : "—"}</dd></div><div className="flex flex-wrap justify-between gap-x-2"><dt className="text-muted-foreground">Valor médio/cabeça</dt><dd className="tabular-nums">{ativo ? moedaEstoque(grupo.media) : "—"}</dd></div></dl>
            {!!anteriores.length && ativo && <div className="mt-4 space-y-1 border-t border-border pt-3"><p className="text-[11px] text-muted-foreground">Em relação a {mesEstoque(anterior, true)}</p><div className="flex flex-wrap gap-x-3 gap-y-1"><Variacao atual={grupo.quantidade} anterior={base.quantidade} label="cabeças" /><Variacao atual={grupo.valor} anterior={base.valor} label="valor" /></div></div>}
          </CardContent></Card>;
        })}
      </div>
      {regime !== "CONFINAMENTO" && <CartoesGruposPasto linhas={linhas} mes={mes} />}
      {regime !== "CONFINAMENTO" && (grupoPasto === "TODOS" || grupoPasto === "MATRIZES") && <DepreciacaoReprodutores linhas={linhas} mes={mes} />}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-base font-semibold">Estoque por categoria</h2><div className="flex flex-wrap items-center gap-4"><label className="flex items-center gap-2 text-xs"><Switch checked={ocultarZeradas} onCheckedChange={setOcultarZeradas} aria-label="Ocultar categorias zeradas" />Ocultar categorias zeradas</label><Button variant="outline" size="sm" onClick={exportar}><Download className="size-4" />Exportar Excel</Button></div></div>
        <div className="overflow-x-auto rounded-md border border-border bg-card"><table className="w-full min-w-[800px] text-sm">
          <thead className="bg-muted text-xs"><tr><th className="px-4 py-3 text-left">Regime</th><th className="px-4 py-3 text-left">Grupo</th><th className="px-4 py-3 text-left">Categoria</th><th className="px-4 py-3 text-right">Quantidade</th><th className="px-4 py-3 text-right">Valor por cabeça</th><th className="px-4 py-3 text-right">Valor contábil</th><th className="px-4 py-3 text-right">% do valor total</th></tr></thead>
          <tbody>{REGIMES.filter(r => regime === "TODOS" || r === regime).map(r => {
            const subtotal = resumoEstoque(saldos.filter(l => l.regime === r));
            const grupos: (GrupoPasto | null)[] = r === "PASTO" ? [...GRUPOS_PASTO.filter(g => grupoPasto === "TODOS" || g === grupoPasto), ...(saldos.some(l => l.regime === r && grupoDoPasto(l) === null) ? [null] : [])] : [null];
            return <Fragment key={r}>{grupos.map(g => <Fragment key={g ?? "sem-grupo"}>{categorias.filter(l => l.regime === r && grupoDoPasto(l) === g).map(l => <tr key={l.categoria} className="border-t border-border hover:bg-muted/40"><td className="px-4 py-2.5 text-xs text-muted-foreground">{nomeRegime(r)}</td><td className="px-4 py-2.5 text-xs text-muted-foreground">{g ? nomeGrupoPasto(g) : "—"}</td><td className="px-4 py-2.5">{tituloCategoria(l.categoria)}</td><td className="px-4 py-2.5 text-right tabular-nums">{quantidadeEstoque(l.quantidade)}</td><td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{moedaEstoque(l.valorPorCabeca)}</td><td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{moedaEstoque(l.valorContabil)}</td><td className="px-4 py-2.5 text-right tabular-nums">{pct(l.valorContabil).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</td></tr>)}
              {g && (() => { const saldoGrupo = resumoEstoque(saldos.filter(l => grupoDoPasto(l) === g)); return <tr className="border-t border-border bg-muted/50 font-medium"><td colSpan={3} className="px-4 py-2.5">Subtotal {nomeGrupoPasto(g)}</td><td className="px-4 py-2.5 text-right tabular-nums">{quantidadeEstoque(saldoGrupo.quantidade)}</td><td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{moedaEstoque(saldoGrupo.media)}</td><td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{moedaEstoque(saldoGrupo.valor)}</td><td className="px-4 py-2.5 text-right tabular-nums">{pct(saldoGrupo.valor).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</td></tr>; })()}
            </Fragment>)}
              <tr className="border-t border-border bg-secondary/50 font-semibold"><td colSpan={3} className="px-4 py-2.5">Subtotal {nomeRegime(r)}</td><td className="px-4 py-2.5 text-right tabular-nums">{quantidadeEstoque(subtotal.quantidade)}</td><td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{moedaEstoque(subtotal.media)}</td><td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{moedaEstoque(subtotal.valor)}</td><td className="px-4 py-2.5 text-right tabular-nums">{pct(subtotal.valor).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</td></tr>
            </Fragment>;
          })}</tbody>
          <tfoot className="border-t border-border bg-primary font-semibold text-primary-foreground"><tr><td colSpan={3} className="px-4 py-3">Total geral</td><td className="px-4 py-3 text-right tabular-nums">{quantidadeEstoque(total.quantidade)}</td><td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{moedaEstoque(total.media)}</td><td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{moedaEstoque(total.valor)}</td><td className="px-4 py-3 text-right tabular-nums">{pct(total.valor).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</td></tr></tfoot>
        </table></div>
      </section>
      <GraficosEstoqueBovinos linhas={filtrarGrupoPasto(linhas, grupoPasto)} categorias={categorias} meses={meses} mes={mes} regime={regime} />
      {regime !== "CONFINAMENTO" && <GraficoCustoPasto linhas={linhas} meses={meses} mes={mes} />}
    </div>}
  </AppLayout>;
}
