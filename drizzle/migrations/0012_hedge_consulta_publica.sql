GRANT SELECT (id, competencia, importado_em) ON public.hedge_relatorios TO anon;
GRANT SELECT ON public.hedge_boi_posicao, public.hedge_boi_abates, public.hedge_boi_estrategias, public.hedge_boi_vencimentos, public.hedge_agricola, public.hedge_resultado_mensal, public.hedge_fluxo_recursos TO anon;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['hedge_relatorios','hedge_boi_posicao','hedge_boi_abates','hedge_boi_estrategias','hedge_boi_vencimentos','hedge_agricola','hedge_resultado_mensal','hedge_fluxo_recursos'] LOOP
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)', t || ' consulta publica', t);
  END LOOP;
END $$;