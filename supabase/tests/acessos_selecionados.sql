-- Transactional security regression tests; no business rows are changed.
BEGIN;
CREATE FUNCTION pg_temp.assert_rule(ok boolean, label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'Access regression: %', label; END IF; END $$;
SELECT pg_temp.assert_rule(NOT EXISTS (
 SELECT 1 FROM pg_policies WHERE schemaname='public'
 AND tablename IN ('estoque_bovinos','rateio_adm','bp_dre_lancamentos','importacoes','lancamentos','rateio_trib','conta_map','produto_map','bp_dre_importacoes','custo_map','bp_dre_conta_map','rateio','bp_dre_empresas','configuracoes','ajustes')
 AND 'authenticated'=ANY(roles) AND (qual='true' OR with_check='true')
 AND NOT (tablename='estoque_bovinos' AND cmd='SELECT')
), 'selected authenticated policies must not allow everybody');
SELECT pg_temp.assert_rule((SELECT count(*)=39 AND bool_and(concat(qual,with_check) LIKE '%has_role%') FROM pg_policies
 WHERE schemaname='public' AND cmd IN ('INSERT','UPDATE','DELETE') AND tablename IN ('rateio_adm','bp_dre_lancamentos','importacoes','lancamentos','rateio_trib','conta_map','produto_map','bp_dre_importacoes','custo_map','bp_dre_conta_map','rateio','bp_dre_empresas','configuracoes')), 'all administrative writes require admin');
SELECT pg_temp.assert_rule((SELECT count(*)=3 AND bool_and(concat(qual,with_check) LIKE '%cadastro_aprovado%') FROM pg_policies WHERE schemaname='public' AND tablename='estoque_bovinos' AND cmd IN ('INSERT','UPDATE','DELETE')), 'stock writes require approved registration');
SELECT pg_temp.assert_rule(NOT has_column_privilege('anon','public.ajustes','user_id','SELECT'), 'public cannot read adjustment author identifier');
SELECT pg_temp.assert_rule(NOT has_column_privilege('anon','public.ajustes','user_email','SELECT'), 'public cannot read adjustment author email');
SELECT pg_temp.assert_rule(has_column_privilege('anon','public.ajustes','valor','SELECT'), 'public reports retain adjustment values');
SELECT pg_temp.assert_rule(NOT has_function_privilege('anon','public.cadastro_aprovado()','EXECUTE'), 'approval helper is not public');
SELECT pg_temp.assert_rule((SELECT count(*)=3 FROM pg_policies WHERE schemaname='public' AND tablename IN ('ajustes','configuracoes','bp_dre_empresas') AND roles=ARRAY['anon']::name[] AND cmd='SELECT'), 'intentional public reads are preserved');
ROLLBACK;
