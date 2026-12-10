"""Visitantes sem login consultam o hedge, mas não gravam, não veem o arquivo de origem nem os PDFs. Rodar: python3 supabase/tests/hedge_acesso_http.py"""
import json, os, urllib.request, urllib.error

env = dict(l.strip().split("=", 1) for l in open(".env") if "=" in l and not l.startswith("#"))
URL = env["VITE_SUPABASE_URL"].strip('"'); KEY = env["VITE_SUPABASE_PUBLISHABLE_KEY"].strip('"')

def chamar(metodo, caminho, corpo=None):
    req = urllib.request.Request(URL + caminho, method=metodo, data=json.dumps(corpo).encode() if corpo is not None else None,
                                 headers={"apikey": KEY, "Content-Type": "application/json", "User-Agent": "curl/8.5.0"})
    try:
        with urllib.request.urlopen(req) as r: return r.status, r.read().decode()
    except urllib.error.HTTPError as e: return e.code, e.read().decode()

TABELAS = ["hedge_relatorios", "hedge_boi_posicao", "hedge_boi_abates", "hedge_boi_estrategias", "hedge_boi_vencimentos", "hedge_agricola", "hedge_resultado_mensal", "hedge_fluxo_recursos"]
for t in TABELAS[1:]:
    status, corpo = chamar("GET", f"/rest/v1/{t}?select=*&limit=1")
    assert status == 200 and len(json.loads(corpo)) == 1, f"{t}: visitante recebeu {status} {corpo[:80]}"
    status, corpo = chamar("POST", f"/rest/v1/{t}", {"relatorio_id": "00000000-0000-0000-0000-000000000000"})
    assert status in (401, 403), f"{t}: visitante gravou ({status})"
status, corpo = chamar("GET", "/rest/v1/hedge_relatorios?select=id,competencia,importado_em&competencia=eq.2026-11-01")
assert status == 200 and len(json.loads(corpo)) == 1, f"relatórios: visitante recebeu {status}"
for coluna in ("arquivo_path", "arquivo_nome"):
    status, corpo = chamar("GET", f"/rest/v1/hedge_relatorios?select={coluna}&limit=1")
    assert status in (401, 403), f"{coluna}: visitante recebeu {status}"
status, corpo = chamar("DELETE", "/rest/v1/hedge_relatorios?competencia=eq.2099-01-01")
assert status in (401, 403), f"exclusão: visitante recebeu {status}"
status, corpo = chamar("POST", "/rest/v1/rpc/importar_relatorio_hedge", {"p_competencia": "2099-01-01", "p_arquivo_path": "x", "p_arquivo_nome": "x", "p_dados": {}})
assert status in (401, 403), f"importação: visitante recebeu {status}"
status, corpo = chamar("POST", "/storage/v1/object/list/relatorios-hedge", {"prefix": ""})
assert status != 200 or json.loads(corpo) == [], "visitante listou PDFs de hedge"
print("ok: visitantes só consultam o hedge; sem gravação, sem arquivo de origem e sem PDFs")
