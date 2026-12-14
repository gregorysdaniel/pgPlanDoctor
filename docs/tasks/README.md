# Tarefas em andamento

Cada arquivo em [active/](active/) descreve uma tarefa que atravessa sessões. O [modelo](template.md) reúne o objetivo, o que já foi conferido e o ponto de retomada. Uma pasta com apenas `.gitkeep` indica que não há tarefas registradas nesta cópia.

Para acompanhar uma tarefa em outra máquina, o registro e as mudanças precisam estar disponíveis na mesma branch no destino. Para trabalhar em duas tarefas independentes no mesmo computador, o Git permite criar outra cópia de trabalho a partir do commit atual.

```bash
git worktree add -b feature/navegacao ../pgPlanDoctor-navegacao HEAD
cd ../pgPlanDoctor-navegacao
npm ci
```

A nova cópia tem seu próprio diretório de dependências. Mudanças sem commit e arquivos locais como `.env` permanecem na cópia de origem.

Depois da entrega, o histórico da branch e o pull request documentam a implementação. As [decisões arquiteturais](../architecture.md#decisões-arquiteturais) explicam as escolhas que continuam relevantes.
