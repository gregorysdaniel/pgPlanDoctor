# 003 — Heurísticas locais e validação no banco

**Estado** — Aceita

## Contexto

As métricas de uma execução permitem identificar sinais de trabalho excessivo. O efeito de mudar índices, estatísticas ou consultas depende dos dados e das condições do banco.

## Decisão

As regras em `src/domain/heuristics.ts` produzem achados determinísticos ligados ao operador de origem. A interface apresenta evidência, interpretação, próximo passo e validação no idioma ativo. Quando o plano traz dados suficientes, também apresenta um comando SQL pronto para testar a hipótese. Os cenários de medição ficam no [benchmark](https://github.com/gregorysdaniel/pgPlanDoctor-benchmark).

## Consequências

Um operador pode gerar vários achados. Os identificadores R01 a R06 ligam as regras às explicações e aos cenários de validação. Uma mudança de condição exige revisar essas correspondências. A R01 deixa de avaliar estimativas acima do observado quando um Limit pode ter interrompido o operador; isso evita falsos positivos, mas pode omitir um erro real que a interrupção não permite confirmar. O comando é omitido quando uma condição não é reconhecida por completo, para não sugerir um índice incorreto. Como o plano não lista os índices da tabela, o comando pode repetir um índice existente. A confirmação de uma melhoria depende de medições no banco.
