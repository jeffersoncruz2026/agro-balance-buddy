import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { colunasAjustes } from "@/lib/ajustes";
import { exportarPdfPaisagem } from "@/lib/imprimir";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LINHAS,
  MESES,
  montarRelatorio,
  safraDe,
  safraLabel,
  type AggRow,
  type Ajuste,
  type Valores,
} from "@/lib/balancete";
import { exportarPlanilha } from "@/lib/excel";
import { Download, FileDown } from "lucide-react";

export const Route = createFileRoute("/_authenticated/comparativo")({
  head: () => ({
    meta: [
      { title: "Comparativo Mensal | Grupo Agropecuário" },
      {
        name: "description",
        content:
          "Comparativo mensal das atividades operacionais: resultado de cada mês isolado e acumulado da safra por linha de negócio.",
      },
      { property: "og:title", content: "Comparativo Mensal" },
      {
        property: "og:description",
        content: "Resultado mês a mês e acumulado da safra por linha de negócio.",
      },
    ],
  }),
  component: Comparativo,
});

const hoje = new Date();

/** Indicadores exibidos para cada atividade, na ordem do modelo. */
const INDICADORES: { key: keyof Valores; label: string; destaque?: boolean; saldo?: boolean }[] = [
  { key: "receitaBruta", label: "Receita Bruta" },
  { key: "impostosDevAbat", label: "(-) Impostos / Devoluções / Abatimentos" },
  { key: "receitaLiquida", label: "Receita Líquida" },
  { key: "hedge", label: "Hedge (+/-)" },
  { key: "cpv", label: "(-) CPV / CMV" },
  { key: "lucroBruto", label: "Lucro Bruto", destaque: true },
  { key: "despAdm", label: "(-) Despesas Administrativas" },
  { key: "despTrib", label: "(-) Despesas Tributárias" },
  { key: "despVendas", label: "(-) Despesas de Vendas" },
  { key: "saldo", label: "Resultado da Atividade (Saldo)", destaque: true, saldo: true },
];

/** Valor inteiro em R$, com negativos entre parênteses (padrão do relatório). */
function formatInt(v: number): string {
  if (!v || Math.abs(v) < 0.5) return "-";
  const s = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.abs(v));
  return v < 0 ? `(${s})` : s;
}

function formatMargem(saldo: number, receitaLiquida: number): string {
  if (!receitaLiquida) return "-";
  const p = (saldo / receitaLiquida) * 100;
  const s = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.abs(p));
  return p < 0 ? `(${s}%)` : `${s}%`;
}

/** Variação % do ano-safra atual contra o anterior; "-" quando não há base de comparação. */
function formatVar(atual: number, anterior: number): string {
  if (!anterior || Math.abs(anterior) < 0.5) return "-";
  const p = ((atual - anterior) / Math.abs(anterior)) * 100;
  const s = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.abs(p));
  return p < 0 ? `-${s}%` : `+${s}%`;
}

/** Rótulo curto do ano-safra: 2026 → "26/27". */
const safraCurta = (s: number) => `${String(s).slice(2)}/${String(s + 1).slice(2)}`;

function Comparativo() {
  const cfg = useQuery({
    queryKey: ["configuracoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("configuracoes").select("*").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const inicioSafra = cfg.data?.safra_start_month ?? 4;

  const safraPadrao = safraDe(hoje.getFullYear(), hoje.getMonth() + 1, inicioSafra);
  const [safra, setSafra] = useState(safraPadrao);
  const [mesFinal, setMesFinal] = useState(hoje.getMonth() + 1);

  /** Meses na ordem do ano-safra (Abril → Março, conforme configuração). */
  const mesesOrdem = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ((inicioSafra - 1 + i) % 12) + 1),
    [inicioSafra],
  );
  /** Do início da safra até o mês comparado. */
  const meses = useMemo(
    () => mesesOrdem.slice(0, mesesOrdem.indexOf(mesFinal) + 1),
    [mesesOrdem, mesFinal],
  );
  const anoCivil = (m: number) => (m >= inicioSafra ? safra : safra + 1);
  const rotuloMes = (m: number) => `${MESES[m - 1].slice(0, 3)}/${String(anoCivil(m)).slice(2)}`;

  /** Ano-safra anterior ao lado do atual, nessa ordem em todas as colunas. */
  const safras = useMemo(() => [safra - 1, safra], [safra]);
  const mesCurto = (m: number) => (MESES[m - 1] ?? "").slice(0, 3);

  const mesComparado = meses[meses.length - 1];
  const mesBase = meses.length > 1 ? meses[meses.length - 2] : undefined;

  /** Para cada mês: agregado da base + rateios vigentes naquele mês. */
  const dadosQ = useQuery({
    queryKey: ["comparativo", safra, meses.join(",")],
    enabled: meses.length > 0,
    placeholderData: (prev) => prev,
    queryFn: async () =>
      Promise.all(
        meses.map(async (m) => {
          const ano = m >= inicioSafra ? safra : safra + 1;
          const [agg, adm, trib] = await Promise.all([
            supabase.rpc("balancete_periodo", { p_meses: [m], p_safra: safra }),
            supabase.rpc("rateio_adm_vigente", { p_ano: ano, p_mes: m }),
            supabase.rpc("rateio_trib_vigente", { p_ano: ano, p_mes: m }),
          ]);
          if (agg.error) throw agg.error;
          if (adm.error) throw adm.error;
          if (trib.error) throw trib.error;
          const rows = ((agg.data ?? []) as unknown as AggRow[]).map((r) => ({
            ...r,
            valor: Number(r.valor),
            qtd: Number(r.qtd),
          }));
          const rateioAdm: Record<string, number> = {};
          for (const r of adm.data ?? []) rateioAdm[r.linha_negocio] = Number(r.percentual);
          const rateioTrib: Record<string, number> = {};
          for (const r of trib.data ?? []) rateioTrib[r.linha_negocio] = Number(r.percentual);
          return { mes: m, rows, rateioAdm, rateioTrib };
        }),
      ),
  });

  const ajustesQ = useQuery({
    queryKey: ["ajustes-safras", safra],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ajustes")
        .select(await colunasAjustes())
        .in("safra_ano", [safra - 1, safra]);
      if (error) throw error;
      return (data ?? []) as unknown as Ajuste[];
    },
  });

  /** Valores de cada mês isolado, por atividade (linhas + TOTAL) e ano-safra. */
  const porMes = useMemo(() => {
    const out: { mes: number; porAtividade: Record<string, Record<number, Valores>> }[] = [];
    for (const d of dadosQ.data ?? []) {
      const ajustes = (ajustesQ.data ?? []).filter((a) => a.mes === d.mes);
      // Mesmos percentuais de rateio para os dois anos, como no Balancete Gerencial.
      const rel = montarRelatorio(d.rows, safras, {}, d.rateioAdm, d.rateioTrib, ajustes);
      const porAtividade: Record<string, Record<number, Valores>> = {};
      for (const l of rel.linhas) porAtividade[l.linha] = l.valores;
      porAtividade.TOTAL = rel.total;
      out.push({ mes: d.mes, porAtividade });
    }
    return out;
  }, [dadosQ.data, ajustesQ.data, safras]);

  const atividades = [...LINHAS, "TOTAL"];
  const valor = (mesIdx: number, atividade: string, key: keyof Valores, s: number) =>
    porMes[mesIdx]?.porAtividade[atividade]?.[s]?.[key] ?? 0;
  const acumulado = (atividade: string, key: keyof Valores, s: number) =>
    porMes.reduce((a, m) => a + (m.porAtividade[atividade]?.[s]?.[key] ?? 0), 0);

  function exportarExcel() {
    const rows: Record<string, unknown>[] = [];
    for (const at of atividades) {
      for (const ind of INDICADORES) {
        const row: Record<string, unknown> = { Atividade: at, Indicador: ind.label };
        porMes.forEach((m, i) => {
          for (const s of safras)
            row[`${mesCurto(m.mes)} ${safraCurta(s)}`] = Math.round(valor(i, at, ind.key, s));
        });
        for (const s of safras)
          row[`Acumulado ${safraCurta(s)}`] = Math.round(acumulado(at, ind.key, s));
        const ant = acumulado(at, ind.key, safra - 1);
        row["Var. %"] =
          Math.abs(ant) < 0.5 ? null : (acumulado(at, ind.key, safra) - ant) / Math.abs(ant);
        rows.push(row);
      }
      const margem: Record<string, unknown> = {
        Atividade: at,
        Indicador: "Margem do Resultado (% Rec. Líquida)",
      };
      porMes.forEach((m, i) => {
        for (const s of safras) {
          const rl = valor(i, at, "receitaLiquida", s);
          margem[`${mesCurto(m.mes)} ${safraCurta(s)}`] = rl ? valor(i, at, "saldo", s) / rl : null;
        }
      });
      for (const s of safras) {
        const rlAc = acumulado(at, "receitaLiquida", s);
        margem[`Acumulado ${safraCurta(s)}`] = rlAc ? acumulado(at, "saldo", s) / rlAc : null;
      }
      margem["Var. %"] = null;
      rows.push(margem);
    }
    exportarPlanilha(rows, `Comparativo_${safra}-${safra + 1}.xlsx`);
  }

  const totalColunas = porMes.length * 2 + 4;
  /** Coluna do ano anterior: mais discreta e com divisória separando os meses. */
  const clsSafra = (s: number) =>
    s === safra ? "" : "border-l border-border bg-muted/40 text-muted-foreground";

  const carregando = dadosQ.isLoading || ajustesQ.isLoading;

  return (
    <AppLayout
      titulo="Comparativo"
      descricao={`Comparativo mensal das atividades operacionais — safra ${safraLabel(safra)} × ${safraLabel(safra - 1)} · mês isolado e acumulado`}
      ocultarCabecalhoImpressao
      acoes={
        <>
          <Button variant="outline" onClick={exportarPdfPaisagem} disabled={!porMes.length}>
            <FileDown className="size-4" /> Exportar PDF
          </Button>
          <Button onClick={exportarExcel} disabled={!porMes.length}>
            <Download className="size-4" /> Exportar Excel
          </Button>
        </>
      }
    >
      <Card className="mb-6 print:hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Período</CardTitle>
        </CardHeader>
        <CardContent className="report-filters grid grid-cols-1 items-end gap-3 sm:flex sm:flex-wrap">
          <div>
            <label className="text-xs text-muted-foreground">Ano-safra</label>
            <Select value={String(safra)} onValueChange={(v) => setSafra(Number(v))}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 9 }, (_, i) => safraPadrao + 2 - i).map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {safraLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Mês comparado (atual)</label>
            <Select value={String(mesFinal)} onValueChange={(v) => setMesFinal(Number(v))}>
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {mesesOrdem.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {MESES[m - 1]}/{String(anoCivil(m)).slice(2)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="pb-2 text-xs text-muted-foreground">
            Exibe cada mês de {rotuloMes(mesesOrdem[0])} até {rotuloMes(mesFinal)} isoladamente, com o
            mesmo mês da safra {safraLabel(safra - 1)} ao lado, e o acumulado das duas safras no
            final.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="mb-3">
            <h2 className="font-display text-base font-semibold text-primary">
              COMPARATIVO MENSAL DAS ATIVIDADES OPERACIONAIS – SAFRA {safraLabel(safra)} × {safraLabel(safra - 1)}
            </h2>
            <div className="mt-1 grid w-fit grid-cols-[auto_auto] gap-x-4 text-xs">
              <span className="font-medium">Mês base (anterior):</span>
              <span className="rounded bg-sidebar-primary px-2 text-center font-semibold text-sidebar-primary-foreground">
                {mesBase ? rotuloMes(mesBase) : "-"}
              </span>
              <span className="font-medium">Mês comparado (atual):</span>
              <span className="mt-0.5 rounded bg-sidebar-primary px-2 text-center font-semibold text-sidebar-primary-foreground">
                {mesComparado ? rotuloMes(mesComparado) : "-"}
              </span>
            </div>
          </div>

          {carregando && (
            <p className="py-6 text-center text-sm text-muted-foreground">Carregando…</p>
          )}

          {!carregando && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs print:text-[7px]">
                <thead>
                  <tr className="bg-primary text-primary-foreground">
                    <th
                      rowSpan={2}
                      className="sticky left-0 z-10 min-w-40 bg-primary px-2 py-1.5 text-center font-semibold sm:min-w-64 print:min-w-0"
                    >
                      Atividade / Indicador
                    </th>
                    {porMes.map((m) => (
                      <th
                        key={m.mes}
                        colSpan={2}
                        className="border-l border-primary-foreground/30 px-2 pt-1.5 text-center font-semibold whitespace-nowrap print:px-1"
                      >
                        {mesCurto(m.mes)}
                      </th>
                    ))}
                    <th
                      colSpan={3}
                      className="border-l border-primary-foreground/30 px-2 pt-1.5 text-center font-semibold print:px-1"
                    >
                      Acumulado
                    </th>
                  </tr>
                  <tr className="bg-primary text-[10px] text-primary-foreground print:text-[6px]">
                    {porMes.map((m) =>
                      safras.map((s) => (
                        <th
                          key={`${m.mes}-${s}`}
                          className={`px-2 pb-1.5 text-right whitespace-nowrap print:px-1 ${s === safra ? "font-semibold" : "border-l border-primary-foreground/30 font-normal opacity-80"}`}
                        >
                          {safraCurta(s)}
                        </th>
                      )),
                    )}
                    {safras.map((s) => (
                      <th
                        key={s}
                        className={`px-2 pb-1.5 text-right whitespace-nowrap print:px-1 ${s === safra ? "font-semibold" : "border-l border-primary-foreground/30 font-normal opacity-80"}`}
                      >
                        {safraCurta(s)}
                      </th>
                    ))}
                    <th className="px-2 pb-1.5 text-right font-semibold whitespace-nowrap print:px-1">
                      Var. %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {atividades.map((at) => (
                    <Fragment key={at}>
                      <tr>
                        <td colSpan={totalColunas} className="pt-4" />
                      </tr>
                      <tr className={at === "TOTAL" ? "bg-primary/15" : "bg-accent"}>
                        <td
                          colSpan={totalColunas}
                          className={`sticky left-0 border-l-4 px-2 py-1 font-semibold ${at === "TOTAL" ? "border-primary text-primary" : "border-sidebar-primary text-accent-foreground"}`}
                        >
                          {at}
                        </td>
                      </tr>
                      {INDICADORES.map((ind) => (
                        <tr
                          key={ind.key}
                          className={`hover:bg-muted/50 ${ind.saldo ? "border-t border-primary" : ""} ${ind.destaque ? "font-semibold" : ""}`}
                        >
                          <td className="sticky left-0 bg-card px-2 py-0.5 sm:whitespace-nowrap">
                            {ind.label}
                          </td>
                          {porMes.map((m, i) =>
                            safras.map((s) => (
                              <td
                                key={`${m.mes}-${s}`}
                                className={`num px-2 py-0.5 text-right whitespace-nowrap print:px-1 ${clsSafra(s)}`}
                              >
                                {formatInt(valor(i, at, ind.key, s))}
                              </td>
                            )),
                          )}
                          {safras.map((s) => (
                            <td
                              key={s}
                              className={`num px-2 py-0.5 text-right font-semibold whitespace-nowrap print:px-1 ${clsSafra(s)}`}
                            >
                              {formatInt(acumulado(at, ind.key, s))}
                            </td>
                          ))}
                          <td className="num px-2 py-0.5 text-right whitespace-nowrap print:px-1">
                            {formatVar(acumulado(at, ind.key, safra), acumulado(at, ind.key, safra - 1))}
                          </td>
                        </tr>
                      ))}
                      <tr className="italic">
                        <td className="sticky left-0 bg-card px-2 py-0.5 sm:whitespace-nowrap">
                          Margem do Resultado (% Rec. Líquida)
                        </td>
                        {porMes.map((m, i) =>
                          safras.map((s) => (
                            <td
                              key={`${m.mes}-${s}`}
                              className={`num px-2 py-0.5 text-right whitespace-nowrap print:px-1 ${clsSafra(s)}`}
                            >
                              {formatMargem(
                                valor(i, at, "saldo", s),
                                valor(i, at, "receitaLiquida", s),
                              )}
                            </td>
                          )),
                        )}
                        {safras.map((s) => (
                          <td
                            key={s}
                            className={`num px-2 py-0.5 text-right whitespace-nowrap print:px-1 ${clsSafra(s)}`}
                          >
                            {formatMargem(
                              acumulado(at, "saldo", s),
                              acumulado(at, "receitaLiquida", s),
                            )}
                          </td>
                        ))}
                        <td />
                      </tr>
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
}
