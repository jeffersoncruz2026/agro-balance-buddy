import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ChartCandlestick, Download, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImportarRelatorioHedge } from "@/components/hedge/ImportarRelatorioHedge";
import { HedgeVisaoGeral } from "@/components/hedge/HedgeVisaoGeral";
import { HedgePecuaria } from "@/components/hedge/HedgePecuaria";
import { HedgeAgricultura, HedgeEvolucao, HedgeFluxo } from "@/components/hedge/HedgeOutras";
import { useLogado } from "@/hooks/useSessao";
import { BUCKET_HEDGE, hedgeDadosOptions, hedgeRelatoriosOptions } from "@/lib/hedge-dados";
import { indicadoresHedge, mesHedge } from "@/lib/hedge";

export const Route = createFileRoute("/_authenticated/hedge")({
  head: () => ({ meta: [
    { title: "Hedge | Balancete Gerencial" },
    { name: "description", content: "Análise e resultado do hedge de Boi Gordo, Soja e Milho a partir do Relatório Mensal de Hedge." },
    { property: "og:title", content: "Hedge | Balancete Gerencial" },
    { property: "og:description", content: "Posição, cobertura, abates, resultado e fluxo de recursos do hedge de Boi Gordo, Soja e Milho." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Hedge,
});

function Hedge() {
  const { data: logado, isPending: verificando } = useLogado();
  const relatoriosQuery = useQuery({ ...hedgeRelatoriosOptions(), enabled: !!logado });
  const relatorios = relatoriosQuery.data ?? [];
  const [escolhido, setEscolhido] = useState("");
  const [aba, setAba] = useState("visao");
  const [baixando, setBaixando] = useState(false);
  const atual = relatorios.find(r => r.id === escolhido) ?? relatorios[0];
  const anterior = atual ? relatorios.find(r => r.competencia < atual.competencia) : undefined;
  const dadosQuery = useQuery({ ...hedgeDadosOptions(atual?.id ?? ""), enabled: !!atual });
  const anteriorQuery = useQuery({ ...hedgeDadosOptions(anterior?.id ?? ""), enabled: !!anterior });
  const temEvolucao = relatorios.length >= 2;
  const todos = useQueries({ queries: relatorios.map(r => ({ ...hedgeDadosOptions(r.id), enabled: temEvolucao && aba === "evolucao" })) });
  const dados = dadosQuery.data;
  const ind = dados && atual ? indicadoresHedge(dados, atual.competencia) : null;
  const indAnterior = anteriorQuery.data && anterior ? indicadoresHedge(anteriorQuery.data, anterior.competencia) : null;
  const serie = relatorios.flatMap((r, i) => { const d = todos[i]?.data; return d ? [{ competencia: r.competencia, ind: indicadoresHedge(d, r.competencia) }] : []; }).reverse();
  const abaAtiva = aba === "evolucao" && !temEvolucao ? "visao" : aba;

  async function baixar() {
    if (!atual?.arquivo_path) return;
    setBaixando(true);
    const { data, error } = await supabase.storage.from(BUCKET_HEDGE).createSignedUrl(atual.arquivo_path, 60, { download: atual.arquivo_nome ?? `Relatorio_Hedge_${atual.competencia.slice(0, 7)}.pdf` });
    setBaixando(false);
    if (error || !data) { toast.error("Não foi possível baixar o PDF deste relatório."); return; }
    const link = document.createElement("a");
    link.href = data.signedUrl; link.rel = "noopener"; document.body.appendChild(link); link.click(); link.remove();
  }

  return <AppLayout titulo="Hedge" descricao="Boi Gordo, Soja e Milho · Relatório Mensal de Hedge" acoes={logado ? <ImportarRelatorioHedge relatorios={relatorios} onImportado={setEscolhido} /> : undefined}>
    {verificando || (logado && relatoriosQuery.isPending) ? <div role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Carregando relatórios…</div>
      : !logado ? <div className="py-20 text-center"><ShieldCheck className="mx-auto mb-4 size-10 text-primary" /><h2 className="text-lg font-semibold">Entre para consultar o Hedge</h2><p className="mt-2 text-sm text-muted-foreground">Esta guia é restrita a usuários com cadastro aprovado.</p><Button asChild className="mt-5"><Link to="/auth">Entrar</Link></Button></div>
      : relatoriosQuery.isError ? <p role="alert" className="py-20 text-center text-sm text-destructive">Não foi possível carregar os relatórios de hedge. Recarregue a página.</p>
      : !atual ? <div className="py-20 text-center"><ChartCandlestick className="mx-auto mb-4 size-10 text-primary" /><h2 className="text-lg font-semibold">Nenhum relatório de hedge importado</h2><p className="mt-2 text-sm text-muted-foreground">Use “Importar relatório” para enviar o PDF mensal da consultoria.</p></div>
      : <div className="space-y-6">
        <div className="report-filters grid grid-cols-1 items-end gap-4 border-b border-border pb-5 sm:flex sm:flex-wrap">
          <div className="space-y-1.5"><label htmlFor="hedge-relatorio" className="text-xs font-medium text-muted-foreground">Relatório</label>
            <Select value={atual.id} onValueChange={setEscolhido}><SelectTrigger id="hedge-relatorio" className="w-52"><SelectValue /></SelectTrigger><SelectContent>{relatorios.map(r => <SelectItem key={r.id} value={r.id}>{mesHedge(r.competencia, true)}</SelectItem>)}</SelectContent></Select></div>
          <p className="pb-2 text-xs text-muted-foreground">{anterior ? `Comparado com o relatório de ${mesHedge(anterior.competencia, true)}` : "Sem relatório anterior para comparação"}</p>
          {atual.arquivo_path && <Button variant="outline" onClick={baixar} disabled={baixando} className="sm:ml-auto">{baixando ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Baixar PDF original</Button>}
        </div>
        {dadosQuery.isError ? <p role="alert" className="py-16 text-center text-sm text-destructive">Não foi possível carregar os dados deste relatório. Recarregue a página.</p>
          : !dados || !ind ? <div role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Carregando dados do relatório…</div>
          : <Tabs value={abaAtiva} onValueChange={setAba}>
            <TabsList className="h-auto max-w-full justify-start"><TabsTrigger value="visao">Visão Geral</TabsTrigger><TabsTrigger value="pecuaria">Pecuária (Boi Gordo)</TabsTrigger><TabsTrigger value="agricultura">Agricultura (Soja e Milho)</TabsTrigger><TabsTrigger value="fluxo">Fluxo de Recursos</TabsTrigger>{temEvolucao && <TabsTrigger value="evolucao">Evolução</TabsTrigger>}</TabsList>
            <TabsContent value="visao" className="mt-6"><HedgeVisaoGeral dados={dados} ind={ind} anterior={indAnterior} competencia={atual.competencia} mesAnterior={anterior?.competencia ?? null} /></TabsContent>
            <TabsContent value="pecuaria" className="mt-6"><HedgePecuaria dados={dados} /></TabsContent>
            <TabsContent value="agricultura" className="mt-6"><HedgeAgricultura dados={dados} /></TabsContent>
            <TabsContent value="fluxo" className="mt-6"><HedgeFluxo dados={dados} /></TabsContent>
            {temEvolucao && <TabsContent value="evolucao" className="mt-6">{serie.length < relatorios.length ? <div role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Carregando histórico…</div> : <HedgeEvolucao serie={serie} />}</TabsContent>}
          </Tabs>}
      </div>}
  </AppLayout>;
}
