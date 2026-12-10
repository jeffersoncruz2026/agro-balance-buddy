REVOKE ALL ON public.estoque_bovinos FROM anon;
GRANT SELECT (id, competencia, regime, categoria, codigo_conta, ordem, quantidade, valor_por_cabeca, valor_contabil) ON public.estoque_bovinos TO anon;
DROP POLICY "estoque leitura autenticados" ON public.estoque_bovinos;
CREATE POLICY "estoque consulta publica" ON public.estoque_bovinos FOR SELECT TO anon, authenticated USING (true);