import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { HedgeDados } from "./hedge";

export const BUCKET_HEDGE = "relatorios-hedge";
export type RelatorioHedge = { id: string; competencia: string; arquivo_path: string | null; arquivo_nome: string | null; importado_em: string };

export const hedgeRelatoriosOptions = () => queryOptions({
  queryKey: ["hedge", "relatorios"],
  queryFn: async (): Promise<RelatorioHedge[]> => {
    const { data, error } = await supabase.from("hedge_relatorios").select("id, competencia, arquivo_path, arquivo_nome, importado_em").order("competencia", { ascending: false });
    if (error) throw new Error("Não foi possível carregar os relatórios de hedge.");
    return data;
  },
});

const falha = () => new Error("Não foi possível carregar os dados do relatório de hedge.");
export const hedgeDadosOptions = (id: string) => queryOptions({
  queryKey: ["hedge", "dados", id],
  staleTime: 5 * 60 * 1000,
  queryFn: async (): Promise<HedgeDados> => {
    const [pos, abates, estr, venc, agri, res, fluxo] = await Promise.all([
      supabase.from("hedge_boi_posicao").select("*").eq("relatorio_id", id).order("mes").range(0, 4999),
      supabase.from("hedge_boi_abates").select("*").eq("relatorio_id", id).order("data_abate").order("numero").range(0, 4999),
      supabase.from("hedge_boi_estrategias").select("*").eq("relatorio_id", id).order("contratos", { ascending: false }),
      supabase.from("hedge_boi_vencimentos").select("*").eq("relatorio_id", id).order("vencimento"),
      supabase.from("hedge_agricola").select("*").eq("relatorio_id", id).order("ordem").range(0, 4999),
      supabase.from("hedge_resultado_mensal").select("*").eq("relatorio_id", id).order("mes"),
      supabase.from("hedge_fluxo_recursos").select("*").eq("relatorio_id", id).order("ano"),
    ]);
    if (pos.error || abates.error || estr.error || venc.error || agri.error || res.error || fluxo.error) throw falha();
    return { boi_posicao: pos.data, boi_abates: abates.data, boi_estrategias: estr.data, boi_vencimentos: venc.data, agricola: agri.data, resultado_mensal: res.data, fluxo_recursos: fluxo.data };
  },
});
