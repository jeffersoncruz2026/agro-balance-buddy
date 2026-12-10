"""Security regressions using a temporary test account. No existing rows are changed.
Run with TEST_AUTH_SESSION pointing to a temporary session file and TEST_STAGE
pending, admin or approved. Connection settings come from the sandbox environment.
"""
import json
import os
import unittest
from pathlib import Path
import requests

class AccessRules(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        session = json.loads(Path(os.environ['TEST_AUTH_SESSION']).read_text())
        cls.url = os.environ['SUPABASE_URL'] + '/rest/v1/'
        cls.key = os.environ['SUPABASE_PUBLISHABLE_KEY']
        cls.headers = {'apikey': cls.key, 'Authorization': 'Bearer ' + session['access_token'], 'Prefer': 'return=representation'}
        cls.stage = os.environ['TEST_STAGE']

    def request(self, method, table, **kwargs):
        return requests.request(method, self.url + table, headers=self.headers, timeout=30, **kwargs)

    def test_approval_controls_internal_reads(self):
        r = self.request('GET', 'estoque_bovinos', params={'select': 'id', 'limit': 1})
        self.assertEqual(r.status_code, 200)
        self.assertTrue(bool(r.json()))  # Stock balances are intentionally public.
        if self.stage == 'pending':
            for table in ['rateio_adm','bp_dre_lancamentos','importacoes','lancamentos','rateio_trib','conta_map','produto_map','bp_dre_importacoes','custo_map','bp_dre_conta_map','rateio','bp_dre_empresas','configuracoes','ajustes']:
                with self.subTest(table=table):
                    r = self.request('GET', table, params={'select':'id','limit':1})
                    self.assertEqual(r.status_code, 200)
                    self.assertEqual(r.json(), [])

    def test_only_approved_admin_writes_administrative_data(self):
        r = self.request('POST','rateio',json={'ano':9998,'mes':1,'linha_negocio':'TESTE SEGURANCA TEMPORARIO','percentual':1})
        if self.stage != 'admin':
            self.assertEqual(r.status_code,403)
            return
        self.assertEqual(r.status_code,201)
        row_id = r.json()[0]['id']
        try:
            r=self.request('PATCH','rateio',params={'id':'eq.'+row_id},json={'percentual':2})
            self.assertEqual(r.status_code,200)
            self.assertEqual(r.json()[0]['percentual'],2)
            r=self.request('DELETE','rateio',params={'id':'eq.'+row_id})
            self.assertEqual(r.status_code,200)
            self.assertEqual(len(r.json()),1)
        finally:
            self.request('DELETE','rateio',params={'id':'eq.'+row_id})

    def test_stock_writes_require_approval(self):
        r=self.request('POST','estoque_bovinos',json={'competencia':'9998-01-01','regime':'PASTO','categoria':'TESTE SEGURANCA TEMPORARIO','quantidade':1})
        if self.stage == 'pending':
            self.assertEqual(r.status_code,403)
            return
        self.assertEqual(r.status_code,201)
        row_id=r.json()[0]['id']
        try:
            r=self.request('PATCH','estoque_bovinos',params={'id':'eq.'+row_id},json={'quantidade':2})
            self.assertEqual(r.status_code,200)
            self.assertEqual(r.json()[0]['quantidade'],2)
            r=self.request('DELETE','estoque_bovinos',params={'id':'eq.'+row_id})
            self.assertEqual(r.status_code,200)
            self.assertEqual(len(r.json()),1)
        finally:
            self.request('DELETE','estoque_bovinos',params={'id':'eq.'+row_id})

    def test_public_adjustment_values_but_not_authors(self):
        headers={'apikey':self.key}
        r=requests.get(self.url+'ajustes',headers=headers,params={'select':'id,valor','limit':1},timeout=30)
        self.assertEqual(r.status_code,200)
        for field in ['user_email','user_id']:
            r=requests.get(self.url+'ajustes',headers=headers,params={'select':field,'limit':1},timeout=30)
            self.assertEqual(r.status_code,401)

if __name__ == '__main__':
    unittest.main()
