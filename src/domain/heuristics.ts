import { accumulatedTime, type PlanNode } from './plan'
import {
  suggestAnalyze,
  suggestCompositeIndex,
  suggestExpressionIndex,
  suggestFilterIndex,
  suggestJoinIndex,
  suggestSortIndex,
} from './sqlSuggestion'
import { locale, translate } from '../i18n'

interface EvidenceValue {
  label: string
  value: string
}

export interface HeuristicTip {
  rule: 'R01' | 'R02' | 'R03' | 'R04' | 'R05' | 'R06'
  measurements: EvidenceValue[]
  id: string
  title: string
  shortTitle: string
  metric: string
  node: PlanNode
  interpretation: string
  suggestion: {
    prefix: string
    technicalTerm: string
    suffix: string
    explanation: string
    glossaryId: string
  }
  // Ausente quando os dados do plano não bastam para montar o SQL.
  command?: string
  validation: string
  documentation: {
    label: string
    url: string
  }
}

const MINIMUM_Q_ERROR = 10
const MINIMUM_DISCARDED_ROWS = 1_000
const MINIMUM_DISCARDED_PERCENTAGE = 80
const MINIMUM_SORTED_ROWS = 1_000
const MINIMUM_SORT_TO_LIMIT_RATIO = 10
const MINIMUM_INNER_LOOPS = 10
const MINIMUM_INNER_TIME_MS = 10

const functionInFilterPattern = /\b(lower|upper|date_trunc|coalesce|substring|trim)\s*\(/i

function accumulatedRows(node: PlanNode): number {
  return node.metrics.actualRows * node.metrics.loops
}

function calculateQError(estimatedRows: number, actualRows: number): number {
  // O piso de 1 mantém o q-error definido para operadores sem linhas.
  const safeEstimatedRows = Math.max(estimatedRows, 1)
  const safeActualRows = Math.max(actualRows, 1)

  return Math.max(
    safeEstimatedRows / safeActualRows,
    safeActualRows / safeEstimatedRows,
  )
}

// O plano não registra o número do LIMIT. Quando a entrada estimada é maior que a estimativa
// do Limit, essa estimativa é o próprio número, e atingi-la indica que a leitura parou ali.
function isFilledLimit(node: PlanNode): boolean {
  const input = node.children?.[0]
  return (
    node.type === 'Limit' &&
    input !== undefined &&
    input.metrics.estimatedRows > node.metrics.estimatedRows &&
    node.metrics.actualRows >= node.metrics.estimatedRows
  )
}

// Indica se um Limit acima pode ter encerrado o filho antes do fim.
function canBeInterrupted(child: PlanNode, parent: PlanNode, parentInterrupted: boolean): boolean {
  if (isFilledLimit(parent)) return true
  if (!parentInterrupted) return false
  // Estes operadores consomem toda a entrada antes de entregar a primeira linha.
  if (parent.type === 'Sort' || parent.strategy === 'Hashed' || parent.strategy === 'Plain') return false
  // Hash e bitmaps são construídos por inteiro.
  if (['Hash', 'Bitmap Index Scan', 'BitmapAnd', 'BitmapOr'].includes(child.type)) return false
  // No ramo interno repetido, só a última execução pode parar antes; a média continua comparável.
  return parent.type !== 'Nested Loop' || child.metrics.loops <= parent.metrics.loops
}

function hasComparableEstimate(node: PlanNode, interrupted: boolean): boolean {
  if (node.type === 'Limit' || node.metrics.loops === 0) return false
  return !interrupted || node.metrics.actualRows > node.metrics.estimatedRows
}

function getFilterFunction(node: PlanNode): string | null {
  return node.filter?.match(functionInFilterPattern)?.[1]?.toLowerCase() ?? null
}

interface IndexedLookup {
  indexName: string
  relation?: string
}

// O índice da busca pode estar abaixo do ramo interno, como em Aggregate > Bitmap Heap Scan > Bitmap Index Scan.
function findIndexedLookup(node: PlanNode, relation = node.relation): IndexedLookup | null {
  if (node.indexName && node.indexCondition) return { indexName: node.indexName, relation }
  if (node.children?.length !== 1) return null
  const child = node.children[0]
  return findIndexedLookup(child, child.relation ?? relation)
}

export function evaluatePlan(plan: PlanNode): HeuristicTip[] {
  const tips: HeuristicTip[] = []
  const integerFormatter = new Intl.NumberFormat(locale.value)
  const decimalFormatter = new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 })

  const timeFormatter = new Intl.NumberFormat(locale.value, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })
  const count = integerFormatter.format
  const ms = (time: number) => `${timeFormatter.format(time)} ms`

  function visit(node: PlanNode, interrupted: boolean): void {
    const discardedRows = (node.metrics.rowsRemovedByFilter ?? 0) * node.metrics.loops
    const returnedRows = accumulatedRows(node)
    const scannedRows = discardedRows + returnedRows
    const discardedPercentage = scannedRows === 0 ? 0 : (discardedRows / scannedRows) * 100
    const filterFunction = getFilterFunction(node)
    const qError = calculateQError(node.metrics.estimatedRows, node.metrics.actualRows)

    const discardRate = `${decimalFormatter.format(discardedPercentage)}%`

    function filterEvidence() {
      return {
        measurements: [
          { label: translate('analysis.examined'), value: count(scannedRows) },
          { label: translate('analysis.discarded'), value: count(discardedRows) },
          { label: translate('analysis.discardRate'), value: discardRate },
        ],
        metric: translate('analysis.discardMetric', { percentage: discardRate }),
      }
    }

    // R01: divergência de estimativa.
    if (qError >= MINIMUM_Q_ERROR && hasComparableEstimate(node, interrupted)) {
      const factor = `${decimalFormatter.format(qError)}×`
      tips.push({
        rule: 'R01',
        measurements: [
          { label: translate('analysis.estimatedRows'), value: count(node.metrics.estimatedRows) },
          { label: translate('analysis.actualRows'), value: count(node.metrics.actualRows) },
          { label: 'q-error', value: factor },
        ],
        id: `row-estimate-divergence-${node.id}`,
        title: translate('heuristic.r01.title'),
        shortTitle: translate('heuristic.r01.shortTitle'),
        metric: `q-error ${factor}`,
        node,
        interpretation: translate('heuristic.r01.interpretation'),
        suggestion: {
          prefix: translate('heuristic.r01.prefix'),
          technicalTerm: translate('heuristic.r01.term'),
          suffix: translate('heuristic.r01.suffix'),
          explanation: translate('heuristic.r01.explanation'),
          glossaryId: 'statistics',
        },
        command: suggestAnalyze(node),
        validation: translate('heuristic.r01.validation'),
        documentation: {
          label: translate('heuristic.r01.doc'),
          url: 'https://www.postgresql.org/docs/current/planner-stats.html',
        },
      })
    }

    // R02: filtro seletivo em leitura sequencial.
    if (
      node.type === 'Seq Scan' &&
      filterFunction === null &&
      discardedRows >= MINIMUM_DISCARDED_ROWS &&
      discardedPercentage >= MINIMUM_DISCARDED_PERCENTAGE
    ) {
      tips.push({
        rule: 'R02',
        ...filterEvidence(),
        metric: discardRate,
        id: `seq-scan-discards-rows-${node.id}`,
        title: translate('heuristic.r02.title'),
        shortTitle: translate('heuristic.r02.shortTitle'),
        node,
        interpretation: translate('heuristic.r02.interpretation'),
        suggestion: {
          prefix: translate('heuristic.r02.prefix'),
          technicalTerm: translate('heuristic.r02.term'),
          suffix: translate('heuristic.r02.suffix'),
          explanation: translate('heuristic.r02.explanation'),
          glossaryId: 'index',
        },
        command: suggestFilterIndex(node),
        validation: translate('heuristic.r02.validation'),
        documentation: {
          label: translate('heuristic.r02.doc'),
          url: 'https://www.postgresql.org/docs/current/indexes-intro.html',
        },
      })
    }

    // R03: filtro residual após leitura por índice.
    if (
      node.type === 'Index Scan' &&
      discardedRows >= MINIMUM_DISCARDED_ROWS &&
      discardedPercentage >= MINIMUM_DISCARDED_PERCENTAGE
    ) {
      tips.push({
        rule: 'R03',
        ...filterEvidence(),
        id: `index-scan-discards-rows-${node.id}`,
        title: translate('heuristic.r03.title'),
        shortTitle: translate('heuristic.r03.shortTitle'),
        node,
        interpretation: translate('heuristic.r03.interpretation'),
        suggestion: {
          prefix: translate('heuristic.r03.prefix'),
          technicalTerm: translate('heuristic.r03.term'),
          suffix: translate('heuristic.r03.suffix'),
          explanation: translate('heuristic.r03.explanation'),
          glossaryId: 'index',
        },
        command: suggestCompositeIndex(node),
        validation: translate('heuristic.r03.validation'),
        documentation: {
          label: translate('heuristic.r03.doc'),
          url: 'https://www.postgresql.org/docs/current/indexes-multicolumn.html',
        },
      })
    }

    // R04: função no filtro de leitura sequencial.
    if (
      node.type === 'Seq Scan' &&
      filterFunction !== null &&
      discardedRows >= MINIMUM_DISCARDED_ROWS &&
      discardedPercentage >= MINIMUM_DISCARDED_PERCENTAGE
    ) {
      tips.push({
        rule: 'R04',
        ...filterEvidence(),
        id: `function-filter-wide-scan-${node.id}`,
        title: translate('heuristic.r04.title'),
        shortTitle: translate('heuristic.r04.shortTitle'),
        node,
        interpretation: translate('heuristic.r04.interpretation'),
        suggestion: {
          prefix: translate('heuristic.r04.prefix'),
          technicalTerm: translate('heuristic.r04.term'),
          suffix: translate('heuristic.r04.suffix', { function: filterFunction }),
          explanation: translate('heuristic.r04.explanation'),
          glossaryId: 'index',
        },
        command: suggestExpressionIndex(node),
        validation: translate('heuristic.r04.validation'),
        documentation: {
          label: translate('heuristic.r04.doc'),
          url: 'https://www.postgresql.org/docs/current/indexes-expressional.html',
        },
      })
    }

    // R05: ordenação ampla antes de LIMIT.
    if (node.type === 'Limit') {
      const sortNode = node.children?.find((child) => child.type === 'Sort')
      const sortedRows =
        sortNode?.children?.reduce((total, child) => total + accumulatedRows(child), 0) ?? 0
      const limitedRows = returnedRows

      if (
        sortNode !== undefined &&
        sortedRows >= MINIMUM_SORTED_ROWS &&
        sortedRows >= limitedRows * MINIMUM_SORT_TO_LIMIT_RATIO
      ) {
        const ratio = limitedRows > 0 ? `${decimalFormatter.format(sortedRows / limitedRows)}×` : '—'
        tips.push({
          rule: 'R05',
          measurements: [
            { label: translate('analysis.sortInput'), value: count(sortedRows) },
            { label: translate('analysis.limitOutput'), value: count(limitedRows) },
            { label: translate('analysis.ratio'), value: ratio },
          ],
          id: `wide-sort-before-limit-${node.id}`,
          title: translate('heuristic.r05.title'),
          shortTitle: translate('heuristic.r05.shortTitle'),
          metric: translate('analysis.sortMetric', { count: count(sortedRows) }),
          node: sortNode,
          interpretation: translate('heuristic.r05.interpretation'),
          suggestion: {
            prefix: translate('heuristic.r05.prefix'),
            technicalTerm: translate('heuristic.r05.term'),
            suffix: translate('heuristic.r05.suffix'),
            explanation: translate('heuristic.r05.explanation'),
            glossaryId: 'index',
          },
          command: suggestSortIndex(sortNode),
          validation: translate('heuristic.r05.validation'),
          documentation: {
            label: translate('heuristic.r05.doc'),
            url: 'https://www.postgresql.org/docs/current/indexes-ordering.html',
          },
        })
      }
    }

    // R06: trabalho acumulado no ramo interno de Nested Loop.
    if (node.type === 'Nested Loop' && node.children && node.children.length >= 2) {
      const innerNode = node.children[1]
      const innerTime = accumulatedTime(innerNode)
      const lookup = findIndexedLookup(innerNode)
      const outerRelation = node.children[0].relation

      if (innerNode.metrics.loops >= MINIMUM_INNER_LOOPS && innerTime >= MINIMUM_INNER_TIME_MS) {
        tips.push({
          rule: 'R06',
          measurements: [
            { label: translate('analysis.perLoop'), value: ms(innerNode.metrics.totalTimeMs) },
            { label: 'Loops', value: count(innerNode.metrics.loops) },
            { label: translate('analysis.total'), value: ms(innerTime) },
          ],
          id: `repeated-inner-lookup-${node.id}`,
          title: translate('heuristic.r06.title'),
          shortTitle: translate('heuristic.r06.shortTitle'),
          metric: `${count(innerNode.metrics.loops)} loops`,
          node: innerNode,
          interpretation: translate('heuristic.r06.interpretation'),
          suggestion: {
            prefix: lookup
              ? translate(lookup.relation ? 'heuristic.r06.indexRelationPrefix' : 'heuristic.r06.indexPrefix', {
                  relation: lookup.relation ?? '',
                })
              : translate('heuristic.r06.prefix'),
            technicalTerm: translate(lookup ? 'heuristic.r06.indexTerm' : 'heuristic.r06.term'),
            suffix: lookup
              ? translate('heuristic.r06.indexSuffix', {
                  index: lookup.indexName,
                  outer: outerRelation
                    ? translate('heuristic.r06.outerRelation', { relation: outerRelation })
                    : translate('heuristic.r06.outerSide'),
                  loops: count(innerNode.metrics.loops),
                })
              : translate('heuristic.r06.suffix'),
            explanation: translate('heuristic.r06.explanation'),
            glossaryId: 'index',
          },
          command: lookup ? undefined : suggestJoinIndex(node, innerNode),
          validation: translate('heuristic.r06.validation'),
          documentation: {
            label: translate('heuristic.r06.doc'),
            url: 'https://www.postgresql.org/docs/current/using-explain.html',
          },
        })
      }
    }

    node.children?.forEach((child) => visit(child, canBeInterrupted(child, node, interrupted)))
  }

  visit(plan, false)
  return tips
}
