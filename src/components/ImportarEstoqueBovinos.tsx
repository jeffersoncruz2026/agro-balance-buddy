import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { parseEstoqueBovinos, type EstoqueLinha } from "@/lib/parseEstoqueBovinos";
import { mesesEstoque, mesEstoque, resumoEstoque, moedaEstoque, quantidadeEstoque, prepararImportacaoEstoque, REGIMES, nomeRegime, GRUPOS_PASTO, grupoDoPasto, nomeGrupoPasto } from "@/lib/estoque-bovinos";

export function ImportarEstoqueBovinos({ linhas, onImportado }: { linhas: EstoqueLinha[]; onImportado: (mes: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<EstoqueLinha[]>([]);
  const [erro, setErro] = useState("");
  const [lendo, setLendo] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const leitura = useRef(0);
  const qc = useQueryClient();
  const existentes = mesesEstoque(linhas);
  const meses = mesesEstoque(previa);
  async function escolher(file: File) {
    const id = ++leitura.current;
    setArquivo(file); setPrevia([]); setErro("");
    if (!/\.(xlsx|xlsm)$/i.test(file.name)) { setErro("Selecione uma planilha .xlsx ou .xlsm."); return; }
    setLendo(true);
    try {
      const buffer = await file.arrayBuffer();
      if (id !== leitura.current) return;
      const resultado = parseEstoqueBovinos(buffer);
      if (!resultado.length) throw new Error("Nenhuma guia mensal a partir de abril/2025 encontrada na planilha");
      const chaves = resultado.map(l => `${l.competencia}|${l.regime}|${l.categoria}`);
      if (new Set(chaves).size !== chaves.length) throw new Error("Há categorias repetidas no mesmo mês e regime. Confira a planilha.");
      setPrevia(resultado);
    } catch (e) { if (id === leitura.current) setErro(e instanceof Error ? e.message : "Não foi possível ler a planilha."); }
    finally { if (id === leitura.current) setLendo(false); }
  }
  const importar = useMutation({
    mutationFn: async () => {
      if (!arquivo || !previa.length) throw new Error("Selecione uma planilha válida.");
      const { data, error } = await supabase.rpc("importar_estoque_bovinos", {
        p_linhas: prepararImportacaoEstoque(previa), p_arquivo: arquivo.name,
      });
      if (error) throw new Error("Não foi possível importar o estoque. Nenhum mês foi alterado. Tente novamente.");
      return Number(data);
    },
    onSuccess: async (total) => {
      await qc.invalidateQueries({ queryKey: ["estoque-bovinos"] });
      onImportado(meses[0] ?? "");
      toast.success(`${total} ${total === 1 ? "mês importado" : "meses importados"} com sucesso.`);
      setAberto(false); setPrevia([]); setArquivo(null); setErro("");
    },
    onError: e => setErro(e.message),
  });
  function abrir(value: boolean) {
    if (importar.isPending) return;
    setAberto(value);
    if (!value) { leitura.current++; setPrevia([]); setArquivo(null); setErro(""); setLendo(false); }
  }
  return <>
    <Button onClick={() => abrir(true)}><Upload className="size-4" />Importar planilha</Button>
    <Dialog open={aberto} onOpenChange={abrir}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader><DialogTitle>Importar estoque de bovinos</DialogTitle><DialogDescription>Saldos mensais a partir de abril/2025 · Pasto e Confinamento</DialogDescription></DialogHeader>
        <input ref={input} type="file" accept=".xlsm,.xlsx" className="hidden" aria-label="Planilha de estoque" onChange={e => { const f = e.target.files?.[0]; if (f) void escolher(f); e.target.value = ""; }} disabled={importar.isPending || lendo} />
        <div onDragOver={e => { e.preventDefault(); if (!importar.isPending && !lendo) setArrastando(true); }} onDragLeave={() => setArrastando(false)} onDrop={e => { e.preventDefault(); setArrastando(false); const f = e.dataTransfer.files[0]; if (f && !importar.isPending && !lendo) void escolher(f); }} className={`flex flex-col items-center gap-3 rounded-md border-2 border-dashed px-4 py-6 text-center ${arrastando ? "border-primary bg-secondary" : "border-border bg-muted/30"}`}>
          {lendo ? <Loader2 className="size-7 animate-spin text-primary" /> : <FileSpreadsheet className="size-7 text-primary" />}
          <p className="max-w-full break-all text-sm font-medium">{arquivo?.name ?? "Arraste a planilha aqui"}</p>
          <Button variant="outline" onClick={() => input.current?.click()} disabled={lendo || importar.isPending}>{lendo ? "Lendo planilha…" : arquivo ? "Trocar arquivo" : "Selecionar arquivo"}</Button>
          <span className="text-xs text-muted-foreground">Excel .xlsm ou .xlsx</span>
        </div>
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        {!!previa.length && <>
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Prévia · {meses.length} meses</h3><span className="text-xs text-muted-foreground">{previa.length} saldos por categoria</span></div>
          {meses.some(m => existentes.includes(m)) && <p className="rounded-md bg-accent p-3 text-sm text-accent-foreground">Os meses marcados como “Substituir” terão os saldos dos regimes enviados substituídos, inclusive categorias removidas da planilha.</p>}
          <div className="max-h-72 overflow-auto rounded-md border border-border">
            <table className="w-full min-w-[740px] text-sm">
              <thead className="sticky top-0 bg-muted text-xs"><tr><th className="p-3 text-left">Mês</th><th className="p-3 text-left">Regime</th><th className="p-3 text-right">Cabeças</th><th className="p-3 text-right">Valor contábil</th><th className="p-3 text-right">Custo/cabeça</th><th className="p-3 text-left">Situação</th></tr></thead>
              <tbody>{meses.flatMap(m => REGIMES.map(regime => {
                const saldos = previa.filter(l => l.competencia === m && l.regime === regime);
                const total = resumoEstoque(saldos);
                const principal = <tr key={`${m}-${regime}`} className="border-t border-border"><td className="p-3 whitespace-nowrap">{mesEstoque(m)}</td><td className="p-3">{nomeRegime(regime)}</td><td className="p-3 text-right tabular-nums">{saldos.length ? quantidadeEstoque(total.quantidade) : "—"}</td><td className="p-3 text-right whitespace-nowrap tabular-nums">{saldos.length ? moedaEstoque(total.valor) : "—"}</td><td className="p-3 text-right whitespace-nowrap tabular-nums">{saldos.length ? moedaEstoque(total.media) : "—"}</td><td className="p-3 text-xs">{!saldos.length ? "Sem guia" : existentes.includes(m) ? "Substituir" : "Novo"}</td></tr>;
                return [principal, ...(regime === "PASTO" && saldos.length ? GRUPOS_PASTO.map(grupo => {
                  const saldo = resumoEstoque(saldos.filter(l => grupoDoPasto(l) === grupo));
                  return <tr key={`${m}-${grupo}`} className="border-t border-border bg-muted/30 text-xs"><td className="p-3" /><td className="p-3">{nomeGrupoPasto(grupo)}</td><td className="p-3 text-right tabular-nums">{quantidadeEstoque(saldo.quantidade)}</td><td className="p-3 text-right whitespace-nowrap tabular-nums">{moedaEstoque(saldo.valor)}</td><td className="p-3 text-right whitespace-nowrap tabular-nums">{moedaEstoque(saldo.media)}</td><td className="p-3" /></tr>;
                }) : [])];
              }))}</tbody>
            </table>
          </div>
        </>}
        <DialogFooter><Button variant="outline" onClick={() => abrir(false)} disabled={importar.isPending}>Cancelar</Button><Button onClick={() => importar.mutate()} disabled={!previa.length || lendo || importar.isPending}>{importar.isPending && <Loader2 className="size-4 animate-spin" />}{importar.isPending ? "Importando…" : "Confirmar importação"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
