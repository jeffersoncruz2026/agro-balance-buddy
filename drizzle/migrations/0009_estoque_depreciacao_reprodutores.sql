ALTER TABLE public.estoque_bovinos ADD COLUMN IF NOT EXISTS depreciacao_acumulada numeric NOT NULL DEFAULT 0;
ALTER TABLE public.estoque_bovinos ADD COLUMN IF NOT EXISTS depreciacao_mes numeric NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.estoque_bovinos.depreciacao_acumulada IS 'Depreciação acumulada já abatida de valor_contabil (somente matrizes, reprodutores e touros do Pasto)';
COMMENT ON COLUMN public.estoque_bovinos.depreciacao_mes IS 'Depreciação lançada no mês (somente matrizes, reprodutores e touros do Pasto)';
GRANT SELECT (depreciacao_acumulada, depreciacao_mes) ON public.estoque_bovinos TO anon;
DO $$
DECLARE original text; atualizada text;
BEGIN
 SELECT pg_get_functiondef('public.importar_estoque_bovinos(jsonb,text)'::regprocedure) INTO original;
 atualizada := replace(original, 'valor_por_cabeca,valor_contabil,sexo,arquivo_origem,importado_em)', 'valor_por_cabeca,valor_contabil,sexo,depreciacao_acumulada,depreciacao_mes,arquivo_origem,importado_em)');
 atualizada := replace(atualizada, 'THEN x.sexo ELSE NULL END,p_arquivo,now()', 'THEN x.sexo ELSE NULL END,CASE WHEN x.regime = ''PASTO'' AND upper(x.categoria) ~ ''\m(MATRIZ|MATRIZES|REPRODUTOR|REPRODUTORES|TOUROS?)\M'' THEN coalesce(x.depreciacao_acumulada,0) ELSE 0 END,CASE WHEN x.regime = ''PASTO'' AND upper(x.categoria) ~ ''\m(MATRIZ|MATRIZES|REPRODUTOR|REPRODUTORES|TOUROS?)\M'' THEN coalesce(x.depreciacao_mes,0) ELSE 0 END,p_arquivo,now()');
 atualizada := replace(atualizada, 'valor_contabil numeric,sexo text)', 'valor_contabil numeric,sexo text,depreciacao_acumulada numeric,depreciacao_mes numeric)');
 atualizada := replace(atualizada, 'sexo=excluded.sexo,arquivo_origem', 'sexo=excluded.sexo,depreciacao_acumulada=excluded.depreciacao_acumulada,depreciacao_mes=excluded.depreciacao_mes,arquivo_origem');
 IF position('depreciacao_mes=excluded.depreciacao_mes' IN atualizada) = 0 OR position('depreciacao_mes numeric)' IN atualizada) = 0 OR position('sexo,depreciacao_acumulada,depreciacao_mes,arquivo_origem' IN atualizada) = 0 OR position('coalesce(x.depreciacao_mes,0)' IN atualizada) = 0 THEN RAISE EXCEPTION 'Não foi possível atualizar a importação de estoque'; END IF;
 EXECUTE atualizada;
END $$;