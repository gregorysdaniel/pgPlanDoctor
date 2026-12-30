# pgPlanDoctor

Visualizador de planos de execução do PostgreSQL. A aplicação lê a saída JSON de `EXPLAIN ANALYZE`, exibe o fluxo de linhas entre operadores e destaca diferenças entre estimativas e medições. O processamento ocorre no navegador, sem conexão com o banco ou envio do plano a um servidor.

O suporte e a validação da interface são exclusivos de navegadores em desktop.

**[Analisar um plano](https://gregorysdaniel.github.io/pgPlanDoctor/)** · [Guias](https://gregorysdaniel.github.io/pgPlanDoctor/#/aprender) · [Glossário](https://gregorysdaniel.github.io/pgPlanDoctor/#/aprender/glossario) · [Regras de análise](https://gregorysdaniel.github.io/pgPlanDoctor/#/sobre)

## Gerar e carregar um plano

Para explorar a interface sem acessar um banco, selecione um plano em **Exemplos** e depois clique em **Analisar plano**. Para analisar uma consulta própria, copie o comando em **Como obter o JSON**. Substitua o `SELECT` abaixo pela consulta que deseja medir e execute o comando no PostgreSQL.

**Atenção** — A opção `ANALYZE` executa a instrução. Revise comandos que alteram dados antes de gerar o plano.

```sql
EXPLAIN (ANALYZE, FORMAT JSON)
SELECT * FROM your_table
WHERE your_column = 42;
```

1. Cole a saída JSON no editor ou use **Importar** para abrir um arquivo local.
2. Clique em **Analisar plano** ou pressione `Ctrl + Enter` no editor (`⌘ + Enter` no macOS).
3. Percorra a árvore da esquerda para a direita. Clique em um operador ou use Enter ou Espaço para consultar linhas, tempos, loops e custos. As abas de condições, buffers e saída aparecem conforme os campos disponíveis.
4. Selecione um ponto de atenção para centralizar o operador e consultar as medições, a interpretação, a ação sugerida e a forma de validação.

O editor aceita um array com um documento, um objeto com a propriedade `Plan` ou o operador raiz. Cada operador precisa de `Node Type`, `Plan Rows`, `Actual Rows`, `Actual Loops` e `Actual Total Time`. A opção `BUFFERS` é facultativa. Consulte a [referência do EXPLAIN no PostgreSQL 17](https://www.postgresql.org/docs/17/sql-explain.html).

## Interpretar a árvore

As setas indicam o caminho das linhas até o resultado. Cada operador mostra linhas e tempo acumulados. A barra compara seu tempo inclusivo com o da raiz. Como o tempo de um operador pode incluir trabalho dos filhos, somar os tempos de todos os nós pode contar o mesmo trabalho mais de uma vez.

Use a roda do mouse ou os botões de zoom para mudar a escala, arraste o fundo para mover a árvore e use **Ajustar à tela** para voltar ao enquadramento inicial. O card **Resultado** mostra o total de linhas e os tempos de execução e planejamento quando informados no plano.

## Histórico e privacidade

O navegador mantém até dez planos recentes no `localStorage`. Analisar novamente o mesmo JSON atualiza sua posição. O histórico pode conter nomes de tabelas, filtros e valores presentes nas expressões. Use **Limpar histórico**, abaixo da lista de planos recentes, para remover os planos salvos. **Limpar**, ao lado de **Analisar plano**, apaga o JSON e o SQL da entrada atual.

## Heurísticas e benchmark

As regras R01 a R06 sinalizam divergências de cardinalidade, filtros com alto descarte, ordenação antes de um limite e trabalho repetido em junções. Um operador pode acionar várias regras. Para verificar uma hipótese, compare a mesma consulta antes e depois da mudança em condições equivalentes.

A página [Sobre](https://gregorysdaniel.github.io/pgPlanDoctor/#/sobre) reúne os limiares e a comparação de cada regra. Os scripts, planos e medições estão no repositório [pgPlanDoctor-benchmark](https://github.com/gregorysdaniel/pgPlanDoctor-benchmark).

## Desenvolvimento e documentação

O projeto foi desenvolvido como parte do Trabalho de Conclusão de Curso em Engenharia de Computação da Universidade do Vale do Itajaí (UNIVALI).

A aplicação utiliza Vue 3 e TypeScript, com D3 para posicionar os nós da árvore e Element Plus nos componentes da interface. O funcionamento dos componentes, do processamento e do histórico está descrito na [documentação de arquitetura](docs/architecture.md). A [direção visual](docs/visual-direction.md) explica a organização da interface e o uso das cores.

Para relatar dificuldades ou sugerir melhorias, utilize o [formulário de feedback](https://docs.google.com/forms/d/e/1FAIpQLSeXqZDfLya7yDvoR3p8gYea43z7M2ohOUgiCvCSDI2hL43VxA/viewform).

## Executar localmente

Para executar uma cópia local, utilize **Node.js 22.13 ou superior**. Na pasta do projeto:

```bash
npm ci
npm run dev
```

Abra o endereço indicado pelo Vite no terminal.

Para executar os testes:

```bash
npm test
```

Para verificar o código e formatar os arquivos:

```bash
npm run lint
npm run format
```

Para gerar e conferir o build de produção:

```bash
npm run build
npm run preview
```

Os links de feedback e benchmark já têm endereços padrão. Caso queira substituí-los na cópia local, crie um arquivo `.env` com as variáveis opcionais `VITE_FEEDBACK_FORM_URL` e `VITE_BENCHMARK_GITHUB_URL`.

## Publicação

O [workflow de publicação](.github/workflows/deploy-pages.yml) publica no GitHub Pages após um push em `main` ou por acionamento manual, se os testes passarem. O [workflow de CI](.github/workflows/ci.yml) executa o lint, a checagem de formatação, os testes e o build em pull requests e nas demais branches.
