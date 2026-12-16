# 004 — Temas escuro e claro

**Estado** — Aceita

## Contexto

A aplicação nasceu com um único tema escuro. Planos são lidos por longos períodos e em ambientes diferentes, e parte das pessoas prefere fundo claro. Todas as cores já passavam por tokens em `src/styles/base.css`.

## Decisão

O tema claro redefine os mesmos tokens em `:root[data-theme="light"]`; componentes e módulos de estilo não conhecem o tema ativo. O escuro é o padrão. A troca é manual, por um botão no cabeçalho, e fica salva no `localStorage`; o tema não acompanha a preferência do sistema operacional. Um script em `index.html` aplica o tema salvo antes da primeira pintura.

## Consequências

Uma cor nova precisa de valor nos dois temas, e textos devem manter contraste de pelo menos 4,5:1 em ambos. A escala de tempo relativo continua sequencial do cinza ao azul nos dois temas, invertendo a luminosidade no claro. Cores fixas fora dos tokens quebram o tema claro.
