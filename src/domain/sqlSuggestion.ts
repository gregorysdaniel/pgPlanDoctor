import type { PlanNode } from './plan'

interface Token {
  type: 'cast' | 'identifier' | 'number' | 'operator' | 'parameter' | 'punctuation' | 'string'
  text: string
  spaced: boolean
}

interface IndexKey {
  sql: string
  expression: boolean
}

interface Condition extends IndexKey {
  kind: 'equality' | 'list' | 'range'
  // A comparação usa um valor vindo de outra tabela.
  joined: boolean
}

const tokenPattern = new RegExp(
  [
    String.raw`(?<parameter>\$\d+|\(InitPlan \d+\)\.col\d+)`,
    String.raw`(?<string>[Ee]'(?:[^'\\]|\\.|'')*'|'(?:[^']|'')*')`,
    String.raw`(?<cast>::(?:(?:timestamp|time)(?:\(\d+\))? with(?:out)? time zone|character varying|bit varying|double precision|(?:(?:[\p{L}_][\p{L}\w$]*|"(?:[^"]|"")+")\.)?(?:[\p{L}_][\p{L}\w$]*|"(?:[^"]|"")+"))(?:\(\d+(?:,\s*\d+)?\))?(?:\[\])*)`,
    String.raw`(?<number>\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)`,
    String.raw`(?<identifier>[\p{L}_][\p{L}\w$]*|"(?:[^"]|"")+")`,
    String.raw`(?<operator>[-+*/<>=~!@#%^&|?\x60]+)`,
    String.raw`(?<punctuation>[().,\[\]])`,
  ].join('|'),
  'uy',
)

const indexableFunctions = new Set([
  'lower', 'upper', 'date_trunc', 'coalesce', 'substring', 'trim', 'btrim',
])
const functionKeywords = new Set(['from', 'for', 'both', 'leading', 'trailing'])
const constants = new Set([
  'true', 'false', 'null', 'current_date', 'current_timestamp', 'localtimestamp',
])
const rangeOperators = new Set(['<', '<=', '>', '>='])

// Palavras que o PostgreSQL não aceita como nome de tabela sem aspas.
const reservedWords = new Set(
  `all analyse analyze and any array as asc asymmetric authorization between bigint binary bit boolean both
  case cast char character check coalesce collate collation column concurrently constraint create cross
  current_catalog current_date current_role current_schema current_time current_timestamp current_user dec
  decimal default deferrable desc distinct do else end except exists extract false fetch float for foreign
  freeze from full grant greatest group grouping having ilike in initially inner inout int integer intersect
  interval into is isnull join json json_array json_arrayagg json_exists json_object json_objectagg json_query
  json_scalar json_serialize json_table json_value lateral leading least left like limit localtime
  localtimestamp merge_action national natural nchar none normalize not notnull null nullif numeric offset on
  only or order out outer overlaps overlay placing position precision primary real references returning right
  row select session_user setof similar smallint some substring symmetric system_user table tablesample then
  time timestamp to trailing treat trim true union unique user using values varchar variadic verbose when
  where window with xmlattributes xmlconcat xmlelement xmlexists xmlforest xmlnamespaces xmlparse xmlpi
  xmlroot xmlserialize xmltable`.split(/\s+/),
)

function quoteIdentifier(name: string): string {
  return /^[a-z_][a-z0-9_]*$/.test(name) && !reservedWords.has(name)
    ? name
    : `"${name.replaceAll('"', '""')}"`
}

function unquoteIdentifier(text: string): string {
  return text.startsWith('"') ? text.slice(1, -1).replaceAll('""', '"') : text
}

function tokenize(source: string): Token[] | null {
  const tokens: Token[] = []
  let position = 0
  while (position < source.length) {
    const spaces = source.slice(position).match(/^\s+/)?.[0].length ?? 0
    position += spaces
    if (position === source.length) break
    tokenPattern.lastIndex = position
    const match = tokenPattern.exec(source)
    if (!match?.groups) return null
    const type = Object.keys(match.groups).find((name) => match.groups?.[name] !== undefined)
    tokens.push({ type: type as Token['type'], text: match[0], spaced: spaces > 0 })
    position = tokenPattern.lastIndex
  }
  return tokens
}

function isWord(token: Token | undefined, word: string): boolean {
  return token?.type === 'identifier' && token.text.toLowerCase() === word
}

function isPunctuation(token: Token | undefined, text: string): boolean {
  return token?.type === 'punctuation' && token.text === text
}

function splitTopLevel(tokens: Token[], isSeparator: (token: Token) => boolean): Token[][] {
  const parts: Token[][] = [[]]
  let depth = 0
  for (const token of tokens) {
    if (isPunctuation(token, '(') || isPunctuation(token, '[')) depth++
    if (isPunctuation(token, ')') || isPunctuation(token, ']')) depth--
    if (depth === 0 && isSeparator(token)) parts.push([])
    else parts[parts.length - 1].push(token)
  }
  return parts
}

function closingIndex(tokens: Token[], start: number): number {
  let depth = 0
  for (let index = start; index < tokens.length; index++) {
    if (isPunctuation(tokens[index], '(')) depth++
    if (isPunctuation(tokens[index], ')') && --depth === 0) return index
  }
  return -1
}

function unwrap(tokens: Token[]): Token[] {
  let result = tokens
  while (isPunctuation(result[0], '(') && closingIndex(result, 0) === result.length - 1) {
    result = result.slice(1, -1)
  }
  return result
}

function isOwnQualifier(token: Token, node: PlanNode): boolean {
  return unquoteIdentifier(token.text) === (node.alias ?? node.relation)
}

function isColumnName(token: Token | undefined): boolean {
  return token?.type === 'identifier' && !constants.has(token.text.toLowerCase())
}

function parseColumn(tokens: Token[], node: PlanNode): string | null {
  const parts = unwrap(tokens)
  if (parts.length === 1 && isColumnName(parts[0])) return parts[0].text
  if (
    parts.length === 3 &&
    parts[0].type === 'identifier' &&
    isPunctuation(parts[1], '.') &&
    parts[2].type === 'identifier' &&
    isOwnQualifier(parts[0], node)
  ) return parts[2].text
  return null
}

function parseExpression(tokens: Token[], node: PlanNode): string | null {
  const parts = unwrap(tokens)
  if (!isPunctuation(parts[1], '(') || closingIndex(parts, 1) !== parts.length - 1) return null

  let sql = ''
  let columns = 0
  for (let index = 0; index < parts.length; index++) {
    let token = parts[index]
    const spaced = token.spaced && index > 0

    if (token.type === 'identifier') {
      const word = token.text.toLowerCase()
      if (isPunctuation(parts[index + 1], '(') && !functionKeywords.has(word)) {
        if (!indexableFunctions.has(word)) return null
      } else if (isPunctuation(parts[index + 1], '.')) {
        if (!isOwnQualifier(token, node) || parts[index + 2]?.type !== 'identifier') return null
        // O índice pertence a uma única tabela e não aceita o alias da consulta.
        index += 2
        token = parts[index]
        columns++
      } else if (!functionKeywords.has(word) && !constants.has(word)) {
        columns++
      } else if (word.startsWith('current_') || word === 'localtimestamp') {
        return null
      }
    } else if (token.type === 'cast') {
      const literal = parts[index - 1]?.type === 'string' || parts[index - 1]?.type === 'number'
      // Outras conversões de coluna podem depender da sessão e ser recusadas no índice.
      if (!literal && token.text !== '::text') return null
    } else if (token.type === 'operator' || token.type === 'parameter') {
      return null
    }

    sql += (spaced ? ' ' : '') + token.text
  }
  return columns > 0 ? sql : null
}

function parseKey(tokens: Token[], node: PlanNode): IndexKey | null {
  let parts = unwrap(tokens)
  // Colunas varchar aparecem no plano convertidas para text e usam o índice da própria coluna.
  if (parts[parts.length - 1]?.type === 'cast' && parts[parts.length - 1].text === '::text') {
    parts = parts.slice(0, -1)
    const castColumn = parseColumn(parts, node)
    return castColumn ? { sql: castColumn, expression: false } : null
  }
  const column = parseColumn(parts, node)
  if (column) return { sql: column, expression: false }
  const expression = parseExpression(parts, node)
  return expression ? { sql: expression, expression: true } : null
}

// Aceita somente valores conhecidos antes da leitura da linha: constantes, parâmetros e colunas de outra tabela.
function parseValue(tokens: Token[], node: PlanNode): { joined: boolean } | null {
  if (tokens.length === 0) return null
  let joined = false
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    if (token.type === 'operator' && !['+', '-'].includes(token.text)) return null
    if (token.type === 'punctuation' && !['(', ')'].includes(token.text)) return null
    if (token.type !== 'identifier') continue

    const word = token.text.toLowerCase()
    if (isPunctuation(tokens[index + 1], '.')) {
      // Sem o alias no plano, não é possível saber a qual tabela a coluna pertence.
      if (node.alias === undefined || isOwnQualifier(token, node)) return null
      if (tokens[index + 2]?.type !== 'identifier') return null
      joined = true
      index += 2
    } else if (word === 'now' && isPunctuation(tokens[index + 1], '(')) {
      continue
    } else if (!constants.has(word) || word === 'null') {
      return null
    }
  }
  return { joined }
}

function parseComparison(tokens: Token[], node: PlanNode): Condition | null {
  const parts = unwrap(tokens)
  const isComparison = (token: Token) =>
    token.type === 'operator' && (token.text === '=' || rangeOperators.has(token.text))
  const sides = splitTopLevel(parts, isComparison)
  if (sides.length !== 2) return null

  const operator = parts[sides[0].length].text
  let [keyTokens, valueTokens] = sides
  let key = parseKey(keyTokens, node)
  if (!key) {
    ;[valueTokens, keyTokens] = sides
    key = parseKey(keyTokens, node)
  }
  if (!key) return null

  const list = operator === '=' && valueTokens === sides[1] && isWord(valueTokens[0], 'any')
  const value = parseValue(list ? valueTokens.slice(1) : valueTokens, node)
  if (!value) return null

  // date_trunc só é imutável, e portanto indexável, para timestamp sem fuso.
  if (
    /\bdate_trunc\(/i.test(key.sql) &&
    !valueTokens.some(
      (token) => token.type === 'cast' && /^::timestamp(\(\d+\))? without time zone$/.test(token.text),
    )
  ) return null

  return {
    ...key,
    kind: list ? 'list' : operator === '=' ? 'equality' : 'range',
    joined: value.joined,
  }
}

function parseConditions(source: string | undefined, node: PlanNode): Condition[] | null {
  if (source === undefined) return []
  const tokens = tokenize(source)
  if (!tokens) return null

  const conditions: Condition[] = []
  const pending = [tokens]
  while (pending.length > 0) {
    const current = unwrap(pending.shift() ?? [])
    const parts = splitTopLevel(current, (token) => isWord(token, 'and'))
    if (parts.length > 1) {
      pending.unshift(...parts)
      continue
    }
    // Uma parte não reconhecida, como OR ou LIKE, impede a sugestão inteira.
    const condition = parseComparison(current, node)
    if (!condition) return null
    conditions.push(condition)
  }
  return conditions
}

// Igualdades vêm antes; depois da primeira coluna de intervalo, as demais não delimitam a busca.
function searchKeys(conditions: Condition[]): string[] {
  const keys = new Set<string>()
  for (const kind of ['equality', 'list'] as const) {
    for (const condition of conditions) if (condition.kind === kind) keys.add(condition.sql)
  }
  const range = conditions.find(
    (condition) => condition.kind === 'range' && !keys.has(condition.sql),
  )
  if (range) keys.add(range.sql)
  return [...keys]
}

function tableName(node: PlanNode): string | null {
  if (node.relation === undefined) return null
  const relation = quoteIdentifier(node.relation)
  return node.schema ? `${quoteIdentifier(node.schema)}.${relation}` : relation
}

function createIndex(node: PlanNode, keys: string[]): string | undefined {
  const table = tableName(node)
  return table && keys.length > 0 ? `CREATE INDEX ON ${table} (${keys.join(', ')});` : undefined
}

export function suggestAnalyze(node: PlanNode): string | undefined {
  const table = tableName(node)
  return table && node.kind === 'scan' && node.metrics.loops > 0 ? `ANALYZE ${table};` : undefined
}

export function suggestFilterIndex(node: PlanNode): string | undefined {
  const conditions = parseConditions(node.filter, node)
  return conditions ? createIndex(node, searchKeys(conditions)) : undefined
}

export function suggestExpressionIndex(node: PlanNode): string | undefined {
  const conditions = parseConditions(node.filter, node)
  if (!conditions) return undefined
  const keys = searchKeys(conditions)
  const hasExpression = conditions.some(({ expression, sql }) => expression && keys.includes(sql))
  return hasExpression ? createIndex(node, keys) : undefined
}

export function suggestCompositeIndex(node: PlanNode): string | undefined {
  const indexed = parseConditions(node.indexCondition, node)
  const residual = parseConditions(node.filter, node)
  if (!indexed || !residual || indexed.length === 0) return undefined
  const keys = searchKeys([...indexed, ...residual])
  // Sem uma coluna do filtro, o comando repetiria o índice que já foi usado.
  const addsColumn = keys.some((key) => !indexed.some((condition) => condition.sql === key))
  return addsColumn ? createIndex(node, keys) : undefined
}

export function suggestSortIndex(sort: PlanNode): string | undefined {
  const scan = sort.children?.length === 1 ? sort.children[0] : undefined
  if (scan?.kind !== 'scan' || !sort.sortKeys?.length) return undefined

  const located = parseConditions(scan.indexCondition ?? scan.recheckCondition, scan)
  const filtered = parseConditions(scan.filter, scan)
  if (!located || !filtered) return undefined
  const conditions = [...located, ...filtered]
  const equalities = new Set(
    conditions.filter(({ kind }) => kind === 'equality').map(({ sql }) => sql),
  )

  const sortColumns: string[] = []
  const sortExpressions = new Set<string>()
  for (const source of sort.sortKeys) {
    const tokens = tokenize(source)
    if (!tokens) return undefined
    let end = tokens.length
    let direction = ''
    if (isWord(tokens[end - 2], 'nulls')) {
      direction = ` NULLS ${tokens[end - 1].text}`
      end -= 2
    }
    if (isWord(tokens[end - 1], 'desc') && end > 1) {
      direction = ` DESC${direction}`
      end--
    }
    const parts = tokens.slice(0, end)
    const key = parseColumn(parts, scan) ?? parseExpression(parts, scan)
    if (!key || /\bdate_trunc\(/i.test(key)) return undefined
    if (equalities.has(key) || sortExpressions.has(key)) continue
    sortExpressions.add(key)
    sortColumns.push(key + direction)
  }

  // Sem igualdade, ler pela ordem pode percorrer muitas linhas até satisfazer os outros filtros.
  const uncovered = conditions.some(({ sql }) => !equalities.has(sql) && !sortExpressions.has(sql))
  if (sortColumns.length === 0 || (uncovered && equalities.size === 0)) return undefined
  return createIndex(scan, [...equalities, ...sortColumns])
}

export function suggestJoinIndex(join: PlanNode, inner: PlanNode): string | undefined {
  let scan = inner
  let joinFilterApplies = true
  while (scan.type !== 'Seq Scan') {
    if (scan.children?.length !== 1) return undefined
    if (scan.type !== 'Materialize') joinFilterApplies = false
    scan = scan.children[0]
  }

  const filtered = parseConditions(scan.filter, scan)
  const joined = joinFilterApplies ? parseConditions(join.joinFilter, scan) : []
  if (!filtered || !joined) return undefined
  const conditions = [...joined, ...filtered]
  const hasJoinColumn = conditions.some((condition) => condition.joined && condition.kind === 'equality')
  return hasJoinColumn ? createIndex(scan, searchKeys(conditions)) : undefined
}
