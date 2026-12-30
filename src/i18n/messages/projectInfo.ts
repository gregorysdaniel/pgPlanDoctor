export const ptBR = {
  'about.title': 'Sobre o pgPlanDoctor',
  'about.intro':
    'O pgPlanDoctor transforma a saída de <code>EXPLAIN (ANALYZE, FORMAT JSON)</code> em uma árvore de operadores e compara as estimativas do PostgreSQL com as medições da execução.',
  'about.feedbackPrompt': 'Encontrou um erro ou tem uma sugestão?',
  'about.feedbackLink': 'Envie um feedback.',
  'about.howTitle': 'Como a análise funciona',
  'about.howText':
    'O navegador processa o JSON sem enviá-lo a um servidor. O histórico mantém os dez últimos planos no localStorage. Para removê-los, limpe os dados do site.',
  'about.pipeline.parse.title': 'Validação do plano',
  'about.pipeline.parse.text':
    'A entrada pode ser o documento JSON do EXPLAIN, um objeto com Plan ou o operador raiz. Cada operador deve ter Node Type, Plan Rows, Actual Rows, Actual Loops e Actual Total Time.',
  'about.pipeline.model.title': 'Leitura da árvore',
  'about.pipeline.model.text':
    'As setas ligam os operadores de origem ao resultado. Cada nó conserva as relações, os filtros, as condições e as métricas disponíveis no plano.',
  'about.pipeline.rules.title': 'Avaliação das heurísticas',
  'about.pipeline.rules.text':
    'Cada operador pode acionar várias regras. Os totais de linhas e tempo incluem Actual Loops. Os contadores de buffers mantêm os valores originais.',
  'about.attentionText': 'Para testar uma hipótese, compare as medições no banco antes e depois da alteração.',
  'about.validationTitle': 'Regras, limiares e validação',
  'about.validationText':
    'O benchmark de cada regra compara a mesma consulta antes e depois de uma alteração controlada, com os mesmos dados e parâmetros.',
  'about.benchmarkAria': 'Comparações do benchmark',
  'about.rule': 'Regra',
  'about.heuristic': 'Heurística',
  'about.activation': 'Quando é acionada',
  'about.comparison': 'Comparação realizada',
  'about.protocol':
    'O protocolo completo, os scripts, as medições e os planos coletados permanecem na documentação do benchmark.',
  'about.github': 'Ver benchmark no GitHub',
  'about.limitsTitle': 'Limites',
  'about.limitsText': 'A análise usa somente os dados disponíveis no plano.',
  'about.limitHeuristics':
    'Os limiares são sinais investigativos, não diagnósticos. Volumes, distribuições, índices, configuração e concorrência podem mudar o resultado.',
  'about.limitIndexes':
    'O plano não lista os índices existentes na tabela. Antes de executar um comando sugerido, confira se já existe um índice equivalente.',
  'about.limitTypes':
    'O plano não informa o tipo das colunas. Quando o filtro converte a coluna ou aplica uma função a ela, como em id::text, o índice pode não ser usado ou o PostgreSQL pode recusar o comando.',
  'about.limitCommand':
    'CREATE INDEX bloqueia escritas na tabela durante a criação e não funciona em tabelas externas. Teste o comando fora de produção antes de aplicá-lo.',
  'about.limitExecution':
    'EXPLAIN ANALYZE executa a instrução. Comandos que alteram dados devem ser revisados e, quando apropriado, testados dentro de uma transação que possa ser revertida.',
  'about.limitFormat':
    'O parser espera métricas produzidas por EXPLAIN (ANALYZE, FORMAT JSON). Planos sem execução real não possuem todos os campos obrigatórios usados pela análise.',
  'about.r01.name': 'Estimativa de linhas divergente',
  'about.r01.activation':
    'Em nós executados, exceto Limit, quando q-error = max(max(Plan Rows, 1) ÷ max(Actual Rows, 1), razão inversa) é maior ou igual a 10. Se um Limit interrompe a leitura do nó, a regra só considera Actual Rows acima de Plan Rows.',
  'about.r01.comparison':
    'Estimativa sem considerar a relação entre colunas → estatísticas que representam essa relação',
  'about.r02.name': 'Leitura ampla para filtro seletivo',
  'about.r02.activation':
    'Seq Scan sem função reconhecida no Filter, com Rows Removed by Filter × Actual Loops ≥ 1.000 e descarte ≥ 80% das linhas examinadas.',
  'about.r02.comparison': 'Leitura completa da tabela → busca direcionada por um índice',
  'about.r03.name': 'Índice com filtro residual',
  'about.r03.activation':
    'Index Scan com Rows Removed by Filter × Actual Loops ≥ 1.000 e descarte ≥ 80% da soma entre linhas descartadas e produzidas.',
  'about.r03.comparison': 'Índice atende somente parte do filtro → índice atende as condições combinadas',
  'about.r04.name': 'Função aplicada no filtro',
  'about.r04.activation':
    'Seq Scan cujo Filter contém lower, upper, date_trunc, coalesce, substring ou trim, com ao menos 1.000 linhas e 80% descartados.',
  'about.r04.comparison': 'Índice no valor original → índice compatível com a expressão usada no filtro',
  'about.r05.name': 'Ordenação ampla antes de LIMIT',
  'about.r05.activation':
    'Limit com filho Sort direto: a soma de Actual Rows × Actual Loops dos filhos do Sort deve ser ≥ 1.000 e ≥ 10 vezes as linhas acumuladas do Limit.',
  'about.r05.comparison': 'Ordenação após uma leitura ampla → índice entrega as linhas na ordem solicitada',
  'about.r06.name': 'Trabalho interno repetido',
  'about.r06.activation':
    'Nested Loop com ao menos dois filhos: o segundo filho tem Actual Loops ≥ 10 e Actual Total Time × Actual Loops ≥ 10 ms.',
  'about.r06.comparison': 'Leitura ampla repetida no ramo interno → índice reduz o trabalho de cada repetição',
}

export const en: typeof ptBR = {
  'about.title': 'About pgPlanDoctor',
  'about.intro':
    'pgPlanDoctor turns <code>EXPLAIN (ANALYZE, FORMAT JSON)</code> output into an operator tree and compares PostgreSQL estimates with execution metrics.',
  'about.feedbackPrompt': 'Found an issue or have a suggestion?',
  'about.feedbackLink': 'Send feedback.',
  'about.howTitle': 'How analysis works',
  'about.howText':
    'Your browser processes the JSON locally without sending it to a server. The ten most recent plans stay in localStorage until you clear the site data or replace them with newer plans.',
  'about.pipeline.parse.title': 'Plan validation',
  'about.pipeline.parse.text':
    'Input can be an EXPLAIN JSON document, an object with Plan, or a root operator. Each operator needs Node Type, Plan Rows, Actual Rows, Actual Loops and Actual Total Time.',
  'about.pipeline.model.title': 'Reading the tree',
  'about.pipeline.model.text':
    'Arrows connect source operators to the result. Each node retains the relations, filters, conditions and metrics reported in the plan.',
  'about.pipeline.rules.title': 'Heuristic evaluation',
  'about.pipeline.rules.text':
    'Each operator can trigger multiple rules. Row and time totals account for Actual Loops. Buffer counters retain their original values.',
  'about.attentionText': 'Test each hypothesis by comparing database measurements before and after the change.',
  'about.validationTitle': 'Rules, thresholds, and validation',
  'about.validationText':
    'Each benchmark compares the same query before and after a controlled change with the same dataset and parameters.',
  'about.benchmarkAria': 'Benchmark comparisons',
  'about.rule': 'Rule',
  'about.heuristic': 'Heuristic',
  'about.activation': 'Trigger conditions',
  'about.comparison': 'Comparison performed',
  'about.protocol':
    'The full protocol, scripts, measurements, and collected plans remain in the benchmark documentation.',
  'about.github': 'View benchmark on GitHub',
  'about.limitsTitle': 'Limitations',
  'about.limitsText': 'Analysis uses only the data available in the plan.',
  'about.limitHeuristics':
    'Thresholds are investigative signals, not diagnoses. Volumes, distributions, indexes, configuration, and concurrency can change the outcome.',
  'about.limitIndexes':
    'The plan does not list the indexes that exist on the table. Before running a suggested command, check whether an equivalent index already exists.',
  'about.limitTypes':
    'The plan does not report column types. When the filter casts the column or applies a function to it, as in id::text, the index may not be used or PostgreSQL may reject the command.',
  'about.limitCommand':
    'CREATE INDEX blocks writes to the table while it runs and does not work on foreign tables. Test the command outside production before applying it.',
  'about.limitExecution':
    'EXPLAIN ANALYZE executes the statement. Data-changing commands should be reviewed and, where appropriate, tested inside a transaction that can be rolled back.',
  'about.limitFormat':
    'The parser expects metrics produced by EXPLAIN (ANALYZE, FORMAT JSON). Plans without actual execution do not contain every required field used by the analysis.',
  'about.r01.name': 'Row estimate mismatch',
  'about.r01.activation':
    'On executed nodes other than Limit, when q-error = max(max(Plan Rows, 1) ÷ max(Actual Rows, 1), inverse ratio) is greater than or equal to 10. If a Limit stops the node early, the rule only considers Actual Rows above Plan Rows.',
  'about.r01.comparison': 'Estimate ignores relationships between columns → statistics capture those relationships',
  'about.r02.name': 'Broad scan for a selective filter',
  'about.r02.activation':
    'Seq Scan without a recognized function in Filter, with Rows Removed by Filter × Actual Loops ≥ 1,000 and at least 80% of examined rows discarded.',
  'about.r02.comparison': 'Full table scan → index-directed lookup',
  'about.r03.name': 'Index with a residual filter',
  'about.r03.activation':
    'Index Scan with Rows Removed by Filter × Actual Loops ≥ 1,000 and at least 80% of examined rows removed by the filter.',
  'about.r03.comparison': 'Index supports only part of the filter → index supports the combined conditions',
  'about.r04.name': 'Function applied in the filter',
  'about.r04.activation':
    'Seq Scan whose Filter contains lower, upper, date_trunc, coalesce, substring, or trim, with at least 1,000 rows and 80% discarded.',
  'about.r04.comparison': 'Index on the original value → index compatible with the expression used in the filter',
  'about.r05.name': 'Large sort before LIMIT',
  'about.r05.activation':
    'Limit with a direct Sort child: the sum of Actual Rows × Actual Loops from the Sort children must be ≥ 1,000 and ≥ 10 times the Limit’s accumulated rows.',
  'about.r05.comparison': 'Sort after a broad scan → index returns rows in the requested order',
  'about.r06.name': 'Repeated inner work',
  'about.r06.activation':
    'Nested Loop with at least two children: the second child has Actual Loops ≥ 10 and Actual Total Time × Actual Loops ≥ 10 ms.',
  'about.r06.comparison': 'Repeated broad scan in the inner branch → index reduces the work of each repetition',
}
