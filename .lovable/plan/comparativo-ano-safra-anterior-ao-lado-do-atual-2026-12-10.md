# Comparativo: ano-safra anterior ao lado do atual

## Objetivo
Na guia Comparativo, cada mês passa a mostrar duas colunas lado a lado: o mesmo mês do ano-safra anterior e o do ano-safra atual. Assim a tela permite comparar mês a mês dentro da safra e também contra o ano anterior.

## Como a tela vai ficar

```text
                         |     Abr      |     Mai      | ... |   Acumulado
Atividade / Indicador    | 25/26 | 26/27 | 25/26 | 26/27 | ... | 25/26 | 26/27 | Var. %
BOVINOS / COMPOSTO
  Receita Bruta          |  ...  |  ...  |  ...  |  ...  |     |  ...  |  ...  |  +12%
  ...
  Resultado da Atividade |  ...  |  ...  |  ...  |  ...  |     |  ...  |  ...  |  -5%
  Margem do Resultado    |  ...  |  ...  |  ...  |  ...  |     |  ...  |  ...  |
```

- Cabeçalho em dois níveis: o mês em cima (ocupando as duas colunas) e, embaixo, o ano-safra de cada coluna.
- A coluna do ano anterior fica com fundo suave e texto mais discreto; a do ano atual continua em destaque, para a leitura não se confundir.
- Uma linha divisória fina separa um mês do outro.
- O Acumulado também vem em par (anterior e atual), seguido de uma coluna de variação % do acumulado atual contra o anterior.
- A margem do resultado é calculada para os dois anos.
- O bloco "Mês base / Mês comparado" e os filtros de período continuam iguais; o texto de apoio passa a citar a comparação com a safra anterior.
- Meses sem dados em um dos anos aparecem com "-".

## Exportações
- Excel: mesmas colunas da tela (cada mês com anterior e atual, acumulado dos dois anos e variação %).
- PDF: mesma tabela em paisagem; como dobra o número de colunas, a fonte da tabela é reduzida na impressão para caber na página.

## Regras de cálculo
- Os valores do ano anterior usam as mesmas regras do ano atual (rateios, despesas administrativas, vendas, Hedge).
- Os percentuais de rateio aplicados ao ano anterior são os mesmos do mês correspondente do ano atual, igual ao Balancete Gerencial, para que os números das duas telas confiram.
- Ajustes gerenciais lançados no ano-safra anterior entram nas colunas do ano anterior.
- Nenhuma fórmula existente é alterada.

## Detalhes técnicos
- Arquivo: `src/routes/_authenticated/comparativo.tsx` (único arquivo alterado; sem mudança no banco).
- `balancete_periodo` já devolve `safra_ano` para a safra pedida e a anterior (é assim que o Balancete Gerencial monta `[safraAtual - 1, safraAtual]` com uma chamada); o primeiro passo é confirmar isso com uma consulta e então chamar `montarRelatorio(rows, [safra - 1, safra], ...)` por mês.
- Consulta de ajustes passa a usar `.in("safra_ano", [safra - 1, safra])`.
- `porMes` passa a guardar `porAtividade[atividade][safraAno]`; `valor` e `acumulado` recebem o ano-safra.
- Variação %: `(atual - anterior) / |anterior|`, "-" quando o anterior é zero.
- Cabeçalho com `colSpan={2}` por mês; ajustar `colSpan` das linhas de atividade.
- Conferência: comparar um mês da tela com o Balancete Gerencial do mesmo mês (os dois anos) e abrir a tela no navegador.

## Ideias opcionais
- Variação % também em cada mês (deixa a tabela bem mais larga).
- Botão para ocultar/mostrar as colunas do ano anterior.
