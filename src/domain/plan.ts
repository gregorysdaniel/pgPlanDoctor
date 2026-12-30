export type PlanNodeKind = 'control' | 'join' | 'operation' | 'scan'

export const bufferFields = [
  ['sharedHit', 'Shared Hit Blocks'],
  ['sharedRead', 'Shared Read Blocks'],
  ['sharedDirtied', 'Shared Dirtied Blocks'],
  ['sharedWritten', 'Shared Written Blocks'],
  ['tempRead', 'Temp Read Blocks'],
  ['tempWritten', 'Temp Written Blocks'],
] as const

type BufferKey = (typeof bufferFields)[number][0]
export type PlanBuffers = Partial<Record<BufferKey, number>>

export interface PlanMetrics {
  estimatedRows: number
  actualRows: number
  rowsRemovedByFilter?: number
  loops: number
  startupTimeMs?: number
  totalTimeMs: number
  startupCost?: number
  totalCost?: number
  planWidth?: number
  buffers?: PlanBuffers
}

export interface PlanNode {
  id: string
  type: string
  kind: PlanNodeKind
  relation?: string
  schema?: string
  alias?: string
  indexName?: string
  filter?: string
  indexCondition?: string
  recheckCondition?: string
  hashCondition?: string
  mergeCondition?: string
  joinFilter?: string
  joinType?: string
  strategy?: string
  sortKeys?: string[]
  output?: string[]
  metrics: PlanMetrics
  children?: PlanNode[]
}

export interface ExplainPlan {
  root: PlanNode
  planningTimeMs?: number
  executionTimeMs?: number
}

// Numera os operadores a partir de 1, na ordem em que aparecem no EXPLAIN.
export function numberNodes(root: PlanNode): Map<string, number> {
  const numbers = new Map<string, number>()
  function visit(node: PlanNode): void {
    numbers.set(node.id, numbers.size + 1)
    node.children?.forEach(visit)
  }
  visit(root)
  return numbers
}

export function accumulatedTime(node: PlanNode): number {
  return node.metrics.totalTimeMs * node.metrics.loops
}

export function timeShare(node: PlanNode, root: PlanNode): number {
  const rootTime = accumulatedTime(root)
  return rootTime === 0 ? 0 : accumulatedTime(node) / rootTime
}

export function timeBand(node: PlanNode, root: PlanNode): 'low' | 'medium' | 'high' | 'dominant' {
  const share = timeShare(node, root)
  if (share < 0.1) return 'low'
  if (share < 0.3) return 'medium'
  if (share < 0.6) return 'high'
  return 'dominant'
}
