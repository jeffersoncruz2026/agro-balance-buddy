CREATE OR REPLACE FUNCTION public.bp_dre_movimento_sem_hedge(p_conta text, p_debitos numeric, p_creditos numeric, p_hedge numeric)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$
 SELECT p_debitos + p_creditos - CASE WHEN p_conta IN ('3.4.04.01','3.4.04.05') THEN COALESCE(p_hedge,0) ELSE 0 END
$$;

DO $migration$
DECLARE f regprocedure; original text; updated text;
BEGIN
 FOREACH f IN ARRAY ARRAY['public.bp_dre_relatorio(uuid,integer,integer)'::regprocedure,'public.bp_dre_lancamentos_detalhe(uuid,integer,integer,text,text,text)'::regprocedure]
 LOOP
  original := pg_get_functiondef(f);
  IF position('AND h.conta = ''3.4.04.01.0013''' IN original) = 0 THEN
   RAISE EXCEPTION 'Expected existing Hedge calculation not found in %',f;
  END IF;
  updated := replace(original,'CASE WHEN l.conta = ''3.4.04.01'' THEN (','CASE WHEN l.conta IN (''3.4.04.01'',''3.4.04.05'') THEN (');
  updated := replace(updated,'AND h.conta = ''3.4.04.01.0013''',
   'AND ((l.conta = ''3.4.04.01'' AND h.conta IN (''3.4.04.01.0013'',''3.4.04.01.0025'')) OR (l.conta = ''3.4.04.05'' AND h.conta IN (''3.4.04.05.0012'',''3.4.04.05.0013'')))');
  EXECUTE updated;
 END LOOP;
END
$migration$;