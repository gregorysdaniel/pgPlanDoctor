# Arquitetura da aplicação

```text
EXPLAIN JSON → parser → PlanNode → heurísticas
                              ↓
                       tela de análise
                              ↓
                 D3 calcula a posição dos nós
```

O Vue Router controla qual página está visível, o histórico de navegação, a posição da rolagem e o título da aba. `App.vue` reúne o cabeçalho compartilhado e a área da rota atual. Na análise, a barra flutuante no canto superior direito reúne os controles da árvore, o botão para ver o JSON e, quando disponível, o botão para ver o SQL.

```text
App.vue
├── AppHeader.vue
│   ├── ThemeSwitcher.vue
│   └── LanguageSwitcher.vue
└── RouterView
    ├── PlanInputView.vue
    │   └── PlanInput.vue
    │       ├── PlanReference.vue
    │       ├── PlanJsonEditor.vue
    │       └── RecentPlanList.vue
    ├── PlanAnalysisView.vue
    │   └── PlanAnalysis.vue
    │       └── PlanTree.vue
    │           └── PlanNodeDetails.vue
    ├── LearningIndex.vue
    ├── Glossary.vue
    ├── LearningArticleView.vue
    │   └── LearningArticle.vue
    └── ProjectInfo.vue
```

As rotas ficam em `router/index.ts`:

- `#/`: entrada do plano;
- `#/analise`: visualização e interpretação do plano carregado;
- `#/aprender`: índice dos conteúdos;
- `#/aprender/glossario`: glossário pesquisável;
- `#/aprender/:slug`: conteúdo selecionado;
- `#/sobre`: informações do projeto e feedback.

O histórico por hash permite abrir e atualizar essas URLs sem exigir que o servidor seja configurado para responder a todas as rotas. Os componentes usam `RouterLink` ou a API do Vue Router e não manipulam `location`, `history` ou o hash diretamente.

## Estado da sessão

`composables/usePlanSession.ts` mantém o JSON informado, o plano convertido e a mensagem de erro enquanto a aplicação está aberta. Isso permite navegar entre entrada e análise sem colocar esses dados na URL e sem atribuir ao `App.vue` a responsabilidade pelo parser.

`PlanInput.vue` reúne o aviso de execução, a ajuda para gerar o JSON, o editor e o histórico. `PlanJsonEditor.vue` mantém a entrada, o seletor de exemplos e os erros associados ao campo. Tanto a leitura local de um arquivo com `File.text()` quanto a escolha de exemplo preenchem e focalizam o editor. A análise começa pelo botão ou por Ctrl/⌘ + Enter.

A área de texto nativa controla edição, seleção e rolagem. O texto aparece sem coloração de sintaxe nem numeração de linhas, seja um exemplo ou um plano informado. O parser recebe a entrada original.

`PlanReference.vue` apresenta o SQL e o link para o guia ao lado do editor, na seção “Como obter o JSON”. O botão de cópia usa a área de transferência do navegador. `RecentPlanList.vue` aparece abaixo do editor e informa onde os planos aparecerão quando o histórico está vazio. A página Sobre usa os identificadores de `data/rules.ts` para exibir os critérios das heurísticas.

`PlanInputView.vue` converte o JSON e abre a rota de análise somente depois de obter um `PlanNode` válido. A rota `#/analise` também possui uma guarda: quando nenhum plano foi carregado na sessão, o acesso direto volta para a entrada.

A [direção visual](visual-direction.md) descreve a hierarquia das telas e a paleta do produto. O arquivo `styles.css` define a ordem da cascata. Os tokens dos temas escuro e claro e os estilos compartilhados do Element Plus ficam em `styles/base.css`; o tema claro redefine os mesmos tokens em `:root[data-theme="light"]`. `composables/useTheme.ts` guarda a escolha no `localStorage` e aplica o atributo `data-theme`, e um script em `index.html` aplica o tema salvo antes da primeira pintura. Os módulos de cada área vêm em seguida.

O idioma fica em `i18n/index.ts`. Cada módulo em `i18n/messages/` reúne as traduções de uma área. O TypeScript verifica se as chaves em inglês correspondem às do português. A aplicação aceita `pt-BR` e `en`, usa a preferência persistida ou o idioma do navegador e atualiza o atributo `lang`, os metadados e os formatos de número e data. As URLs e os slugs permanecem estáveis nos dois idiomas.

As regras e o parser produzem os mesmos dados independentemente do idioma. Textos de erro, descrições de operadores e explicações das heurísticas são resolvidos pelas mensagens de localização durante a apresentação; por isso, trocar o idioma atualiza uma análise já aberta sem processar novamente o JSON.

`composables/useRecentPlans.ts` mantém no `localStorage` os dez planos analisados mais recentemente. O JSON original e os metadados usados na lista ficam somente no navegador. Analisar novamente o mesmo JSON atualiza sua data e sua posição, sem criar uma duplicata.

`data/planData.ts` cataloga os exemplos e mantém seus JSONs separados por cenário. Ao carregar um deles, a entrada percorre o mesmo parser usado para um plano fornecido pelo usuário. O D3 não interpreta a saída do PostgreSQL: ele recebe uma árvore pronta e calcula somente as posições dos nós.

## Fluxo do plano

`PlanTree.vue` usa o D3 para distribuir os nós em níveis horizontais. As folhas ficam à esquerda, o nó raiz fica à direita e um nó virtual não interativo explicita o resultado entregue pelo plano. Esse nó mostra as linhas do resultado e, quando o plano os informa, os tempos de execução e de planejamento. Sem `Execution Time`, o tempo total não é repetido, porque o nó raiz já mostra seu tempo inclusivo.

As setas representam o fluxo dos filhos para os pais e terminam no resultado. As métricas permanecem nos próprios nós para evitar informação duplicada nas ligações.

Os nós começam compactos, com operador, relação ou tipo de junção, linhas e tempo inclusivo acumulados. A divisão por execução e os loops ficam no nó expandido. Clique, Enter ou Espaço abre o nó; o botão no cabeçalho expandido o recolhe. Operadores com zero loops mostram que não foram executados no lugar de linhas e tempo. A barra do resumo compara o tempo acumulado (`tempo × loops`) com o tempo do plano raiz. `PlanAnalysis.vue` entrega à árvore a quantidade de achados de cada nó, mantendo as regras fora do SVG.

`PlanNodeDetails.vue` apresenta o operador expandido como HTML dentro de um `foreignObject` do SVG. A aba Geral começa pela relação, pelo índice e pelo tipo de junção, quando existem. Em seguida, compara linhas observadas e estimadas, apresenta tempos e loops, separa totais calculados e dados do planejamento e oferece um link para o artigo Métricas essenciais em outra aba, preservando o contexto da análise. Condições, Buffers e Saída são abas condicionais; Condições também mostra o índice usado; todas as expressões permanecem completas e o conteúdo extenso tem rolagem interna. Os buffers usam os contadores originais, sem multiplicação por loops; o parser preserva também os contadores informados como zero.

O nó expandido usa até 420 px de largura, conforme o espaço disponível, e tem altura medida por `ResizeObserver`. Cada coluna da árvore reserva a largura do maior nó daquele nível, e a separação vertical considera as alturas medidas. As conexões usam as bordas reais dos nós. Atualizações de altura preservam a posição do operador selecionado; abas, seleção de texto e rolagem no conteúdo não acionam expansão nem pan/zoom. A expansão transfere o foco ao cabeçalho; recolher devolve o foco ao card compacto. As linhas e os tempos médios, os custos e os buffers seguem a [documentação do PostgreSQL 17](https://www.postgresql.org/docs/17/using-explain.html).

O SVG mantém uma transformação de viewport independente do layout. A roda do mouse e os botões de aumentar e diminuir controlam o zoom, e o arraste do fundo move a árvore. O ajuste à tela, pelo botão ou por duplo clique no fundo, reenquadra a árvore como na abertura, com uma escala mínima legível. O zoom altera somente a transformação geométrica, sem recalcular o layout. Quando a escala fica abaixo de 50%, os textos de 12 e 13 px do card teriam menos de 7 px na tela; os nós compactos passam a mostrar somente o número e a operação, em texto maior e em até três linhas, e o nó de resultado mostra somente o título. A barra de tempo, o contorno de atenção, a dica ao passar o mouse e o rótulo acessível permanecem. Os nós expandidos mantêm o conteúdo em qualquer escala. A mudança de largura da janela também reenquadra a árvore. A expansão de um nó preserva sua posição.

Quando um nó é selecionado, `PlanTree.vue` o envia para `PlanAnalysis.vue`. O Vue atualiza o destaque e reúne os pontos de atenção correspondentes, quando houver, sem recalcular o parser. O contorno laranja e o selo com ícone e quantidade identificam operadores com achados. O nó expandido conserva o selo. À esquerda, o painel alterna entre a lista e o detalhe. Cada operador recebe um número a partir de 1, na ordem em que aparece no EXPLAIN, e o mesmo número o identifica na árvore, na lista e no detalhe. A lista agrupa os achados por nó, do maior para o menor tempo acumulado, e mostra o tempo relativo à raiz, o nome curto e a métrica de cada achado. O detalhe reúne todos os achados do nó, com no máximo um expandido por vez; quando há apenas um, ele aparece sempre aberto. Selecionar o nó, na árvore ou na lista, mostra os achados recolhidos; clicar em um achado da lista já o abre expandido. Expandir outro achado não move a câmera, e interagir novamente com o mesmo nó preserva o achado expandido. Selecionar outro nó com achados reabre o painel caso esteja recolhido. Clicar em uma área vazia da árvore remove a seleção e devolve o painel à lista, sem mover a câmera nem recolher nós expandidos; arrastar para mover a árvore preserva a seleção. Cada resumo usa uma métrica calculada pela própria regra, sem criar pontuações artificiais. O detalhe mostra as medições que a regra avaliou. O X no cabeçalho recolhe o painel, e o botão no canto superior esquerdo da análise o reabre. As duas ações preservam a câmera da árvore. O plano original pode ser consultado em um diálogo sem perder a análise.

## Heurísticas

As seis regras heurísticas ficam em `domain/heuristics.ts` e percorrem a árvore recursivamente. Cada resultado mantém uma referência ao nó que produziu o sinal, o código da regra e as medições que a regra avaliou. A regra R06 sugere um índice para junção. Quando a busca interna já usa um índice, mesmo em um operador abaixo do ramo interno, a sugestão passa a ser reduzir as repetições; a condição de acionamento é a mesma nos dois casos. O código da regra leva à linha correspondente da tabela em Sobre.

A R01 só compara estimativas de operadores que executaram e ignora o próprio Limit, cuja estimativa depende do número escrito na consulta. Um Limit é considerado preenchido quando entrega ao menos as linhas que estimava e sua entrada tinha estimativa maior. Nesse caso, os operadores abaixo podem ter parado antes do fim, e a regra só considera quantidades observadas acima da estimativa. O efeito termina em operadores que consomem toda a entrada antes de responder: Sort e agregações com `Strategy` `Hashed` ou `Plain`. Ele também não alcança Hash, bitmaps nem o ramo interno repetido de um Nested Loop, cuja média quase não muda com a interrupção da última execução. Como o plano não informa o número do `LIMIT`, a interrupção não é reconhecida quando o planner esperava menos linhas do que esse número. Outras paradas antecipadas, como a de um Merge Join, também não são identificadas.

`domain/sqlSuggestion.ts` monta o comando exibido após o próximo passo: `ANALYZE` na R01 e `CREATE INDEX` nas demais regras. O módulo lê as condições e a ordenação do plano e aceita comparações por igualdade, lista ou intervalo, ligadas por `AND`. As colunas de igualdade vêm primeiro no índice. Condições com `OR`, `LIKE`, `<>` ou expressões não reconhecidas deixam a dica sem comando. `Schema` e `Alias` são opcionais e servem para qualificar a tabela e distinguir os lados da junção. O plano não informa quais índices já existem.

Uma regra não afirma que determinada alteração resolverá o problema. O conteúdo é dividido em evidência, interpretação, próximo passo e forma de validação. Termos técnicos possuem explicação curta e link para a documentação oficial.

## Conteúdos

`content/learningContent.ts` concentra as versões em português e inglês dos materiais introdutórios e suas referências. `LearningIndex.vue` apresenta o índice de guias. `LearningArticle.vue` exibe o texto em uma coluna e mantém os identificadores das seções para links diretos. O mesmo `slug` identifica o artigo nos dois idiomas; valores inexistentes voltam ao índice.

`content/glossaryContent.ts` mantém os identificadores estáveis, termos, aliases e definições bilíngues do glossário. `Glossary.vue` é carregado sob demanda pela rota do glossário. A busca local filtra a lista, que é ordenada pelo nome dos termos no idioma ativo. Heurísticas podem apontar para um identificador do glossário sem duplicar sua definição.

## Informações e feedback

`ProjectInfo.vue` documenta o propósito do pgPlanDoctor e a validação das heurísticas. Os scripts, planos e medições continuam na documentação própria do benchmark.

O feedback é coletado em um [Google Forms externo](https://docs.google.com/forms/d/e/1FAIpQLSeXqZDfLya7yDvoR3p8gYea43z7M2ohOUgiCvCSDI2hL43VxA/viewform). A aplicação não recebe nem armazena as respostas. A documentação completa do benchmark está no repositório [pgPlanDoctor-benchmark](https://github.com/gregorysdaniel/pgPlanDoctor-benchmark). Em `projectLinks.ts`, as variáveis opcionais `VITE_FEEDBACK_FORM_URL` e `VITE_BENCHMARK_GITHUB_URL` permitem substituir esses endereços; quando ausentes ou vazias, a aplicação usa os links padrão.

## Limites atuais

- não existe conexão direta com PostgreSQL;
- não existe backend ou sincronização do histórico entre navegadores e dispositivos;
- a análise carregada existe somente durante a sessão; apenas os dez planos recentes ficam no armazenamento local;
- planos muito grandes ainda podem exigir bastante navegação mesmo com pan, zoom e ajuste à tela;
- apenas o formato JSON possui parser.

## Decisões arquiteturais

- [001 — Processamento local dos planos](decisions/001-local-processing.md)
- [002 — Separação entre o plano e a árvore visual](decisions/002-tree-layout.md)
- [003 — Heurísticas locais e validação no banco](decisions/003-heuristics.md)
- [004 — Temas escuro e claro](decisions/004-themes.md)
