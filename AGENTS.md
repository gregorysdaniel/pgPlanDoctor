# Orientações para agentes

## Projeto

O pgPlanDoctor é uma aplicação Vue 3 e TypeScript para analisar e visualizar planos de execução do PostgreSQL. O processamento acontece no navegador. A interface, os artigos e o glossário estão disponíveis em português e inglês.

Consulte o `README.md` para execução e publicação e `docs/architecture.md` para o funcionamento da aplicação.

## Continuidade entre sessões

- Comece com `git status --short --branch` e confira as mudanças existentes nos arquivos da tarefa. Preserve o trabalho de outras sessões.
- Para retomar uma tarefa, leia o registro correspondente em `docs/tasks/active/`, quando houver. Confira o progresso no código e no Git antes de continuar.
- Se o trabalho precisar passar para outra sessão, copie `docs/tasks/template.md` para `docs/tasks/active/<tarefa>.md` ou atualize o registro existente. Inclua o próximo passo e as validações realizadas e pendentes. Dispense o registro para mudanças concluídas na mesma sessão.
- Ao trocar de máquina ou de cópia de trabalho, confira se o registro e as alterações estão disponíveis no destino. Arquivos locais sem commit ficam na cópia original.
- Para tarefas simultâneas, prefira uma branch e uma worktree por tarefa. Coordene edições em arquivos compartilhados. Não inclua planos reais, credenciais ou conversas nos registros.
- Ao concluir uma tarefa, retire seu registro de `active/` e preserve decisões arquiteturais duradouras em `docs/decisions/`, seguindo o formato existente.

## Organização

- `src/domain/plan.ts`: modelo do plano.
- `src/domain/planParser.ts`: validação e conversão do JSON.
- `src/domain/heuristics.ts`: regras de investigação.
- `src/domain/sqlSuggestion.ts`: comandos SQL sugeridos pelas regras.
- `src/router/index.ts`: rotas, guardas, títulos e rolagem.
- `src/views/`: coordenação das páginas.
- `src/components/`: componentes da interface.
- `src/composables/usePlanSession.ts`: plano e entrada da sessão.
- `src/composables/useRecentPlans.ts`: histórico local.
- `src/composables/useTheme.ts`: tema escolhido.
- `src/composables/useClipboard.ts`: cópia de SQL.
- `src/i18n/index.ts`: estado do idioma e tradução.
- `src/i18n/messages/`: mensagens dos dois idiomas por área.
- `src/content/`: artigos e glossário nos dois idiomas.
- `src/data/`: exemplos de planos.
- `src/**/*.test.ts`: testes, ao lado do módulo testado; `src/test/explainPlan.ts` monta os planos usados neles.
- `src/styles.css`: ordem de carregamento dos estilos de `src/styles/`.

Mantenha a validação e as heurísticas no domínio. O D3 calcula o layout de uma árvore já convertida. Use o Vue Router para navegação e os composables para o estado compartilhado.

## Convenções

- Use TypeScript e componentes Vue com `<script setup lang="ts">`.
- O Prettier define a formatação e o ESLint aponta problemas no código. Formate com `npm run format`. Corrija a causa de um aviso do lint em vez de desativar a regra; exceções ficam em `eslint.config.js`, com o motivo.
- Adicione mensagens de interface em português e inglês no módulo de localização.
- Preserve os slugs e identificadores entre idiomas.
- Formate números e datas com `Intl` no idioma ativo.
- Mantenha termos de operadores, relações, índices e expressões conforme o plano original.
- Reserve comentários para decisões, limitações e casos que o código não explica por si só.
- Concentre as instruções neste arquivo. O Codex o lê diretamente e o Claude Code o importa por meio de `CLAUDE.md`. O README e a documentação devem descrever o produto, sua operação e sua arquitetura.
- Siga o padrão dos commits existentes: mensagens curtas em inglês e minúsculas.

## Planos e métricas

- Preserve as entradas aceitas pelo parser: array com um documento, objeto com `Plan` ou operador raiz isolado.
- Exija `Node Type`, `Plan Rows`, `Actual Rows`, `Actual Loops` e `Actual Total Time`.
- Valide os campos opcionais quando presentes; aceite zero e rejeite números negativos, não finitos e textos no lugar de números.
- Preserve os valores por execução. Multiplique por loops somente nos totais calculados.
- Mantenha custos separados de tempos e buffers separados de métricas por execução.
- Não multiplique contadores de buffers por loops. Diferencie contadores ausentes de contadores informados como zero.
- Identifique operadores com zero loops como não executados.
- Preserve os caminhos do JSON nas mensagens de erro e IDs únicos dos operadores na árvore.
- Mantenha o processamento e os planos recentes no navegador. O histórico tem limite de dez planos e deduplica pelo JSON original.

## Heurísticas

Preserve os identificadores R01 a R06 e a correspondência com as descrições e o benchmark. Ao alterar uma regra, atualize também os textos de acionamento e validação.

| Regra | Condição atual |
|---|---|
| R01 | Nó executado, exceto Limit, com q-error ≥ 10; as quantidades estimada e observada têm piso de 1 no cálculo; em nó interrompido por um Limit preenchido, somente quando o observado supera o estimado |
| R02 | Seq Scan sem função reconhecida no filtro, ao menos 1.000 linhas descartadas e descarte ≥ 80% |
| R03 | Index Scan com ao menos 1.000 linhas descartadas e descarte ≥ 80% |
| R04 | Seq Scan com função reconhecida no filtro, ao menos 1.000 linhas descartadas e descarte ≥ 80% |
| R05 | Limit com filho Sort direto; entradas do Sort ≥ 1.000 e ≥ 10 vezes as linhas produzidas pelo Limit |
| R06 | Ramo interno de Nested Loop com ao menos 10 loops e tempo acumulado ≥ 10 ms |

R02, R03 e R04 usam linhas acumuladas com loops. Cada achado conserva o operador de origem. Um operador pode produzir vários achados.

O comando sugerido usa somente dados do plano: `ANALYZE` na R01 e `CREATE INDEX` nas demais regras. Omita o comando quando alguma condição não for reconhecida, o operador não tiver sido executado ou a tabela não estiver identificada; não apresente modelos com lacunas.

Apresente evidência, interpretação, próximo passo, comando sugerido e forma de validação separadamente. As regras indicam pontos de investigação; sugestões precisam ser confirmadas por medição no banco.

## Interface

- Mantenha os temas escuro e claro, a composição compacta e as superfícies planas. O escuro é o padrão; a troca é manual, pelo cabeçalho, fica salva no navegador e não segue o sistema operacional.
- Defina cada cor como token nos dois temas em `src/styles/base.css`. Não use cores fixas nos módulos de estilo, e mantenha o texto com contraste de pelo menos 4,5:1 em ambos.
- Reutilize os tokens de `src/styles/base.css` para cores, espaçamento, tipografia e dimensões. Edite o módulo da área afetada.
- Use fonte de sistema na interface, Poppins na marca e JetBrains Mono em código e dados técnicos.
- Mantenha o contêiner compartilhado de até 1360 px nas páginas; a análise aproveita a largura disponível.
- Use azul para ações, foco e seleção; laranja para pontos de atenção; vermelho para erros.
- Represente tempo relativo com a escala sequencial cinza–azul existente.
- Use Phosphor Icons e os componentes do Element Plus já adotados, com os tokens do projeto.
- Escreva textos que expliquem entradas, métricas, evidências, ações ou limites concretos.
- Preserve rótulos acessíveis, foco visível, navegação por teclado, contraste e suporte a movimento reduzido.

### Entrada

Mantenha o aviso de execução na coluna de apresentação, o seletor de exemplos no cabeçalho do campo e os planos recentes abaixo da entrada. Carregar um exemplo preenche e focaliza o editor; a análise começa pela ação explícita de analisar. O editor mostra o JSON como texto simples, sem coloração nem numeração de linhas. Preserve a rolagem horizontal de linhas longas. Erros devem ficar associados ao campo sem apagar a entrada.

### Análise

Preserve o fluxo horizontal das folhas à esquerda para o resultado à direita. O nó virtual de resultado pertence somente à visualização.

Mantenha expansão local dos operadores, abas condicionais, expressões completas e separação entre valores observados, estimados e totais. A expansão considera as dimensões reais dos nós e preserva a posição do operador acionado.

O zoom altera a transformação geométrica, sem mudar as dimensões dos nós. Abaixo de 50%, os nós compactos mostram somente o número e a operação, em texto maior, com a barra de tempo e o contorno de atenção; os nós expandidos mantêm o conteúdo. Preserve pan, zoom pela roda do mouse e pelos botões de aumentar e diminuir, e o ajuste à tela, que reenquadra a árvore como na abertura.

O painel de pontos de atenção fica à esquerda e alterna entre lista e detalhe. A lista e o detalhe são organizados por nó: cada nó é um item da lista, e seu detalhe reúne todos os achados, recolhidos ao selecionar o nó e com no máximo um expandido por vez. Um achado único aparece sempre aberto. Expandir outro achado do nó ou recolher o painel preserva a câmera. Selecionar um nó ou achado na lista centraliza seu operador.

### Conteúdos e informações

Use a documentação oficial do PostgreSQL 17 como referência principal para artigos e glossário. Mantenha os artigos independentes da navegação da ferramenta, com exemplos pequenos e referências ligadas às seções correspondentes.

Na página Sobre, preserve a descrição do processamento local, as condições das heurísticas, os limites da análise e os links de feedback e benchmark.

## Validação e publicação

- Use Node.js 22.13 ou superior. Os workflows usam Node.js 24.
- Execute `npm run format`, `npm run lint`, `npm test`, `npm run build` e `git diff --check` após as alterações.
- Ao alterar o domínio, confira os exemplos e os casos afetados, incluindo zeros, campos ausentes e múltiplos achados.
- O suporte e a validação da interface são exclusivos de navegadores em desktop. Celulares e tablets ficam fora dos requisitos de qualquer tarefa.
- Para alterações visuais, confira a interface no desktop e verifique foco, abas, expansão e zoom quando afetados.
- Os testes usam Vitest e cobrem o domínio, os exemplos e as mensagens; a interface não tem testes automatizados. Não declare testes que não foram executados.
- Ao alterar uma regra, atualize os testes a partir da condição descrita neste arquivo, não do resultado do código. Não ajuste um teste só para fazê-lo passar.
- Preserve o build estático, o roteamento por hash e o suporte ao caminho base do GitHub Pages.
- `VITE_FEEDBACK_FORM_URL` e `VITE_BENCHMARK_GITHUB_URL` são opcionais; os links padrão funcionam com valores ausentes ou vazios.
- Mantenha `dist/`, `node_modules/`, `.env` e arquivos `*.tsbuildinfo` fora do versionamento.
