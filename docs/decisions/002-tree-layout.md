# 002 — Separação entre o plano e a árvore visual

**Estado** — Aceita

## Contexto

Expandir um operador altera as dimensões da árvore. O painel de achados precisa continuar apontando para o mesmo operador durante mudanças de layout e de zoom.

## Decisão

O parser produz a árvore de operadores com identificadores únicos. O D3 calcula as posições a partir dessa árvore. O Vue renderiza os nós e acrescenta o resultado virtual apenas na visualização. A câmera mantém uma transformação independente das posições calculadas.

## Consequências

As heurísticas percorrem somente operadores do plano. A expansão exige medir os nós e compensar o deslocamento do operador acionado. Mover a câmera ou alterar o zoom preserva os dados e as dimensões dos nós. Em escalas reduzidas, os nós compactos mostram somente o número e a operação, sem recalcular o layout.
