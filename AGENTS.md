<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- DRE reports and drill-downs must share `bp_dre_movimento_sem_hedge` and subtract the Hedge child movement from its imported synthetic parent within the same import, company, and period; this prevents double counting without modifying source entries.
- `bp_dre_relatorio` aggregates the current and previous year in one grouped pass, so a line with balance only in the previous year stays in the report; BP rows and drill-downs go through `bp_dre_saldo_sem_filhas`, which subtracts the nearest descendant accounts that have their own, more specific BP mapping in the same import. This keeps Assets equal to Liabilities + Equity in both columns without editing source entries.
- Livestock inventory uses the supplied browser-side workbook parser and an authenticated, security-invoker atomic import RPC; replace only category balances in submitted month/regime pairs to avoid stale categories and partial imports.
- Internal management reads require approved registration; administrative writes also require the database admin role, while stock writes remain available to approved users. Keep intentional public report reads separate and exclude adjustment author identifiers and emails from anonymous grants.

- Stock balances are an intentional public read-only report; expose only balance columns to anonymous users, keep the page outside the authenticated layout, and preserve approved-user-only stock writes. This allows password-free consultation without opening imports or source-file metadata.

- Keep livestock sex classification and pasture-group aggregation in the shared stock modules; imports, summaries, charts and exports must use the same weighted totals to prevent inconsistent balances.

- Breeding stock (matrizes, reprodutores, touros in Pasto) is stored net of accumulated depreciation: the workbook parser subtracts the paired depreciation block's closing balance and keeps `depreciacao_acumulada`/`depreciacao_mes` alongside; all totals read the net `valor_contabil`, so gross is always net + accumulated. Keeps stock aligned with the ledger without a second valuation path.

- Keep device adaptation in AppLayout and the shared report styles, with `report-filters` for filter rows; contain wide financial tables in their own horizontal scroll areas and retain print layouts and accounting alignment. This prevents page-wide overflow without changing report data.

- Hedge reports are extracted from the PDF by the AI Gateway SDK in `src/lib/hedge-extracao.server.ts`, streamed through `/api/hedge-extrair` with keep-alive lines, and saved by the atomic security-invoker `importar_relatorio_hedge` RPC; the field list in `src/lib/hedge.ts` drives the JSON schema, the preview grid and the import payload, so all three stay in sync and long reads do not time out.
- Keep every Hedge indicator, check and formatter in `src/lib/hedge.ts` and reuse it in cards, tables, charts and tests; hedge data is an intentional public read-only report on a route outside the authenticated layout, while imports, the PDF bucket and the report file columns stay limited to approved users.
- Tests under `src/lib/*.test.ts` use `node:test` and run with `bun test`; vitest is not installed.
