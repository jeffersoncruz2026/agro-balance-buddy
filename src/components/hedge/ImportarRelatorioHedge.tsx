import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BUCKET_HEDGE, type RelatorioHedge } from "@/lib/hedge-dados";
import { ORDEM_TABELAS, TABELAS_HEDGE, checagensHedge, competenciaDoNome, mesHedge, numeroBR, prepararImportacaoHedge, type Campo, type HedgeExtracao, type TabelaHedge } from "@/lib/hedge";

type Linha = Record<string, string | number | boolean | null>;
const numeroTexto = (v: number, campo: Campo) => v.toLocaleString("pt-BR", { maximumFractionDigits: campo.tipo === "int" ? 0 : 4 });

function Celula({ campo, valor, onChange, rotulo }: { campo: Campo; valor: Linha[string]; onChange: (v: Linha[string]) => void; rotulo: string }) {
  const base = "h-8 w-full min-w-24 rounded border border-transparent bg-transparent px-2 text-sm hover:border-border focus:border-ring focus:bg-background focus:outline-hidden";
  if (campo.opcoes) return <select aria-label={rotulo} className={base} value={typeof valor === "string" ? valor : ""} onChange={e => onChange(e.target.value || null)}><option value="">—</option>{campo.opcoes.map(o => <option key={o} value={o}>{o}</option>)}</select>;
  if (campo.tipo === "bool") return <input type="checkbox" aria-label={rotulo} className="size-4" checked={valor === true} onChange={e => onChange(e.target.checked)} />;
  if (campo.tipo === "data") return <input type="date" aria-label={rotulo} className={base} value={typeof valor === "string" ? valor : ""} onChange={e => onChange(e.target.value || null)} />;
  if (campo.tipo === "mes") return <input type="month" aria-label={rotulo} className={base} value={typeof valor === "string" ? valor.slice(0, 7) : ""} onChange={e => onChange(e.target.value ? `${e.target.value}-01` : null)} />;
  if (campo.tipo === "texto") return <input aria-label={rotulo} className={base} defaultValue={typeof valor === "string" ? valor : ""} onBlur={e => onChange(e.target.value.trim() || null)} />;
  return <input aria-label={rotulo} inputMode="decimal" className={`${base} text-right tabular-nums`} key={String(valor)} defaultValue={typeof valor === "number" ? numeroTexto(valor, campo) : ""}
    onBlur={e => { const n = numeroBR(e.target.value); onChange(n == null ? null : campo.tipo === "int" ? Math.round(n) : n); }} />;
}

export function ImportarRelatorioHedge({ relatorios, onImportado }: { relatorios: RelatorioHedge[]; onImportado: (id: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [caminho, setCaminho] = useState<string | null>(null);
  const [competencia, setCompetencia] = useState("");
  const [extracao, setExtracao] = useState<HedgeExtracao | null>(null);
  const [lendo, setLendo] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [erro, setErro] = useState("");
  const [arrastando, setArrastando] = useState(false);
  const [confirmarTroca, setConfirmarTroca] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const leitura = useRef(0);
  const cancelar = useRef<AbortController | null>(null);
  const qc = useQueryClient();

  useEffect(() => {
    if (!lendo) return;
    const inicio = Date.now();
    const t = setInterval(() => setSegundos(Math.round((Date.now() - inicio) / 1000)), 1000);
    return () => clearInterval(t);
  }, [lendo]);

  async function ler(file: File) {
    const id = ++leitura.current;
    setErro(""); setExtracao(null); setArquivo(file); setSegundos(0);
    if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) { setErro("Selecione o relatório em PDF."); return; }
    if (file.size > 20 * 1024 * 1024) { setErro("O PDF precisa ter até 20 MB."); return; }
    const sugerida = competenciaDoNome(file.name);
    setCompetencia(sugerida ?? "");
    setLendo(true);
    const path = `${crypto.randomUUID()}.pdf`;
    const controle = new AbortController();
    cancelar.current = controle;
    try {
      const { error: erroEnvio } = await supabase.storage.from(BUCKET_HEDGE).upload(path, file, { contentType: "application/pdf" });
      if (erroEnvio) throw new Error("Não foi possível enviar o PDF. Tente novamente.");
      if (id !== leitura.current) { void supabase.storage.from(BUCKET_HEDGE).remove([path]); return; }
      setCaminho(path);
      const { data: sessao } = await supabase.auth.getSession();
      const resposta = await fetch("/api/hedge-extrair", { method: "POST", signal: controle.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessao.session?.access_token ?? ""}` }, body: JSON.stringify({ path, nome: file.name }) });
      if (!resposta.ok || !resposta.body) throw new Error(resposta.status === 401 || resposta.status === 403 ? "Sua sessão não permite importar relatórios. Entre novamente." : "Não foi possível iniciar a leitura do relatório.");
      const leitor = resposta.body.getReader();
      const decodificador = new TextDecoder();
      let resto = "";
      let dados: HedgeExtracao | null = null;
      for (;;) {
        const { done, value } = await leitor.read();
        resto += decodificador.decode(value, { stream: !done });
        const linhas = resto.split("\n");
        resto = linhas.pop() ?? "";
        for (const linha of linhas) {
          if (!linha.trim()) continue;
          const msg = JSON.parse(linha) as { t: string; msg?: string; dados?: HedgeExtracao };
          if (msg.t === "erro") throw new Error(msg.msg ?? "Não foi possível ler o relatório.");
          if (msg.t === "ok" && msg.dados) dados = msg.dados;
        }
        if (done) break;
      }
      if (id !== leitura.current) return;
      if (!dados) throw new Error("A leitura foi interrompida antes de terminar. Tente novamente.");
      setExtracao(dados);
      if (!sugerida && dados.competencia) setCompetencia(dados.competencia.slice(0, 7) + "-01");
    } catch (e) {
      if (id === leitura.current) setErro(e instanceof Error && e.name !== "AbortError" ? e.message : "Leitura cancelada.");
    } finally { if (id === leitura.current) setLendo(false); }
  }

  function editar(tabela: TabelaHedge, i: number, key: string, valor: Linha[string]) {
    setExtracao(atual => atual && ({ ...atual, [tabela]: (atual[tabela] as Linha[]).map((l, j) => j === i ? { ...l, [key]: valor } : l) }) as HedgeExtracao);
  }
  function remover(tabela: TabelaHedge, i: number) {
    setExtracao(atual => atual && ({ ...atual, [tabela]: (atual[tabela] as Linha[]).filter((_, j) => j !== i) }) as HedgeExtracao);
  }

  const existente = relatorios.find(r => r.competencia === competencia);
  const gravar = useMutation({
    mutationFn: async (substituir: boolean) => {
      if (!extracao || !arquivo || !caminho || !competencia) throw new Error("Leia um relatório e informe a competência.");
      const { data, error } = await supabase.rpc("importar_relatorio_hedge", {
        p_competencia: competencia, p_arquivo_path: caminho, p_arquivo_nome: arquivo.name,
        p_dados: prepararImportacaoHedge(extracao) as unknown as Json, p_substituir: substituir,
      });
      if (error) throw new Error(error.message.includes("RELATORIO_EXISTENTE") ? "Já existe um relatório dessa competência." : "Não foi possível gravar o relatório. Nada foi alterado.");
      if (substituir && existente?.arquivo_path && existente.arquivo_path !== caminho) void supabase.storage.from(BUCKET_HEDGE).remove([existente.arquivo_path]);
      return data;
    },
    onSuccess: async (id) => {
      await qc.invalidateQueries({ queryKey: ["hedge"] });
      toast.success(`Relatório de ${mesHedge(competencia, true)} importado.`);
      onImportado(id);
      limpar(false); setAberto(false);
    },
    onError: e => setErro(e.message),
  });

  function limpar(apagarArquivo: boolean) {
    leitura.current++; cancelar.current?.abort();
    if (apagarArquivo && caminho) void supabase.storage.from(BUCKET_HEDGE).remove([caminho]);
    setArquivo(null); setCaminho(null); setExtracao(null); setErro(""); setLendo(false); setCompetencia(""); setConfirmarTroca(false);
  }
  function abrir(valor: boolean) {
    if (gravar.isPending) return;
    if (!valor) limpar(true);
    setAberto(valor);
  }
  const checagens = extracao ? checagensHedge(extracao) : [];
  const alertas = checagens.filter(x => !x.ok).length;

  return <>
    <Button onClick={() => abrir(true)}><Upload className="size-4" />Importar relatório</Button>
    <Dialog open={aberto} onOpenChange={abrir}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader><DialogTitle>Importar relatório de hedge</DialogTitle><DialogDescription>Relatório Mensal de Hedge em PDF · Boi Gordo, Soja e Milho</DialogDescription></DialogHeader>
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" aria-label="PDF do relatório de hedge" disabled={lendo || gravar.isPending}
          onChange={e => { const f = e.target.files?.[0]; if (f) { if (caminho) void supabase.storage.from(BUCKET_HEDGE).remove([caminho]); void ler(f); } e.target.value = ""; }} />
        {!extracao && <div onDragOver={e => { e.preventDefault(); if (!lendo) setArrastando(true); }} onDragLeave={() => setArrastando(false)}
          onDrop={e => { e.preventDefault(); setArrastando(false); const f = e.dataTransfer.files[0]; if (f && !lendo) void ler(f); }}
          className={`flex flex-col items-center gap-3 rounded-md border-2 border-dashed px-4 py-8 text-center ${arrastando ? "border-primary bg-secondary" : "border-border bg-muted/30"}`}>
          {lendo ? <Loader2 className="size-8 animate-spin text-primary" /> : <FileText className="size-8 text-primary" />}
          <p className="max-w-full text-sm font-medium break-all">{arquivo?.name ?? "Arraste o PDF do relatório aqui"}</p>
          {lendo ? <div role="status" className="space-y-1 text-sm text-muted-foreground"><p>Lendo o relatório com IA… {Math.floor(segundos / 60)}:{String(segundos % 60).padStart(2, "0")}</p><p className="text-xs">A leitura completa costuma levar de 3 a 5 minutos. Mantenha esta janela aberta.</p></div>
            : <><Button variant="outline" onClick={() => input.current?.click()}>{arquivo ? "Trocar arquivo" : "Selecionar arquivo"}</Button><span className="text-xs text-muted-foreground">PDF de até 20 MB</span></>}
        </div>}
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        {extracao && <div className="space-y-5">
          <div className="grid grid-cols-1 items-end gap-3 sm:flex sm:flex-wrap sm:justify-between">
            <div className="space-y-1.5"><label htmlFor="hedge-competencia" className="block text-xs font-medium text-muted-foreground">Competência do relatório</label>
              <input id="hedge-competencia" type="month" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm sm:w-48" value={competencia.slice(0, 7)} onChange={e => setCompetencia(e.target.value ? `${e.target.value}-01` : "")} /></div>
            <div className="flex min-w-0 items-center gap-2 text-sm"><FileText className="size-4 shrink-0 text-muted-foreground" /><span className="min-w-0 truncate">{arquivo?.name}</span><Button variant="ghost" size="sm" onClick={() => input.current?.click()}>Trocar</Button></div>
          </div>
          {existente && <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">Já existe um relatório de {mesHedge(competencia, true)}. Ao confirmar, você poderá substituí-lo.</p>}
          <section><h3 className="mb-2 text-sm font-semibold">Checagens automáticas · {alertas ? `${alertas} ${alertas === 1 ? "alerta" : "alertas"}` : "tudo conferido"}</h3>
            <ul className="divide-y divide-border rounded-md border border-border">{checagens.map(x => <li key={x.titulo} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2 p-2.5 text-sm">
              {x.ok ? <CheckCircle2 className="mt-0.5 size-4 text-positive" aria-label="Conferido" /> : <AlertTriangle className="mt-0.5 size-4 text-chart-2" aria-label="Atenção" />}
              <div className="min-w-0"><p className="font-medium">{x.titulo}</p><p className="text-xs text-muted-foreground tabular-nums">{x.detalhe}</p></div></li>)}</ul></section>
          <section><h3 className="mb-1 text-sm font-semibold">Dados lidos</h3><p className="mb-2 text-xs text-muted-foreground">Abra uma tabela para conferir. Clique em qualquer célula para corrigir antes de gravar.</p>
            <Accordion type="single" collapsible className="rounded-md border border-border px-3">{ORDEM_TABELAS.map(tabela => {
              const linhas = extracao[tabela] as Linha[]; const { titulo, campos } = TABELAS_HEDGE[tabela];
              return <AccordionItem key={tabela} value={tabela}><AccordionTrigger className="text-sm"><span className="min-w-0 text-left">{titulo} <span className="font-normal text-muted-foreground">· {linhas.length} {linhas.length === 1 ? "linha" : "linhas"}</span></span></AccordionTrigger>
                <AccordionContent><div className="max-h-80 overflow-auto rounded-md border border-border"><table className="w-max min-w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-muted text-xs"><tr>{campos.map(campo => <th key={campo.key} className="px-2 py-2 text-left font-semibold whitespace-nowrap">{campo.label}</th>)}<th className="w-10" /></tr></thead>
                  <tbody>{linhas.map((l, i) => <tr key={i} className="border-t border-border">{campos.map(campo => <td key={campo.key} className="px-1 py-0.5"><Celula campo={campo} valor={l[campo.key] ?? null} rotulo={`${campo.label}, linha ${i + 1}`} onChange={v => editar(tabela, i, campo.key, v)} /></td>)}
                    <td className="px-1"><Button variant="ghost" size="icon" className="size-8" aria-label={`Excluir linha ${i + 1}`} onClick={() => remover(tabela, i)}><Trash2 className="size-4" /></Button></td></tr>)}</tbody>
                </table></div></AccordionContent></AccordionItem>;
            })}</Accordion></section>
        </div>}
        <DialogFooter><Button variant="outline" onClick={() => abrir(false)} disabled={gravar.isPending}>Cancelar</Button>
          <Button disabled={!extracao || !competencia || lendo || gravar.isPending} onClick={() => existente ? setConfirmarTroca(true) : gravar.mutate(false)}>{gravar.isPending && <Loader2 className="size-4 animate-spin" />}{gravar.isPending ? "Gravando…" : "Confirmar importação"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <AlertDialog open={confirmarTroca} onOpenChange={setConfirmarTroca}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>Substituir o relatório de {mesHedge(competencia, true)}?</AlertDialogTitle><AlertDialogDescription>Os dados e o PDF já importados dessa competência serão apagados e regravados com este arquivo.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Manter o atual</AlertDialogCancel><AlertDialogAction onClick={() => gravar.mutate(true)}>Substituir</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </>;
}
