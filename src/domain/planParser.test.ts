import { describe, expect, it } from 'vitest'
import { operator, parseOperator } from '../test/explainPlan'
import { parseExplainJson, parseExplainPlan, PlanParseError } from './planParser'

const requiredMetrics = ['Plan Rows', 'Actual Rows', 'Actual Loops', 'Actual Total Time']

describe('entradas aceitas', () => {
  const scan = operator('Seq Scan', { 'Relation Name': 'orders' })

  it.each([
    { shape: 'array com um documento', input: [{ Plan: scan }] },
    { shape: 'objeto com Plan', input: { Plan: scan } },
    { shape: 'operador raiz isolado', input: scan },
  ])('lê $shape', ({ input }) => {
    const { root } = parseExplainJson(JSON.stringify(input))

    expect(root).toMatchObject({ type: 'Seq Scan', relation: 'orders' })
  })

  it('lê os tempos de planejamento e execução do documento', () => {
    const plan = parseExplainPlan({ Plan: scan, 'Planning Time': 0.5, 'Execution Time': 12 })

    expect(plan).toMatchObject({ planningTimeMs: 0.5, executionTimeMs: 12 })
  })
})

describe('entradas recusadas', () => {
  it.each([
    { input: '{', message: 'não é um JSON válido' },
    { input: '[]', message: 'exatamente um plano' },
    { input: '[{}, {}]', message: 'exatamente um plano' },
    { input: '{}', message: '"Plan" ou "Node Type"' },
    { input: '42', message: 'Plan deve ser um objeto' },
  ])('recusa $input', ({ input, message }) => {
    expect(() => parseExplainJson(input)).toThrow(PlanParseError)
    expect(() => parseExplainJson(input)).toThrow(message)
  })

  it('exige Node Type nos operadores internos', () => {
    const plan = operator('Limit', {}, [{ 'Plan Rows': 1 }])

    expect(() => parseOperator(plan)).toThrow('Plan.Plans[0].Node Type')
  })

  it.each(requiredMetrics)('exige %s', (metric) => {
    const plan = operator('Seq Scan', { [metric]: undefined })

    expect(() => parseOperator(plan)).toThrow(`Plan.${metric} é obrigatório`)
  })

  describe.each(['Actual Rows', 'Rows Removed by Filter'])('%s', (metric) => {
    it.each([
      { label: 'negativo', value: -1 },
      { label: 'texto', value: '10' },
      { label: 'nulo', value: null },
      { label: 'não finito', value: Infinity },
    ])('recusa valor $label', ({ value }) => {
      const plan = operator('Seq Scan', { 'Plan Rows': 1, [metric]: value })

      expect(() => parseOperator(plan)).toThrow(`Plan.${metric} deve ser um número`)
    })
  })

  it('informa o caminho do operador com erro', () => {
    const plan = operator('Hash Join', {}, [
      operator('Seq Scan'),
      operator('Hash', {}, [operator('Seq Scan', { 'Actual Loops': -1 })]),
    ])

    expect(() => parseOperator(plan)).toThrow('Plan.Plans[1].Plans[0].Actual Loops')
  })
})

describe('métricas', () => {
  it('aceita zero em todas as métricas obrigatórias', () => {
    const zeros = Object.fromEntries(requiredMetrics.map((metric) => [metric, 0]))

    expect(parseOperator(operator('Seq Scan', zeros)).metrics).toEqual({
      estimatedRows: 0,
      actualRows: 0,
      loops: 0,
      totalTimeMs: 0,
    })
  })

  it('preserva os valores por execução, sem multiplicar por loops', () => {
    const { metrics } = parseOperator(
      operator('Seq Scan', {
        'Actual Rows': 5,
        'Actual Loops': 100,
        'Actual Total Time': 2,
        'Rows Removed by Filter': 7,
        'Shared Hit Blocks': 30,
      }),
    )

    expect(metrics).toMatchObject({ actualRows: 5, loops: 100, totalTimeMs: 2, rowsRemovedByFilter: 7 })
    expect(metrics.buffers?.sharedHit).toBe(30)
  })

  it('diferencia linhas descartadas ausentes de zero', () => {
    expect(parseOperator(operator('Seq Scan')).metrics.rowsRemovedByFilter).toBeUndefined()
    expect(
      parseOperator(operator('Seq Scan', { 'Rows Removed by Filter': 0 })).metrics.rowsRemovedByFilter,
    ).toBe(0)
  })

  it('omite o grupo de buffers quando nenhum contador foi informado', () => {
    expect(parseOperator(operator('Seq Scan')).metrics.buffers).toBeUndefined()
  })

  it('preserva contadores parciais sem multiplicá-los pelos loops', () => {
    const { metrics } = parseOperator(operator('Seq Scan', {
      'Actual Loops': 10,
      'Shared Read Blocks': 12,
      'Temp Written Blocks': 0,
    }))

    expect(metrics.buffers).toStrictEqual({ sharedRead: 12, tempWritten: 0 })
  })
})

describe('operadores', () => {
  it('atribui IDs únicos a operadores do mesmo tipo', () => {
    const { children } = parseOperator(
      operator('Hash Join', {}, [operator('Seq Scan'), operator('Seq Scan')]),
    )

    expect(children?.map(({ id }) => id)).toEqual(['seq-scan-1', 'seq-scan-2'])
  })
})
