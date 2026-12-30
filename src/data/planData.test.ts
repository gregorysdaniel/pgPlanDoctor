import { expect, it } from 'vitest'
import { evaluatePlan } from '../domain/heuristics'
import { parseExplainJson } from '../domain/planParser'
import { getPlanExamples } from './planData'

const expectedFindings: Record<string, { rule: string; command: string }[]> = {
  'selective-filter-sort-limit': [{ rule: 'R02', command: 'CREATE INDEX ON orders (customer_id);' }],
  'row-estimate-divergence': [{ rule: 'R01', command: 'ANALYZE order_items;' }],
  'repeated-inner-work': [
    { rule: 'R06', command: 'CREATE INDEX ON orders (customer_id);' },
    { rule: 'R02', command: 'CREATE INDEX ON orders (customer_id);' },
  ],
}

it.each(getPlanExamples())('o exemplo $id produz os achados esperados', ({ id, source }) => {
  const tips = evaluatePlan(parseExplainJson(source).root)

  expect(tips.map(({ rule, command }) => ({ rule, command }))).toEqual(expectedFindings[id])
})
