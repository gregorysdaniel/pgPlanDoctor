# 003 — Heurísticas locais e validação no banco

**Estado** — Aceita

## Contexto

As métricas de uma execução permitem identificar sinais de trabalho excessivo. O efeito de mudar índices, estatísticas ou consultas depende dos dados e das condições do banco.

## Decisão

As regras em `src/domain/heuristics.ts` produzem achados determinísticos ligados ao operador de origem. A interface apresenta evidência, interpretação, próximo passo e validação no idioma ativo. Os cenários de medição ficam no [benchmark](https://github.com/gregorysdaniel/pgPlanDoctor-benchmark).

## Consequências

Um operador pode gerar vários achados. Os identificadores R01 a R06 ligam as regras às explicações e aos cenários de validação. Uma mudança de condição exige revisar essas correspondências. A confirmação de uma melhoria depende de medições no banco.
