CREATE TABLE public.estoque_bovinos (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 competencia date NOT NULL CHECK (competencia >= DATE '2025-04-01' AND extract(day FROM competencia) = 1),
 regime text NOT NULL CHECK (regime IN ('PASTO','CONFINAMENTO')),
 categoria text NOT NULL CHECK (length(trim(categoria)) > 0),
 codigo_conta text,
 ordem integer NOT NULL DEFAULT 0,
 quantidade integer NOT NULL DEFAULT 0,
 valor_por_cabeca numeric(18,2) NOT NULL DEFAULT 0,
 valor_contabil numeric(18,2) NOT NULL DEFAULT 0,
 arquivo_origem text,
 importado_em timestamptz NOT NULL DEFAULT now(),
 UNIQUE (competencia, regime, categoria)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.estoque_bovinos TO authenticated;
GRANT ALL ON public.estoque_bovinos TO service_role;
ALTER TABLE public.estoque_bovinos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "estoque leitura autenticados" ON public.estoque_bovinos FOR SELECT TO authenticated USING (true);
CREATE POLICY "estoque insercao autenticados" ON public.estoque_bovinos FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "estoque atualizacao autenticados" ON public.estoque_bovinos FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "estoque exclusao autenticados" ON public.estoque_bovinos FOR DELETE TO authenticated USING (true);
CREATE FUNCTION public.importar_estoque_bovinos(p_linhas jsonb, p_arquivo text) RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE total_meses integer;
BEGIN
 IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'É necessário entrar para importar o estoque.'; END IF;
 IF jsonb_typeof(p_linhas) IS DISTINCT FROM 'array' OR jsonb_array_length(p_linhas) = 0 THEN RAISE EXCEPTION 'Nenhum saldo válido para importar.'; END IF;
 IF p_arquivo IS NULL OR length(trim(p_arquivo)) = 0 THEN RAISE EXCEPTION 'Informe o nome do arquivo.'; END IF;
 IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_linhas) AS x(competencia date, regime text, categoria text, quantidade integer, valor_por_cabeca numeric, valor_contabil numeric, ordem integer)
 WHERE x.competencia IS NULL OR x.competencia < DATE '2025-04-01' OR extract(day FROM x.competencia) <> 1 OR x.regime IS NULL OR x.regime NOT IN ('PASTO','CONFINAMENTO') OR x.categoria IS NULL OR length(trim(x.categoria)) = 0 OR x.quantidade IS NULL OR x.valor_por_cabeca IS NULL OR x.valor_contabil IS NULL OR x.ordem IS NULL) THEN RAISE EXCEPTION 'Há saldos inválidos na planilha.'; END IF;
 IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_linhas) AS x(competencia date, regime text, categoria text) GROUP BY x.competencia,x.regime,x.categoria HAVING count(*) > 1) THEN RAISE EXCEPTION 'Há categorias repetidas no mesmo mês e regime.'; END IF;
 PERFORM pg_advisory_xact_lock(20250401, 812);
 DELETE FROM public.estoque_bovinos e
 WHERE EXISTS (SELECT 1 FROM jsonb_to_recordset(p_linhas) AS x(competencia date, regime text) WHERE x.competencia = e.competencia AND x.regime = e.regime)
 AND NOT EXISTS (SELECT 1 FROM jsonb_to_recordset(p_linhas) AS x(competencia date, regime text, categoria text) WHERE x.competencia = e.competencia AND x.regime = e.regime AND x.categoria = e.categoria);
 INSERT INTO public.estoque_bovinos (competencia,regime,categoria,codigo_conta,ordem,quantidade,valor_por_cabeca,valor_contabil,arquivo_origem,importado_em)
 SELECT x.competencia,x.regime,x.categoria,x.codigo_conta,x.ordem,x.quantidade,x.valor_por_cabeca,x.valor_contabil,p_arquivo,now()
 FROM jsonb_to_recordset(p_linhas) AS x(competencia date,regime text,categoria text,codigo_conta text,ordem integer,quantidade integer,valor_por_cabeca numeric,valor_contabil numeric)
 ON CONFLICT (competencia,regime,categoria) DO UPDATE SET codigo_conta=excluded.codigo_conta,ordem=excluded.ordem,quantidade=excluded.quantidade,valor_por_cabeca=excluded.valor_por_cabeca,valor_contabil=excluded.valor_contabil,arquivo_origem=excluded.arquivo_origem,importado_em=excluded.importado_em;
 SELECT count(DISTINCT x.competencia) INTO total_meses FROM jsonb_to_recordset(p_linhas) AS x(competencia date);
 RETURN total_meses;
END;
$$;
REVOKE ALL ON FUNCTION public.importar_estoque_bovinos(jsonb,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.importar_estoque_bovinos(jsonb,text) TO authenticated;
