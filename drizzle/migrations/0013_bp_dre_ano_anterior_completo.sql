CREATE OR REPLACE FUNCTION public.bp_dre_relatorio(p_empresa_id uuid DEFAULT NULL::uuid, p_ano integer DEFAULT NULL::integer, p_mes integer DEFAULT NULL::integer)
 RETURNS TABLE(demonstrativo text, secao text, linha text, ordem_exibicao integer, valor numeric, valor_ano_anterior numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH classificados AS (
    SELECT l.ano, m.demonstrativo, m.secao, m.linha, m.ordem_exibicao,
      CASE WHEN m.demonstrativo = 'DRE' THEN
        public.bp_dre_movimento_sem_hedge(l.conta, l.debitos, l.creditos,
          CASE WHEN l.conta IN ('3.4.04.01','3.4.04.05') THEN (
            SELECT SUM(h.debitos + h.creditos) FROM public.bp_dre_lancamentos h
            WHERE h.importacao_id = l.importacao_id AND h.empresa_id = l.empresa_id
              AND h.ano = l.ano AND h.mes = l.mes AND ((l.conta = '3.4.04.01' AND h.conta IN ('3.4.04.01.0013','3.4.04.01.0025')) OR (l.conta = '3.4.04.05' AND h.conta IN ('3.4.04.05.0012','3.4.04.05.0013')))
          ) ELSE 0 END)
      ELSE l.saldo_atual END AS valor
    FROM public.bp_dre_lancamentos l
    JOIN LATERAL (
      SELECT c.demonstrativo, c.secao, c.linha, c.ordem_exibicao
      FROM public.bp_dre_conta_map c
      WHERE (c.is_prefixo AND l.conta LIKE c.conta || '%')
         OR (NOT c.is_prefixo AND c.conta = l.conta)
      ORDER BY length(c.conta) DESC LIMIT 1
    ) m ON true
    WHERE (p_empresa_id IS NULL OR l.empresa_id = p_empresa_id)
      AND l.ano IN (p_ano, p_ano - 1) AND l.mes = p_mes
  )
  -- Agrupa os dois anos de uma vez: uma linha com saldo só no ano anterior
  -- continua no relatório (com valor atual zero), para o ano anterior fechar.
  SELECT c.demonstrativo, c.secao, c.linha, MIN(c.ordem_exibicao)::integer,
    COALESCE(SUM(c.valor) FILTER (WHERE c.ano = p_ano), 0),
    COALESCE(SUM(c.valor) FILTER (WHERE c.ano = p_ano - 1), 0)
  FROM classificados c
  GROUP BY c.demonstrativo, c.secao, c.linha
$function$;