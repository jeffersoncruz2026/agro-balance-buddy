CREATE TABLE public.hedge_relatorios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competencia date NOT NULL UNIQUE,
  arquivo_path text,
  arquivo_nome text,
  importado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.hedge_boi_posicao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  safra int NOT NULL,
  mes date NOT NULL,
  animais_plan_recria int, arrobas_plan_recria numeric,
  animais_plan_compra int, arrobas_plan_compra numeric,
  animais_planejado int, animais_abatidos int, animais_em_aberto int,
  arrobas_planejado numeric, arrobas_abatidas numeric, arrobas_em_aberto numeric, arrobas_protegidas numeric,
  preco_fixado_b3 numeric, preco_atual_b3 numeric,
  resultado numeric, pct_travado numeric, pct_em_aberto numeric,
  resultado_abate numeric, rolagem_1 numeric, rolagem_2 numeric, rolagem_3 numeric, mtm numeric, resultado_total numeric
);

CREATE TABLE public.hedge_boi_abates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  numero int, data_abate date NOT NULL, mes_referencia date NOT NULL,
  animais int, resultado_por_arroba numeric, preco_realizado numeric, preco_projetado numeric, eficiencia numeric
);

CREATE TABLE public.hedge_boi_estrategias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  estrategia text, contratos int, preco_trava numeric, piso numeric, piso_inferior numeric, teto numeric, gatilho numeric, pct numeric
);

CREATE TABLE public.hedge_boi_vencimentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  vencimento date, contratos int, preco_medio numeric
);

CREATE TABLE public.hedge_agricola (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  commodity text CHECK (commodity IN ('SOJA','MILHO')), safra int, mes date,
  finalizado boolean DEFAULT false,
  tipo text NOT NULL DEFAULT 'OPERACAO' CHECK (tipo IN ('OPERACAO','SUBTOTAL','TOTAL')),
  ordem int,
  sacas_planejadas numeric, sacas_protegidas numeric, modelo text,
  resultado_bolsa numeric, preco_fixado_b3 numeric, preco_atual_b3 numeric,
  preco_final_basis_medio numeric, preco_final_basis_atual numeric,
  valor_projetado_saca numeric, resultado_por_saca numeric, bolsa_venda_fisico numeric, valor_final_saca numeric,
  pct_travado numeric, pct_em_aberto numeric
);

CREATE TABLE public.hedge_resultado_mensal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  mes date, resultado_boi numeric, resultado_milho numeric, resultado_soja numeric, resultado_total numeric
);

CREATE TABLE public.hedge_fluxo_recursos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  relatorio_id uuid NOT NULL REFERENCES public.hedge_relatorios(id) ON DELETE CASCADE,
  ano int, resgate numeric, envio numeric, saldo numeric
);

CREATE INDEX hedge_boi_posicao_relatorio_idx ON public.hedge_boi_posicao (relatorio_id);
CREATE INDEX hedge_boi_abates_relatorio_idx ON public.hedge_boi_abates (relatorio_id);
CREATE INDEX hedge_boi_estrategias_relatorio_idx ON public.hedge_boi_estrategias (relatorio_id);
CREATE INDEX hedge_boi_vencimentos_relatorio_idx ON public.hedge_boi_vencimentos (relatorio_id);
CREATE INDEX hedge_agricola_relatorio_idx ON public.hedge_agricola (relatorio_id);
CREATE INDEX hedge_resultado_mensal_relatorio_idx ON public.hedge_resultado_mensal (relatorio_id);
CREATE INDEX hedge_fluxo_recursos_relatorio_idx ON public.hedge_fluxo_recursos (relatorio_id);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['hedge_relatorios','hedge_boi_posicao','hedge_boi_abates','hedge_boi_estrategias','hedge_boi_vencimentos','hedge_agricola','hedge_resultado_mensal','hedge_fluxo_recursos'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((select public.cadastro_aprovado()))', t || ' leitura aprovada', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((select public.cadastro_aprovado()))', t || ' inserir aprovado', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((select public.cadastro_aprovado())) WITH CHECK ((select public.cadastro_aprovado()))', t || ' alterar aprovado', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((select public.cadastro_aprovado()))', t || ' excluir aprovado', t);
  END LOOP;
END $$;

CREATE FUNCTION public.importar_relatorio_hedge(
  p_competencia date, p_arquivo_path text, p_arquivo_nome text, p_dados jsonb, p_substituir boolean DEFAULT false
) RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_id uuid;
  v_comp date := date_trunc('month', p_competencia)::date;
BEGIN
  IF NOT public.cadastro_aprovado() THEN
    RAISE EXCEPTION 'Cadastro não aprovado' USING ERRCODE = '42501';
  END IF;
  IF p_dados IS NULL OR jsonb_typeof(p_dados) <> 'object' THEN
    RAISE EXCEPTION 'Dados do relatório inválidos' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('hedge_relatorios'));
  IF EXISTS (SELECT 1 FROM public.hedge_relatorios WHERE competencia = v_comp) THEN
    IF NOT coalesce(p_substituir, false) THEN
      RAISE EXCEPTION 'RELATORIO_EXISTENTE' USING ERRCODE = '23505';
    END IF;
    DELETE FROM public.hedge_relatorios WHERE competencia = v_comp;
  END IF;

  INSERT INTO public.hedge_relatorios (competencia, arquivo_path, arquivo_nome)
  VALUES (v_comp, p_arquivo_path, p_arquivo_nome) RETURNING id INTO v_id;

  INSERT INTO public.hedge_boi_posicao (relatorio_id, safra, mes, animais_plan_recria, arrobas_plan_recria, animais_plan_compra, arrobas_plan_compra,
    animais_planejado, animais_abatidos, animais_em_aberto, arrobas_planejado, arrobas_abatidas, arrobas_em_aberto, arrobas_protegidas,
    preco_fixado_b3, preco_atual_b3, resultado, pct_travado, pct_em_aberto, resultado_abate, rolagem_1, rolagem_2, rolagem_3, mtm, resultado_total)
  SELECT v_id, r.safra, r.mes, r.animais_plan_recria, r.arrobas_plan_recria, r.animais_plan_compra, r.arrobas_plan_compra,
    r.animais_planejado, r.animais_abatidos, r.animais_em_aberto, r.arrobas_planejado, r.arrobas_abatidas, r.arrobas_em_aberto, r.arrobas_protegidas,
    r.preco_fixado_b3, r.preco_atual_b3, r.resultado, r.pct_travado, r.pct_em_aberto, r.resultado_abate, r.rolagem_1, r.rolagem_2, r.rolagem_3, r.mtm, r.resultado_total
  FROM jsonb_populate_recordset(NULL::public.hedge_boi_posicao, coalesce(p_dados->'boi_posicao', '[]'::jsonb)) r;

  INSERT INTO public.hedge_boi_abates (relatorio_id, numero, data_abate, mes_referencia, animais, resultado_por_arroba, preco_realizado, preco_projetado, eficiencia)
  SELECT v_id, r.numero, r.data_abate, r.mes_referencia, r.animais, r.resultado_por_arroba, r.preco_realizado, r.preco_projetado, r.eficiencia
  FROM jsonb_populate_recordset(NULL::public.hedge_boi_abates, coalesce(p_dados->'boi_abates', '[]'::jsonb)) r;

  INSERT INTO public.hedge_boi_estrategias (relatorio_id, estrategia, contratos, preco_trava, piso, piso_inferior, teto, gatilho, pct)
  SELECT v_id, r.estrategia, r.contratos, r.preco_trava, r.piso, r.piso_inferior, r.teto, r.gatilho, r.pct
  FROM jsonb_populate_recordset(NULL::public.hedge_boi_estrategias, coalesce(p_dados->'boi_estrategias', '[]'::jsonb)) r;

  INSERT INTO public.hedge_boi_vencimentos (relatorio_id, vencimento, contratos, preco_medio)
  SELECT v_id, r.vencimento, r.contratos, r.preco_medio
  FROM jsonb_populate_recordset(NULL::public.hedge_boi_vencimentos, coalesce(p_dados->'boi_vencimentos', '[]'::jsonb)) r;

  INSERT INTO public.hedge_agricola (relatorio_id, commodity, safra, mes, finalizado, tipo, ordem, sacas_planejadas, sacas_protegidas, modelo,
    resultado_bolsa, preco_fixado_b3, preco_atual_b3, preco_final_basis_medio, preco_final_basis_atual,
    valor_projetado_saca, resultado_por_saca, bolsa_venda_fisico, valor_final_saca, pct_travado, pct_em_aberto)
  SELECT v_id, r.commodity, r.safra, r.mes, coalesce(r.finalizado, false), coalesce(r.tipo, 'OPERACAO'), r.ordem, r.sacas_planejadas, r.sacas_protegidas, r.modelo,
    r.resultado_bolsa, r.preco_fixado_b3, r.preco_atual_b3, r.preco_final_basis_medio, r.preco_final_basis_atual,
    r.valor_projetado_saca, r.resultado_por_saca, r.bolsa_venda_fisico, r.valor_final_saca, r.pct_travado, r.pct_em_aberto
  FROM jsonb_populate_recordset(NULL::public.hedge_agricola, coalesce(p_dados->'agricola', '[]'::jsonb)) r;

  INSERT INTO public.hedge_resultado_mensal (relatorio_id, mes, resultado_boi, resultado_milho, resultado_soja, resultado_total)
  SELECT v_id, r.mes, r.resultado_boi, r.resultado_milho, r.resultado_soja, r.resultado_total
  FROM jsonb_populate_recordset(NULL::public.hedge_resultado_mensal, coalesce(p_dados->'resultado_mensal', '[]'::jsonb)) r;

  INSERT INTO public.hedge_fluxo_recursos (relatorio_id, ano, resgate, envio, saldo)
  SELECT v_id, r.ano, r.resgate, r.envio, r.saldo
  FROM jsonb_populate_recordset(NULL::public.hedge_fluxo_recursos, coalesce(p_dados->'fluxo_recursos', '[]'::jsonb)) r;

  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION public.importar_relatorio_hedge(date, text, text, jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.importar_relatorio_hedge(date, text, text, jsonb, boolean) TO authenticated, service_role;

CREATE POLICY "relatorios hedge leitura aprovada" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'relatorios-hedge' AND (select public.cadastro_aprovado()));
CREATE POLICY "relatorios hedge envio aprovado" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'relatorios-hedge' AND (select public.cadastro_aprovado()));
CREATE POLICY "relatorios hedge exclusao aprovada" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'relatorios-hedge' AND (select public.cadastro_aprovado()));