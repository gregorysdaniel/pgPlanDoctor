import { evaluatePlan, type HeuristicTip } from '../domain/heuristics'
import { parseExplainPlan } from '../domain/planParser'
import type { PlanNode } from '../domain/plan'

export type ExplainOperator = Record<string, unknown>

// Monta um operador com os nomes de campo do EXPLAIN. Sem informar o contrário,
// a estimativa coincide com o observado, para que a R01 não interfira nos demais casos.
export function operator(
  type: string,
  fields: ExplainOperator = {},
  children: ExplainOperator[] = [],
): ExplainOperator {
  return {
    'Node Type': type,
    'Plan Rows': fields['Actual Rows'] ?? 1,
    'Actual Rows': 1,
    'Actual Loops': 1,
    'Actual Total Time': 0.01,
    ...fields,
    ...(children.length > 0 && { Plans: children }),
  }
}

export function parseOperator(root: ExplainOperator): PlanNode {
  return parseExplainPlan(root).root
}

export function evaluate(root: ExplainOperator): HeuristicTip[] {
  return evaluatePlan(parseOperator(root))
}

// Resume cada achado como "R02 em Seq Scan".
export function findings(root: ExplainOperator): string[] {
  return evaluate(root).map((tip) => `${tip.rule} em ${tip.node.type}`)
}
