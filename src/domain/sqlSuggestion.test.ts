import { describe, expect, it } from 'vitest'
import { operator, parseOperator, type ExplainOperator } from '../test/explainPlan'
import {
  suggestAnalyze,
  suggestCompositeIndex,
  suggestExpressionIndex,
  suggestFilterIndex,
  suggestJoinIndex,
  suggestSortIndex,
} from './sqlSuggestion'

function ordersScan(fields: ExplainOperator = {}, type = 'Seq Scan'): ExplainOperator {
  return operator(type, { 'Relation Name': 'orders', Alias: 'orders', ...fields })
}

describe('ANALYZE', () => {
  it.each([
    { fields: { 'Relation Name': 'orders' }, command: 'ANALYZE orders;' },
    { fields: { 'Relation Name': 'orders', Schema: 'sales' }, command: 'ANALYZE sales.orders;' },
    { fields: { 'Relation Name': 'user' }, command: 'ANALYZE "user";' },
    { fields: { 'Relation Name': 'Orders' }, command: 'ANALYZE "Orders";' },
  ])('sugere $command', ({ fields, command }) => {
    expect(suggestAnalyze(parseOperator(operator('Seq Scan', fields)))).toBe(command)
  })

  it.each([
    { reason: 'a tabela não está identificada', plan: operator('Seq Scan') },
    { reason: 'o operador não foi executado', plan: ordersScan({ 'Actual Loops': 0 }) },
    { reason: 'o operador não lê uma tabela', plan: operator('Hash Join') },
  ])('omite o comando quando $reason', ({ plan }) => {
    expect(suggestAnalyze(parseOperator(plan))).toBeUndefined()
  })
})

describe('índice para o filtro', () => {
  it.each([
    { filter: "(status = 'open'::text)", keys: 'status' },
    { filter: "((status)::text = 'open'::text)", keys: 'status' },
    { filter: "(status = ANY ('{open,paid}'::text[]))", keys: 'status' },
    { filter: "((status = 'open'::text) AND (customer_id = 42))", keys: 'status, customer_id' },
    // A igualdade vem antes da lista e do intervalo, mesmo escrita depois.
    {
      filter: "((status = ANY ('{open,paid}'::text[])) AND (customer_id = 42))",
      keys: 'customer_id, status',
    },
    { filter: '((amount > 100) AND (customer_id = 42))', keys: 'customer_id, amount' },
    // Só o primeiro intervalo delimita a busca.
    { filter: '((amount > 100) AND (quantity < 5))', keys: 'amount' },
  ])('usa ($keys) para $filter', ({ filter, keys }) => {
    expect(suggestFilterIndex(parseOperator(ordersScan({ Filter: filter })))).toBe(
      `CREATE INDEX ON orders (${keys});`,
    )
  })

  it.each([
    { reason: 'OR', filter: "((status = 'open'::text) OR (customer_id = 42))" },
    { reason: 'LIKE', filter: "(name ~~ '%ana%'::text)" },
    { reason: 'diferença', filter: "(status <> 'open'::text)" },
    { reason: 'função desconhecida', filter: '(abs(amount) = 10)' },
    { reason: 'parte não reconhecida', filter: "((customer_id = 42) AND (name ~~ '%ana%'::text))" },
  ])('omite o comando com $reason', ({ filter }) => {
    expect(suggestFilterIndex(parseOperator(ordersScan({ Filter: filter })))).toBeUndefined()
  })

  it('omite o comando sem filtro ou sem tabela', () => {
    expect(suggestFilterIndex(parseOperator(ordersScan()))).toBeUndefined()
    expect(
      suggestFilterIndex(parseOperator(operator('Seq Scan', { Filter: '(customer_id = 42)' }))),
    ).toBeUndefined()
  })
})

describe('índice de expressão', () => {
  it.each([
    { filter: "(lower(status) = 'open'::text)", key: 'lower(status)' },
    { filter: "(lower(orders.status) = 'open'::text)", key: 'lower(status)' },
    {
      filter: "(date_trunc('day'::text, created_at) = '2024-01-01 00:00:00'::timestamp without time zone)",
      key: "date_trunc('day'::text, created_at)",
    },
  ])('usa $key', ({ filter, key }) => {
    expect(suggestExpressionIndex(parseOperator(ordersScan({ Filter: filter })))).toBe(
      `CREATE INDEX ON orders (${key});`,
    )
  })

  it('omite date_trunc com fuso, que o PostgreSQL recusa no índice', () => {
    const filter =
      "(date_trunc('day'::text, created_at) = '2024-01-01 00:00:00+00'::timestamp with time zone)"

    expect(suggestExpressionIndex(parseOperator(ordersScan({ Filter: filter })))).toBeUndefined()
  })
})

describe('índice composto', () => {
  function indexScan(filter: string) {
    return parseOperator(ordersScan({ 'Index Cond': '(customer_id = 42)', Filter: filter }, 'Index Scan'))
  }

  it('acrescenta a coluna do filtro à condição do índice', () => {
    expect(suggestCompositeIndex(indexScan("(status = 'open'::text)"))).toBe(
      'CREATE INDEX ON orders (customer_id, status);',
    )
  })

  it('omite o comando quando o filtro não acrescenta coluna', () => {
    expect(suggestCompositeIndex(indexScan('(customer_id > 10)'))).toBeUndefined()
  })
})

describe('índice para a ordenação', () => {
  function sort(sortKey: string, filter?: string) {
    return parseOperator(operator('Sort', { 'Sort Key': [sortKey] }, [ordersScan({ Filter: filter })]))
  }

  it.each([
    { sortKey: 'created_at', filter: undefined, keys: 'created_at' },
    { sortKey: 'created_at DESC NULLS LAST', filter: undefined, keys: 'created_at DESC NULLS LAST' },
    { sortKey: 'created_at DESC', filter: '(customer_id = 42)', keys: 'customer_id, created_at DESC' },
  ])('usa ($keys)', ({ sortKey, filter, keys }) => {
    expect(suggestSortIndex(sort(sortKey, filter))).toBe(`CREATE INDEX ON orders (${keys});`)
  })

  it('omite o comando quando só há filtro de intervalo em outra coluna', () => {
    expect(suggestSortIndex(sort('created_at', '(amount > 100)'))).toBeUndefined()
  })
})

describe('índice para a junção', () => {
  function suggestFor(inner: ExplainOperator, fields: ExplainOperator = {}) {
    const join = parseOperator(operator('Nested Loop', fields, [operator('Seq Scan'), inner]))
    return suggestJoinIndex(join, join.children![1])
  }
  const joinFilter = { 'Join Filter': '(orders.customer_id = customers.id)' }

  it.each([
    {
      origin: 'filtro da leitura interna',
      command: suggestFor(ordersScan({ Filter: '(customer_id = customers.id)' })),
    },
    { origin: 'Join Filter', command: suggestFor(ordersScan(), joinFilter) },
    {
      origin: 'Join Filter sobre Materialize',
      command: suggestFor(operator('Materialize', {}, [ordersScan()]), joinFilter),
    },
  ])('usa a coluna da junção encontrada em $origin', ({ command }) => {
    expect(command).toBe('CREATE INDEX ON orders (customer_id);')
  })

  it('omite o comando quando não há coluna de junção', () => {
    expect(suggestFor(ordersScan({ Filter: "(status = 'open'::text)" }))).toBeUndefined()
  })
})
