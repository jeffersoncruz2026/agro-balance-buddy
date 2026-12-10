import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { mesHedge, moedaHedge } from "@/lib/hedge";

export type Coluna<T> = { titulo: string; valor: (l: T) => ReactNode; esquerda?: boolean; classe?: (l: T) => string; rodape?: ReactNode };

export function Tabela<T>({ colunas, linhas, chave, minWidth = 720, vazio = "Sem dados neste relatório.", destaque }: {
  colunas: Coluna<T>[]; linhas: T[]; chave: (l: T, i: number) => string | number; minWidth?: number; vazio?: string; destaque?: (l: T) => boolean;
}) {
  if (!linhas.length) return <p className="rounded-md border border-border bg-card py-10 text-center text-sm text-muted-foreground">{vazio}</p>;
  const temRodape = colunas.some(c => c.rodape !== undefined);
  return <div className="overflow-x-auto rounded-md border border-border bg-card"><table className="w-full text-sm" style={{ minWidth }}>
    <thead className="bg-muted text-xs"><tr>{colunas.map(c => <th key={c.titulo} className={`px-3 py-2.5 font-semibold whitespace-nowrap ${c.esquerda ? "text-left" : "text-right"}`}>{c.titulo}</th>)}</tr></thead>
    <tbody>{linhas.map((l, i) => <tr key={chave(l, i)} className={`border-t border-border hover:bg-muted/40 ${destaque?.(l) ? "bg-muted/50 font-medium" : ""}`}>
      {colunas.map(c => <td key={c.titulo} className={`px-3 py-2 whitespace-nowrap tabular-nums ${c.esquerda ? "text-left" : "text-right"} ${c.classe?.(l) ?? ""}`}>{c.valor(l)}</td>)}
    </tr>)}</tbody>
    {temRodape && <tfoot className="border-t border-border bg-secondary/60 font-semibold"><tr>{colunas.map(c => <td key={c.titulo} className={`px-3 py-2.5 whitespace-nowrap tabular-nums ${c.esquerda ? "text-left" : "text-right"}`}>{c.rodape ?? ""}</td>)}</tr></tfoot>}
  </table></div>;
}

export function Secao({ titulo, descricao, acoes, children }: { titulo: string; descricao?: string; acoes?: ReactNode; children: ReactNode }) {
  return <section className="min-w-0 space-y-3">
    <div className="grid grid-cols-1 items-end gap-2 sm:flex sm:flex-wrap sm:justify-between">
      <div className="min-w-0"><h2 className="font-display text-base font-semibold">{titulo}</h2>{descricao && <p className="mt-0.5 text-xs text-muted-foreground">{descricao}</p>}</div>
      {acoes}
    </div>
    {children}
  </section>;
}

/** Variação em relação ao relatório anterior. */
export function Delta({ atual, anterior, tipo, mesAnterior }: { atual: number | null; anterior: number | null | undefined; tipo: "moeda" | "pp" | "numero"; mesAnterior: string | null }) {
  if (atual == null || anterior == null || !mesAnterior) return null;
  const d = atual - anterior;
  const Icon = d < 0 ? ArrowDownRight : ArrowUpRight;
  const texto = tipo === "moeda" ? moedaHedge(Math.abs(d)) : tipo === "pp" ? `${Math.abs(d).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.` : Math.abs(d).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  return <p className={`mt-2 inline-flex items-center gap-1 text-xs tabular-nums ${d === 0 ? "text-muted-foreground" : d < 0 ? "text-negative" : "text-positive"}`}>
    {d !== 0 && <Icon className="size-3.5 shrink-0" />}{d === 0 ? "Sem variação" : `${d > 0 ? "+" : "−"}${texto}`} <span className="text-muted-foreground">vs {mesHedge(mesAnterior)}</span>
  </p>;
}

export function Cartao({ titulo, valor, cor = "", children, selo }: { titulo: string; valor: string; cor?: string; children?: ReactNode; selo?: ReactNode }) {
  return <Card className="shadow-sm"><CardContent className="p-4 sm:p-5">
    <div className="flex items-start justify-between gap-2"><p className="text-xs font-medium text-muted-foreground">{titulo}</p>{selo}</div>
    <p className={`mt-1.5 text-xl font-semibold break-words tabular-nums sm:text-2xl ${cor}`}>{valor}</p>
    {children}
  </CardContent></Card>;
}
export function Detalhe({ rotulo, valor, cor = "" }: { rotulo: string; valor: string; cor?: string }) {
  return <div className="flex flex-wrap justify-between gap-x-2 text-sm"><dt className="text-muted-foreground">{rotulo}</dt><dd className={`tabular-nums ${cor}`}>{valor}</dd></div>;
}
export const milhoes = (v: number) => `${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
export const milhares = (v: number) => `${(v / 1e3).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} mil`;
