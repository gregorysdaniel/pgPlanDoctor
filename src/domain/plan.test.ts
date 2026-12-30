import { describe, expect, it } from 'vitest'
import { operator, parseOperator } from '../test/explainPlan'
import { accumulatedTime, numberNodes, timeShare } from './plan'

describe('tempo dos operadores', () => {
  function rootWithChild(rootTime: number, childTime: number) {
    const root = parseOperator(
      operator('Limit', { 'Actual Total Time': rootTime }, [
        operator('Seq Scan', { 'Actual Total Time': childTime }),
      ]),
    )
    return { root, child: root.children![0] }
  }

  it('multiplica o tempo por execução pelos loops', () => {
    const node = parseOperator(operator('Seq Scan', { 'Actual Total Time': 2, 'Actual Loops': 50 }))

    expect(accumulatedTime(node)).toBe(100)
  })

  it('usa participação zero quando o plano não registrou tempo', () => {
    const { root, child } = rootWithChild(0, 0)

    expect(timeShare(child, root)).toBe(0)
  })
})

describe('numeração dos operadores', () => {
  it('segue a ordem do EXPLAIN, com cada ramo completo antes do próximo', () => {
    const root = parseOperator(
      operator('Hash Join', {}, [
        operator('Sort', {}, [operator('Seq Scan')]),
        operator('Hash'),
      ]),
    )

    expect([...numberNodes(root)]).toEqual([
      ['hash-join-1', 1],
      ['sort-1', 2],
      ['seq-scan-1', 3],
      ['hash-1', 4],
    ])
  })
})
