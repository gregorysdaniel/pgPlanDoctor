export const ptBR = {
  'heuristic.r01.title': 'Estimativa de linhas distante da realidade',
  'heuristic.r01.shortTitle': 'Estimativa distante',
  'heuristic.r01.interpretation':
    'O planner tomou a decisão usando uma previsão diferente do que aconteceu na execução. Isso pode influenciar a escolha dos scans, das junções e da ordem das operações.',
  'heuristic.r01.prefix': 'Investigue um ',
  'heuristic.r01.term': 'ajuste de estatísticas',
  'heuristic.r01.suffix': ' da tabela e, quando houver colunas relacionadas, avalie estatísticas estendidas.',
  'heuristic.r01.explanation':
    'É a atualização das informações que o PostgreSQL usa para estimar quantas linhas cada operação deve encontrar. Normalmente começa com o comando ANALYZE.',
  'heuristic.r01.validation':
    'Atualize ou amplie as estatísticas e gere o plano novamente. Compare as linhas estimadas e reais no mesmo nó e verifique se a mudança também afetou o plano.',
  'heuristic.r01.doc': 'Documentação do PostgreSQL sobre estatísticas do planner',
  'heuristic.r02.title': 'Muitas linhas descartadas',
  'heuristic.r02.shortTitle': 'Muitas linhas descartadas',
  'heuristic.r02.interpretation':
    'O filtro retorna uma parcela pequena das linhas examinadas. A leitura completa da tabela pode se tornar relevante conforme ela crescer.',
  'heuristic.r02.prefix': 'Avalie se um ',
  'heuristic.r02.term': 'índice',
  'heuristic.r02.suffix': ' nas colunas usadas pelo filtro pode reduzir a quantidade de linhas examinadas.',
  'heuristic.r02.explanation':
    'É uma estrutura auxiliar que ajuda o PostgreSQL a localizar linhas sem percorrer toda a tabela. Ela ocupa espaço e adiciona custo às escritas.',
  'heuristic.r02.validation':
    'Compare o EXPLAIN ANALYZE antes e depois da alteração. Verifique o tempo, os buffers, as linhas descartadas e o tipo de scan escolhido.',
  'heuristic.r02.doc': 'Documentação do PostgreSQL sobre índices',
  'heuristic.r03.title': 'Índice ainda encontra muitos candidatos',
  'heuristic.r03.shortTitle': 'Muitos candidatos no índice',
  'heuristic.r03.interpretation':
    'O índice ajuda em uma parte da busca, mas outra condição ainda é aplicada depois e elimina muitos resultados.',
  'heuristic.r03.prefix': 'Avalie se um ',
  'heuristic.r03.term': 'índice composto',
  'heuristic.r03.suffix': ' compatível com as condições da consulta pode filtrar melhor os candidatos.',
  'heuristic.r03.explanation':
    'É um índice formado por mais de uma coluna. A ordem dessas colunas deve acompanhar a forma como a consulta filtra os dados.',
  'heuristic.r03.validation':
    'Compare os planos antes e depois. Verifique se mais condições aparecem no Index Cond, se diminuem as linhas descartadas e como variam tempo e buffers.',
  'heuristic.r03.doc': 'Documentação do PostgreSQL sobre índices multicoluna',
  'heuristic.r04.title': 'Função aplicada durante uma leitura ampla',
  'heuristic.r04.shortTitle': 'Função em leitura ampla',
  'heuristic.r04.interpretation':
    'Um índice comum na coluna pode não atender a uma busca feita sobre o resultado da função.',
  'heuristic.r04.prefix': 'Avalie se um ',
  'heuristic.r04.term': 'índice de expressão',
  'heuristic.r04.suffix':
    ' compatível com {function}(...) pode evitar a leitura ampla sem mudar o resultado da consulta.',
  'heuristic.r04.explanation':
    'É um índice criado sobre o resultado de uma expressão, como lower(email), em vez de usar somente o valor original da coluna.',
  'heuristic.r04.validation':
    'Crie o índice apenas no cenário de teste e gere o plano novamente. Verifique o tipo de scan, as linhas descartadas, o tempo e os buffers.',
  'heuristic.r04.doc': 'Documentação do PostgreSQL sobre índices de expressão',
  'heuristic.r05.title': 'Muitas linhas ordenadas para um resultado pequeno',
  'heuristic.r05.shortTitle': 'Ordenação excessiva',
  'heuristic.r05.interpretation':
    'A consulta organiza um conjunto muito maior do que o resultado final. Em alguns casos, o PostgreSQL pode ler os dados já na ordem necessária e parar mais cedo.',
  'heuristic.r05.prefix': 'Avalie se um ',
  'heuristic.r05.term': 'índice para ordenação',
  'heuristic.r05.suffix': ' compatível com o filtro e o ORDER BY pode evitar ou reduzir o trabalho do Sort.',
  'heuristic.r05.explanation':
    'É um índice cujas colunas e direções acompanham a ordem pedida pela consulta, permitindo ler primeiro as linhas desejadas.',
  'heuristic.r05.validation':
    'Compare os planos com a mesma consulta e o mesmo LIMIT. Verifique se o Sort desapareceu, quantas linhas foram lidas e como variam tempo e buffers.',
  'heuristic.r05.doc': 'Documentação do PostgreSQL sobre índices e ORDER BY',
  'heuristic.r06.title': 'Busca interna repetida',
  'heuristic.r06.shortTitle': 'Busca interna repetida',
  'heuristic.r06.interpretation':
    'Cada linha do lado externo dispara uma nova busca no lado interno. Mesmo uma busca curta pode se tornar cara quando é repetida muitas vezes.',
  'heuristic.r06.indexPrefix': 'A busca já usa o ',
  'heuristic.r06.indexRelationPrefix': 'A busca em {relation} já usa o ',
  'heuristic.r06.indexTerm': 'índice',
  'heuristic.r06.indexSuffix':
    ' {index}, então criar outro igual não ajuda. Este operador é executado para cada linha {outer}: {loops} vezes. Veja se algum filtro pode reduzir essas linhas antes da junção.',
  'heuristic.r06.outerRelation': 'de {relation}',
  'heuristic.r06.outerSide': 'do outro lado da junção',
  'heuristic.r06.prefix': 'Avalie se um ',
  'heuristic.r06.term': 'índice para junção',
  'heuristic.r06.suffix': ' pode tornar cada busca interna mais direta.',
  'heuristic.r06.explanation':
    'É um índice criado nas colunas usadas para relacionar as tabelas, ajudando o PostgreSQL a localizar as correspondências de cada linha.',
  'heuristic.r06.validation':
    'Confirme que o resultado é o mesmo. Compare os loops, o tempo acumulado e a duração da consulta antes e depois da alteração. Veja também se Memoize ou Materialize já reaproveitam resultados.',
  'heuristic.r06.doc': 'Documentação do PostgreSQL sobre leitura de planos',
}

export const en: typeof ptBR = {
  'heuristic.r01.title': 'Large row estimate discrepancy',
  'heuristic.r01.shortTitle': 'Row estimate off',
  'heuristic.r01.interpretation':
    'The planner made its decision using a forecast that differed from what happened during execution. This may influence scan choices, joins, and operation order.',
  'heuristic.r01.prefix': 'Consider ',
  'heuristic.r01.term': 'updating the statistics',
  'heuristic.r01.suffix': ' for the table and, when columns are related, consider extended statistics.',
  'heuristic.r01.explanation':
    'This updates the information PostgreSQL uses to estimate how many rows each operation will find. It usually starts with the ANALYZE command.',
  'heuristic.r01.validation':
    'Update or extend the statistics and generate the plan again. Compare estimated and actual rows at the same node and check whether the plan also changed.',
  'heuristic.r01.doc': 'PostgreSQL documentation on planner statistics',
  'heuristic.r02.title': 'Many rows discarded',
  'heuristic.r02.shortTitle': 'Many rows discarded',
  'heuristic.r02.interpretation':
    'The filter returns a small proportion of the rows examined. Scanning the entire table may become more costly as it grows.',
  'heuristic.r02.prefix': 'Consider whether an ',
  'heuristic.r02.term': 'index',
  'heuristic.r02.suffix': ' on the filtered columns could reduce the number of examined rows.',
  'heuristic.r02.explanation':
    'An index is an auxiliary structure that helps PostgreSQL locate rows without scanning the entire table. It uses space and adds write overhead.',
  'heuristic.r02.validation':
    'Compare EXPLAIN ANALYZE before and after the change. Check time, buffers, discarded rows, and the selected scan type.',
  'heuristic.r02.doc': 'PostgreSQL documentation on indexes',
  'heuristic.r03.title': 'Index still finds many candidates',
  'heuristic.r03.shortTitle': 'Many index candidates',
  'heuristic.r03.interpretation':
    'The index helps with part of the search, but another condition is still applied afterward and eliminates many results.',
  'heuristic.r03.prefix': 'Consider whether a ',
  'heuristic.r03.term': 'multicolumn index',
  'heuristic.r03.suffix': ' compatible with the query conditions could filter candidates more effectively.',
  'heuristic.r03.explanation':
    'This is an index built from more than one column. Their order should reflect how the query filters the data.',
  'heuristic.r03.validation':
    'Compare the plans before and after. Check whether more conditions appear in Index Cond, whether discarded rows decrease, and how time and buffers change.',
  'heuristic.r03.doc': 'PostgreSQL documentation on multicolumn indexes',
  'heuristic.r04.title': 'Function applied during a broad scan',
  'heuristic.r04.shortTitle': 'Function in a broad scan',
  'heuristic.r04.interpretation':
    'A regular index on the column may not support a search based on the function’s result.',
  'heuristic.r04.prefix': 'Consider whether an ',
  'heuristic.r04.term': 'expression index',
  'heuristic.r04.suffix':
    ' compatible with {function}(...) could avoid the broad scan without changing the query result.',
  'heuristic.r04.explanation':
    'This is an index built on the result of an expression, such as lower(email), rather than just the original column value.',
  'heuristic.r04.validation':
    'Create the index only in the test environment and generate the plan again. Check the scan type, discarded rows, time, and buffers.',
  'heuristic.r04.doc': 'PostgreSQL documentation on indexes on expressions',
  'heuristic.r05.title': 'Many rows sorted for a small result',
  'heuristic.r05.shortTitle': 'Excess sorting',
  'heuristic.r05.interpretation':
    'The query sorts a much larger set than the final result. In some cases, PostgreSQL can read data in the required order and stop earlier.',
  'heuristic.r05.prefix': 'Consider whether an ',
  'heuristic.r05.term': 'index for ordering',
  'heuristic.r05.suffix': ' compatible with the filter and ORDER BY could avoid or reduce the work done by Sort.',
  'heuristic.r05.explanation':
    'This is an index whose columns and directions match the requested order, allowing the desired rows to be read first.',
  'heuristic.r05.validation':
    'Compare plans using the same query and LIMIT. Check whether the Sort disappears, how many rows are read, and how time and buffers change.',
  'heuristic.r05.doc': 'PostgreSQL documentation on indexes and ORDER BY',
  'heuristic.r06.title': 'Repeated inner lookup',
  'heuristic.r06.shortTitle': 'Repeated inner lookup',
  'heuristic.r06.interpretation':
    'Each row from the outer side triggers another lookup on the inner side. Even a short lookup can become expensive when repeated many times.',
  'heuristic.r06.indexPrefix': 'The lookup already uses the ',
  'heuristic.r06.indexRelationPrefix': 'The lookup on {relation} already uses the ',
  'heuristic.r06.indexTerm': 'index',
  'heuristic.r06.indexSuffix':
    ' {index}, so creating an identical one will not help. This operator runs once for each row {outer}: {loops} times. Check whether a filter can reduce those rows before the join.',
  'heuristic.r06.outerRelation': 'from {relation}',
  'heuristic.r06.outerSide': 'from the other side of the join',
  'heuristic.r06.prefix': 'Consider whether an ',
  'heuristic.r06.term': 'index on the join columns',
  'heuristic.r06.suffix': ' could make each inner lookup more direct.',
  'heuristic.r06.explanation':
    'This is an index on the columns used to relate the tables, helping PostgreSQL locate matches for each row.',
  'heuristic.r06.validation':
    'Verify that the result is unchanged. Compare loops, accumulated time and query duration before and after the change. Also check whether Memoize or Materialize already reuse results.',
  'heuristic.r06.doc': 'PostgreSQL documentation on reading plans',
}
