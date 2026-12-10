ALTER TABLE public.estoque_bovinos ADD COLUMN IF NOT EXISTS sexo text CHECK (sexo IN ('MACHO','FEMEA'));
UPDATE public.estoque_bovinos SET categoria = regexp_replace(categoria, 'DE 24 A 36 MESES', 'DE 25 A 36 MESES', 'i') WHERE categoria ~* 'DE 24 A 36 MESES';
UPDATE public.estoque_bovinos SET sexo = CASE WHEN regime <> 'PASTO' OR upper(categoria) ~ '\m(MATRIZ|MATRIZES|REPRODUTOR|REPRODUTORES|TOUROS?)\M' THEN NULL WHEN upper(categoria) ~ '\m(BEZERRAS?|NOVILHAS?)\M' THEN 'FEMEA' WHEN upper(categoria) ~ '\m(BEZERROS?|NOVILHOS?|GARROTES?|BOIS)\M' THEN 'MACHO' ELSE NULL END WHERE competencia >= DATE '2025-04-01';
GRANT SELECT (sexo) ON public.estoque_bovinos TO anon;
DO $$
DECLARE original text; atualizada text;
BEGIN
 SELECT pg_get_functiondef('public.importar_estoque_bovinos(jsonb,text)'::regprocedure) INTO original;
 atualizada := replace(original, '(competencia,regime,categoria,codigo_conta,ordem,quantidade,valor_por_cabeca,valor_contabil,arquivo_origem,importado_em)', '(competencia,regime,categoria,codigo_conta,ordem,quantidade,valor_por_cabeca,valor_contabil,sexo,arquivo_origem,importado_em)');
 atualizada := replace(atualizada, 'x.valor_por_cabeca,x.valor_contabil,p_arquivo,now()', 'x.valor_por_cabeca,x.valor_contabil,CASE WHEN x.regime = ''PASTO'' THEN x.sexo ELSE NULL END,p_arquivo,now()');
 atualizada := replace(atualizada, 'valor_por_cabeca numeric,valor_contabil numeric)', 'valor_por_cabeca numeric,valor_contabil numeric,sexo text)');
 atualizada := replace(atualizada, 'valor_contabil=excluded.valor_contabil,arquivo_origem', 'valor_contabil=excluded.valor_contabil,sexo=excluded.sexo,arquivo_origem');
 IF atualizada = original OR position('sexo=excluded.sexo' IN atualizada) = 0 OR position('sexo text)' IN atualizada) = 0 THEN RAISE EXCEPTION 'Não foi possível atualizar a importação de estoque'; END IF;
 EXECUTE atualizada;
END $$;