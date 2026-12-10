CREATE FUNCTION public.cadastro_aprovado() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = (select auth.uid()) AND status = 'aprovado');
$$;
REVOKE ALL ON FUNCTION public.cadastro_aprovado() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cadastro_aprovado() TO authenticated, service_role;
DO $migration$
DECLARE item record;
BEGIN
 FOR item IN SELECT * FROM (VALUES
 ('rateio_adm','radm auth'),('bp_dre_lancamentos','bpdre_lanc auth'),('importacoes','imp auth'),('lancamentos','lanc auth'),('rateio_trib','rtrib auth'),('conta_map','cm auth'),('produto_map','pm auth'),('bp_dre_importacoes','bpdre_imp auth'),('custo_map','cmc auth'),('bp_dre_conta_map','bpdre_map auth'),('rateio','rat auth'),('bp_dre_empresas','bpdre_emp auth'),('configuracoes','cfg auth')
 ) AS p(tabela, politica)
 LOOP
 EXECUTE format('DROP POLICY %I ON public.%I', item.politica, item.tabela);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((select public.cadastro_aprovado()))', item.tabela || ' leitura aprovada', item.tabela);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((select public.cadastro_aprovado()) AND (select public.has_role((select auth.uid()), ''admin''::public.app_role)))', item.tabela || ' inserir admin', item.tabela);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((select public.cadastro_aprovado()) AND (select public.has_role((select auth.uid()), ''admin''::public.app_role))) WITH CHECK ((select public.cadastro_aprovado()) AND (select public.has_role((select auth.uid()), ''admin''::public.app_role)))', item.tabela || ' atualizar admin', item.tabela);
 EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((select public.cadastro_aprovado()) AND (select public.has_role((select auth.uid()), ''admin''::public.app_role)))', item.tabela || ' excluir admin', item.tabela);
 END LOOP;
END;
$migration$;
ALTER POLICY "estoque leitura autenticados" ON public.estoque_bovinos TO authenticated USING ((select public.cadastro_aprovado()));
ALTER POLICY "estoque insercao autenticados" ON public.estoque_bovinos TO authenticated WITH CHECK ((select public.cadastro_aprovado()));
ALTER POLICY "estoque atualizacao autenticados" ON public.estoque_bovinos TO authenticated USING ((select public.cadastro_aprovado())) WITH CHECK ((select public.cadastro_aprovado()));
ALTER POLICY "estoque exclusao autenticados" ON public.estoque_bovinos TO authenticated USING ((select public.cadastro_aprovado()));
ALTER POLICY "ajustes select auth" ON public.ajustes TO authenticated USING ((select public.cadastro_aprovado()));
REVOKE SELECT ON public.ajustes FROM anon;
REVOKE SELECT (user_id, user_email) ON public.ajustes FROM anon;
GRANT SELECT (id, categoria, linha_negocio, safra_ano, mes, valor, descricao, created_at, updated_at) ON public.ajustes TO anon;