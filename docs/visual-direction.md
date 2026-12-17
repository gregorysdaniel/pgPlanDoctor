# Direção visual do pgPlanDoctor

O pgPlanDoctor acompanha uma investigação no PostgreSQL. Quem chega com um plano precisa encontrar o editor de imediato. Quem lê a árvore precisa localizar um operador, comparar medições e decidir o que verificar no banco. A interface dá prioridade a essas duas tarefas.

## Hierarquia e densidade

Dados comparáveis ocupam posições previsíveis. No histórico, cada linha começa com a identificação do plano. A quantidade de operadores, os pontos de atenção e a data da análise seguem sempre a mesma ordem. Assim, é possível localizar uma análise recente ou comparar duas execuções percorrendo uma única coluna.

Na árvore, o resumo de cada operador destaca as linhas produzidas e o tempo acumulado. Ao expandir o nó, a pessoa pode comparar as linhas estimadas e observadas lado a lado, na mesma escala por execução. Os números ficam alinhados, com as unidades junto dos valores. Os totais calculados ficam em uma seção separada.

O cabeçalho ocupa uma linha sempre que houver espaço. A cor e o peso do texto identificam a seção atual. Títulos, alinhamento e divisórias separam os grupos. Uma borda delimita áreas com interação própria, como o editor. O espaço livre dentro dele indica onde colar o plano.

## Identidade

Os dois temas usam a paleta original de [base.css](../src/styles/base.css). O escuro é o padrão. A escolha do tema é manual.

| Uso | Escuro | Claro |
| --- | --- | --- |
| Fundo da página | `#18191b` | `#f5f6f7` |
| Superfície | `#1f2023` | `#ffffff` |
| Texto principal | `#eceef1` | `#162238` |
| Links, seleção e foco | `#91b4e6` | `#175bb8` |
| Ação principal | `#4d6f9f` | `#1d61c2` |
| Atenção | `#edaf6c` | `#a34706` |
| Erro | `#f08088` | `#b42335` |

O azul identifica o que pode ser acionado ou está selecionado. A barra cinza–azul dos operadores indica tempo relativo. Um aviso usa laranja no símbolo e no trecho relevante. A mensagem escrita explica o risco ou o erro mesmo sem a cor.

A marca usa Poppins. A interface usa a fonte do sistema. JetBrains Mono distingue SQL, JSON, operadores e medições. O contraste mínimo do texto é 4,5:1 em ambos os temas.

## O que aparece em cada momento

**Entrada.** A apresentação, o comando SQL e as instruções para obter o JSON ficam ao lado do editor. O aviso de execução fica com os textos de apresentação, ao lado do editor. Importar um arquivo e carregar um exemplo são ações do campo. O editor vazio tem altura compacta. Com conteúdo, cresce conforme a quantidade de linhas até o limite da área de edição. Quando há histórico, cada linha permite reconhecer e reabrir um plano.

**Análise.** A árvore conserva o fluxo da esquerda para a direita e os pontos de atenção ficam à esquerda. As métricas de um operador aparecem junto dele. Um contorno laranja suave e um selo com ícone e quantidade identificam o operador com achados; na seleção, o contorno passa a azul e o selo permanece. O painel usa tons neutros para códigos e medições. O detalhe de um achado separa evidência, interpretação, próximo passo e validação. O espaço de navegação da árvore permanece livre de decoração.

**Consulta.** Guias explicam procedimentos. O glossário permite buscar termos. A página Sobre concentra as regras, os limiares, os limites da análise e o benchmark.

## Critério de revisão

Para cada elemento permanente, a pergunta é qual ação, comparação ou risco ficaria mais difícil de perceber sem ele. Uma informação útil apenas na primeira visita pode ficar em uma ajuda expansível. Um contador que repete a lista ou um exemplo que parece uma entrada real pode sair. A revisão inclui os dois temas, os dois idiomas, foco visível e movimento reduzido.
