# 001 — Processamento local dos planos

**Estado** — Aceita

## Contexto

Um plano pode revelar relações, índices e valores usados em filtros. A aplicação pode analisar essas informações a partir do JSON fornecido pelo usuário.

## Decisão

O navegador executa o parser, calcula as métricas e aplica as heurísticas. O plano em análise fica na sessão e o histórico de até dez planos fica no armazenamento local do navegador.

## Consequências

A aplicação pode ser publicada como site estático. O histórico fica restrito ao navegador e pode ser apagado ao limpar os dados do site. O usuário executa a consulta e coleta o plano no próprio ambiente.
