"""Read-only access regressions for public livestock balances; no rows are changed."""
import os
import unittest
import requests

class PublicStockAccess(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.url = os.environ['SUPABASE_URL'] + '/rest/v1/'
        cls.headers = {'apikey': os.environ['SUPABASE_PUBLISHABLE_KEY']}

    def test_balances_are_readable_without_session(self):
        r = requests.get(self.url + 'estoque_bovinos', headers=self.headers,
                         params={'select': 'competencia,regime,quantidade,valor_contabil', 'competencia': 'eq.2026-11-01'}, timeout=30)
        self.assertEqual(r.status_code, 200)
        rows = r.json()
        self.assertEqual(sum(float(row['quantidade']) for row in rows), 36964)
        self.assertAlmostEqual(sum(float(row['valor_contabil']) for row in rows), 190245290.72, places=2)  # líquido da depreciação de matrizes e reprodutores

    def test_source_file_metadata_is_not_public(self):
        r = requests.get(self.url + 'estoque_bovinos', headers=self.headers,
                         params={'select': 'arquivo_origem', 'limit': 1}, timeout=30)
        self.assertEqual(r.status_code, 401)

    def test_pasto_groups_are_public_and_preserve_november_balances(self):
        r = requests.get(self.url + 'estoque_bovinos', headers=self.headers,
                         params={'select': 'sexo,quantidade,valor_contabil', 'competencia': 'eq.2026-11-01', 'regime': 'eq.PASTO'}, timeout=30)
        self.assertEqual(r.status_code, 200)
        rows = r.json()
        for sex, quantity, value in [('MACHO', 16272, 77006572.10), ('FEMEA', 4508, 15931110.15), (None, 1938, 5590114.86)]:
            with self.subTest(sexo=sex):
                group = [row for row in rows if row['sexo'] == sex]
                self.assertEqual(sum(row['quantidade'] for row in group), quantity)
                self.assertAlmostEqual(sum(float(row['valor_contabil']) for row in group), value, places=2)

    def test_breeding_stock_is_net_of_accumulated_depreciation(self):
        r = requests.get(self.url + 'estoque_bovinos', headers=self.headers,
                         params={'select': 'categoria,valor_por_cabeca,valor_contabil,depreciacao_acumulada,depreciacao_mes', 'competencia': 'eq.2026-11-01', 'regime': 'eq.PASTO'}, timeout=30)
        self.assertEqual(r.status_code, 200)
        rows = {row['categoria']: row for row in r.json()}
        self.assertAlmostEqual(float(rows['REPRODUTORES']['valor_por_cabeca']), 8378.33, places=2)
        self.assertAlmostEqual(sum(float(row['depreciacao_acumulada']) for row in rows.values()), 838840.03, places=2)
        self.assertAlmostEqual(sum(float(row['depreciacao_mes']) for row in rows.values()), 62304.08, places=2)
        self.assertEqual([c for c, row in rows.items() if float(row['depreciacao_acumulada']) != 0], ['MATRIZES', 'REPRODUTORES'])

    def test_import_still_requires_session(self):
        r = requests.post(self.url + 'rpc/importar_estoque_bovinos', headers=self.headers,
                          json={'p_linhas': [], 'p_arquivo': 'teste-sem-sessao.xlsx'}, timeout=30)
        self.assertEqual(r.status_code, 401)

if __name__ == '__main__':
    unittest.main()
