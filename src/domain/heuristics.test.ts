import { afterEach, describe, expect, it } from 'vitest'
import { locale } from '../i18n'
import { evaluate, findings, operator } from '../test/explainPlan'

describe('R01: divergência de estimativa', () => {
  it.each([
    { estimated: 10, actual: 100, reason: 'observado 10 vezes acima' },
    { estimated: 100, actual: 10, reason: 'observado 10 vezes abaixo' },
    { estimated: 10, actual: 0, reason: 'nenhuma linha, contada como 1' },
  ])('dispara com $estimated estimadas e $actual observadas: $reason', ({ estimated, actual }) => {
    const plan = operator('Seq Scan', { 'Plan Rows': estimated, 'Actual Rows': actual })

    expect(findings(plan)).toEqual(['R01 em Seq Scan'])
  })

  it.each([
    { estimated: 10, actual: 99, reason: 'abaixo de 10 vezes' },
    { estimated: 9, actual: 0, reason: 'nenhuma linha, contada como 1' },
    { estimated: 0, actual: 9, reason: 'estimativa zero, contada como 1' },
  ])('não dispara com $estimated estimadas e $actual observadas: $reason', ({ estimated, actual }) => {
    const plan = operator('Seq Scan', { 'Plan Rows': estimated, 'Actual Rows': actual })

    expect(findings(plan)).toEqual([])
  })

  it('ignora operador não executado', () => {
    const plan = operator('Seq Scan', { 'Plan Rows': 1000, 'Actual Rows': 0, 'Actual Loops': 0 })

    expect(findings(plan)).toEqual([])
  })

  it('ignora o próprio Limit', () => {
    const plan = operator('Limit', { 'Plan Rows': 100, 'Actual Rows': 1 }, [operator('Seq Scan')])

    expect(findings(plan)).toEqual([])
  })

  it('ignora estimativa alta quando o Limit preenchido interrompeu a leitura', () => {
    const plan = operator('Limit', { 'Actual Rows': 10 }, [
      operator('Seq Scan', { 'Plan Rows': 10_000, 'Actual Rows': 10 }),
    ])

    expect(findings(plan)).toEqual([])
  })

  it('dispara quando o Limit não foi preenchido e a leitura chegou ao fim', () => {
    const plan = operator('Limit', { 'Plan Rows': 10, 'Actual Rows': 3 }, [
      operator('Seq Scan', { 'Plan Rows': 10_000, 'Actual Rows': 3 }),
    ])

    expect(findings(plan)).toEqual(['R01 em Seq Scan'])
  })

  it('dispara em leitura interrompida quando o observado já supera a estimativa', () => {
    const plan = operator('Limit', { 'Actual Rows': 10 }, [
      operator('Nested Loop', { 'Plan Rows': 1000, 'Actual Rows': 10 }, [
        operator('Seq Scan', { 'Plan Rows': 20, 'Actual Rows': 200 }),
        operator('Index Scan', { 'Actual Loops': 200 }),
      ]),
    ])

    expect(findings(plan)).toEqual(['R01 em Seq Scan'])
  })

  it('avalia a entrada do Sort, que é lida por inteiro mesmo abaixo de um Limit', () => {
    const plan = operator('Limit', { 'Actual Rows': 10 }, [
      operator('Sort', { 'Plan Rows': 5000, 'Actual Rows': 10 }, [
        operator('Seq Scan', { 'Plan Rows': 5000, 'Actual Rows': 50 }),
      ]),
    ])

    expect(findings(plan)).toEqual(['R01 em Seq Scan'])
  })
})

function filteredScan(type: string, filter: string, discarded: number, returned: number, loops = 1) {
  return operator(type, {
    Filter: filter,
    'Rows Removed by Filter': discarded,
    'Actual Rows': returned,
    'Actual Loops': loops,
  })
}

describe.each([
  { rule: 'R02', type: 'Seq Scan', filter: "(status = 'open'::text)" },
  { rule: 'R03', type: 'Index Scan', filter: "(status = 'open'::text)" },
  { rule: 'R04', type: 'Seq Scan', filter: "(lower(status) = 'open'::text)" },
])('$rule: descarte por filtro em $type', ({ rule, type, filter }) => {
  it('dispara com exatamente 1.000 linhas descartadas', () => {
    expect(findings(filteredScan(type, filter, 1000, 1))).toEqual([`${rule} em ${type}`])
  })

  it('não dispara com 999 linhas descartadas', () => {
    expect(findings(filteredScan(type, filter, 999, 1))).toEqual([])
  })

  it('dispara com exatamente 80% de descarte', () => {
    expect(findings(filteredScan(type, filter, 4000, 1000))).toEqual([`${rule} em ${type}`])
  })

  it('não dispara logo abaixo de 80% de descarte', () => {
    expect(findings(filteredScan(type, filter, 3999, 1000))).toEqual([])
  })
})

// R02, R03 e R04 usam o mesmo cálculo de descarte; a R02 representa as três.
describe('cálculo do descarte por filtro', () => {
  const filter = "(status = 'open'::text)"

  it('soma as linhas descartadas em todos os loops', () => {
    expect(findings(filteredScan('Seq Scan', filter, 10, 1, 100))).toEqual(['R02 em Seq Scan'])
  })

  it('considera as 300 linhas retornadas nos 100 loops ao calcular a taxa de descarte', () => {
    expect(findings(filteredScan('Seq Scan', filter, 10, 3, 100))).toEqual([])
  })

  it('ignora operador não executado', () => {
    expect(findings(filteredScan('Seq Scan', filter, 4000, 1000, 0))).toEqual([])
  })

  it('não dispara sem o contador de linhas descartadas', () => {
    expect(findings(operator('Seq Scan', { Filter: filter }))).toEqual([])
  })
})

describe('R04: funções reconhecidas no filtro', () => {
  it.each([
    "(lower(name) = 'ana'::text)",
    "(upper(name) = 'ANA'::text)",
    "(date_trunc('day'::text, created_at) = '2024-01-01 00:00:00'::timestamp without time zone)",
    "(COALESCE(status, 'open'::text) = 'open'::text)",
    "(SUBSTRING(name FROM 1 FOR 3) = 'ana'::text)",
    "(TRIM(BOTH FROM name) = 'ana'::text)",
  ])('substitui a R02 em %s', (filter) => {
    const plan = operator('Seq Scan', { Filter: filter, 'Rows Removed by Filter': 5000 })

    expect(findings(plan)).toEqual(['R04 em Seq Scan'])
  })
})

describe('R05: ordenação ampla antes de LIMIT', () => {
  function sort(sorted: number, returned: number) {
    return operator('Sort', { 'Actual Rows': returned }, [operator('Seq Scan', { 'Actual Rows': sorted })])
  }

  function sortedLimit(sorted: number, limited: number) {
    return operator('Limit', { 'Actual Rows': limited }, [sort(sorted, limited)])
  }

  it('dispara com exatamente 1.000 linhas ordenadas', () => {
    expect(findings(sortedLimit(1000, 10))).toEqual(['R05 em Sort'])
  })

  it('não dispara com 999 linhas ordenadas', () => {
    expect(findings(sortedLimit(999, 10))).toEqual([])
  })

  it('dispara quando a entrada é exatamente 10 vezes a saída', () => {
    expect(findings(sortedLimit(1000, 100))).toEqual(['R05 em Sort'])
  })

  it('não dispara quando a entrada é menor que 10 vezes a saída', () => {
    expect(findings(sortedLimit(1000, 101))).toEqual([])
  })

  it('com OFFSET, compara a entrada do Sort com as linhas devolvidas pelo Limit', () => {
    const plan = operator('Limit', { 'Actual Rows': 100 }, [sort(1000, 110)])

    expect(findings(plan)).toEqual(['R05 em Sort'])
  })

  it('não dispara quando o Sort não é filho direto do Limit', () => {
    const plan = operator('Limit', { 'Actual Rows': 10 }, [
      operator('Result', { 'Actual Rows': 10 }, [sort(1000, 10)]),
    ])

    expect(findings(plan)).toEqual([])
  })
})

describe('R06: trabalho repetido no Nested Loop', () => {
  function nestedLoop(loops: number, timePerLoop: number) {
    return operator('Nested Loop', {}, [
      operator('Seq Scan'),
      operator('Aggregate', { 'Actual Loops': loops, 'Actual Total Time': timePerLoop }),
    ])
  }

  it('dispara no ramo interno com exatamente 10 loops e 10 ms acumulados', () => {
    expect(findings(nestedLoop(10, 1))).toEqual(['R06 em Aggregate'])
  })

  it('não dispara com 9 loops', () => {
    expect(findings(nestedLoop(9, 100))).toEqual([])
  })

  it('não dispara com menos de 10 ms acumulados', () => {
    expect(findings(nestedLoop(10, 0.9))).toEqual([])
  })

  it('não sugere criar índice quando a busca interna já usa um', () => {
    const plan = operator('Nested Loop', {}, [
      operator('Seq Scan', { 'Relation Name': 'customers' }),
      operator('Index Scan', {
        'Relation Name': 'orders',
        'Index Name': 'orders_customer_id_idx',
        'Index Cond': '(customer_id = customers.id)',
        'Actual Loops': 100,
        'Actual Total Time': 1,
      }),
    ])

    const [tip] = evaluate(plan)

    expect(tip.rule).toBe('R06')
    expect(tip.command).toBeUndefined()
    expect(tip.suggestion.suffix).toContain('orders_customer_id_idx')
  })
})

describe('apresentação dos achados', () => {
  const selectiveScan = operator('Seq Scan', {
    Filter: "(status = 'open'::text)",
    'Rows Removed by Filter': 4000,
    'Actual Rows': 1000,
  })

  afterEach(() => {
    locale.value = 'pt-BR'
  })

  it('reúne vários achados do mesmo operador', () => {
    expect(findings({ ...selectiveScan, 'Plan Rows': 1 })).toEqual(['R01 em Seq Scan', 'R02 em Seq Scan'])
  })

  it.each([
    { language: 'pt-BR' as const, values: ['5.000', '4.000', '80%'] },
    { language: 'en' as const, values: ['5,000', '4,000', '80%'] },
  ])('formata linhas examinadas, descartadas e taxa em $language', ({ language, values }) => {
    locale.value = language

    const [tip] = evaluate(selectiveScan)

    expect(tip.measurements.map(({ value }) => value)).toEqual(values)
  })
})
