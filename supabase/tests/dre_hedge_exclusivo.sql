-- Each result must be true; execute against the migrated database.
SELECT
  public.bp_dre_movimento_sem_hedge('3.4.04.01', 1000, -100, 250) = 650
    AS despesas_financeiras_excluem_hedge,
  public.bp_dre_movimento_sem_hedge('3.4.04.01.0013', 250, -20, 250) = 230
    AS conta_hedge_preserva_movimento,
  public.bp_dre_movimento_sem_hedge('3.4.04.01', 1000, -100, NULL) = 900
    AS sem_hedge_preserva_total,
  public.bp_dre_movimento_sem_hedge('3.4.04.01', 1000, -100, -250) = 1150
    AS estorno_hedge_preserva_sinal,
  (SELECT COUNT(*) = 1 AND bool_and(linha = 'Operações com derivativos (Hedge)' AND NOT is_prefixo)
   FROM public.bp_dre_conta_map WHERE conta = '3.4.04.01.0013' AND demonstrativo = 'DRE')
    AS conta_classificada_apenas_em_hedge,
  (SELECT COUNT(*) = 1 AND bool_and(linha = 'Operações com derivativos (Hedge)' AND NOT is_prefixo)
   FROM public.bp_dre_conta_map WHERE conta = '3.4.04.01.0025' AND demonstrativo = 'DRE')
    AS conta_0025_apenas_hedge,
  (SELECT COUNT(*) = 1 AND bool_and(linha = 'Operações com derivativos (Hedge)' AND NOT is_prefixo)
   FROM public.bp_dre_conta_map WHERE conta = '3.4.04.05.0012' AND demonstrativo = 'DRE')
    AS conta_receita_0012_apenas_hedge,
  (SELECT COUNT(*) = 1 AND bool_and(linha = 'Operações com derivativos (Hedge)' AND NOT is_prefixo)
   FROM public.bp_dre_conta_map WHERE conta = '3.4.04.05.0013' AND demonstrativo = 'DRE')
    AS conta_receita_0013_apenas_hedge,
  public.bp_dre_movimento_sem_hedge('3.4.04.05', 100, -1000, -250) = -650
    AS receitas_financeiras_excluem_hedge;