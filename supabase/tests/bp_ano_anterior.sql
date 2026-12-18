-- Each result must be true; execute against the migrated database.
-- Diferença = Ativo - (Passivo + PL), com a mesma regra de sinais da tela.
WITH dif AS (
  SELECT e.nome,
    SUM(CASE WHEN r.secao LIKE 'ATIVO%' OR r.secao = 'PATRIMONIO_LIQUIDO' THEN r.valor_ano_anterior
             ELSE -abs(r.valor_ano_anterior) END) AS anterior
  FROM public.bp_dre_empresas e, LATERAL public.bp_dre_relatorio(e.id, 2026, 11) r
  WHERE r.demonstrativo = 'BP' GROUP BY e.nome
)
SELECT
  (SELECT abs(anterior) < 0.01 FROM dif WHERE nome = 'OL LATEX LTDA')
    AS ol_latex_ano_anterior_fecha,
  (SELECT r.valor = 0 AND r.valor_ano_anterior = -1690.36
   FROM public.bp_dre_relatorio('17550545-4ab9-4952-874f-e1dc66022211', 2026, 11) r
   WHERE r.secao = 'PASSIVO_NAO_CIRCULANTE' AND r.linha = 'Impostos e contribuições a recolher')
    AS linha_so_do_ano_anterior_aparece,
  (SELECT abs(anterior) < 0.01 FROM dif WHERE nome = 'VERA CRUZ AGROPECUARIA LTDA')
    AS conta_pai_nao_duplica_filha_mapeada,
  (SELECT bool_and(abs(anterior) < 0.01) FROM dif)
    AS todas_as_empresas_fecham_no_ano_anterior;
