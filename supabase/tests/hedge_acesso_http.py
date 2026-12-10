"""Visitantes sem login não leem nem gravam dados de hedge. Rodar: python3 supabase/tests/hedge_acesso_http.py"""
import json, os, urllib.request, urllib.error

env = dict(l.strip().split("=", 1) for l in open(".env") if "=" in l and not l.startswith("#"))
URL = env["VITE_SUPABASE_URL"].strip('"'); KEY = env["VITE_SUPABASE_PUBLISHABLE_KEY"].strip('"')

def chamar(metodo, caminho, corpo=None):
    req = urllib.request.Request(URL + caminho, method=metodo, data=json.dumps(corpo).encode() if corpo is not None else None,
                                 headers={"apikey": KEY, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r: return r.status, r.read().decode()
    except urllib.error.HTTPError as e: return e.code, e.read().decode()

TABELAS = ["hedge_relatorios", "hedge_boi_posicao", "hedge_boi_abates", "hedge_boi_estrategias", "hedge_boi_vencimentos", "hedge_agricola", "hedge_resultado_mensal", "hedge_fluxo_recursos"]
for t in TABELAS:
    status, corpo = chamar("GET", f"/rest/v1/{t}?select=*&limit=1")
    assert status in (401, 403), f"{t}: visitante recebeu {status} {corpo[:80]}"
status, corpo = chamar("POST", "/rest/v1/rpc/importar_relatorio_hedge", {"p_competencia": "2099-01-01", "p_arquivo_path": "x", "p_arquivo_nome": "x", "p_dados": {}})
assert status in (401, 403), f"importação: visitante recebeu {status}"
status, corpo = chamar("POST", "/storage/v1/object/list/relatorios-hedge", {"prefix": ""})
assert status != 200 or json.loads(corpo) == [], "visitante listou PDFs de hedge"
print("ok: visitantes sem acesso às tabelas, à importação e aos PDFs de hedge")
