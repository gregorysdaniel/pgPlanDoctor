<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { hierarchy, tree, type HierarchyPointNode } from 'd3-hierarchy'
import { PhCornersOut, PhMagnifyingGlassMinus, PhMagnifyingGlassPlus, PhWarningCircle } from '@phosphor-icons/vue'
import { accumulatedTime, timeBand, timeShare, type PlanNode } from '../domain/plan'
import PlanNodeDetails from './PlanNodeDetails.vue'
import { useI18n } from '../i18n'

const props = defineProps<{
  plan: PlanNode
  selectedId: string | null
  nodeNumbers: ReadonlyMap<string, number>
  attentionCounts: ReadonlyMap<string, number>
  executionTimeMs?: number
  planningTimeMs?: number
}>()

const emit = defineEmits<{
  select: [node: PlanNode]
  deselect: []
}>()

const { locale, t } = useI18n()

const container = ref<HTMLElement | null>(null)
const viewport = ref<SVGSVGElement | null>(null)
const toolbar = ref<HTMLElement | null>(null)
const viewportWidth = ref(0)
const viewportHeight = ref(0)
const expandedIds = ref<Set<string>>(new Set())
const expandedHeights = ref<Map<string, number>>(new Map())
const zoom = ref(1)
const translateX = ref(0)
const translateY = ref(0)
const isPanning = ref(false)

const nodeWidth = 222
const expandedNodeWidth = computed(() => Math.max(280, Math.min(420, viewportWidth.value - 28)))
const compactNodeHeight = 122
const expandedNodeHeight = 520
const horizontalGap = 34
const verticalGap = 32
const paddingX = 12
const paddingY = 40
const outputWidth = 200
const outputGap = 34
const minimumScale = 0.16
const readableMinimumScale = 0.9
const maximumScale = 2.4
// Abaixo desta escala, os textos de 12 e 13 px do card ficam com menos de 7 px na tela.
const overviewScale = 0.5
const overviewLineHeight = 34
const overviewLineLength = 11
const overviewMaximumLines = 3
const clickTolerance = 4

const rowFormatter = computed(() => new Intl.NumberFormat(locale.value))
const decimalFormatter = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }))
const timeFormatter = computed(
  () =>
    new Intl.NumberFormat(locale.value, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 3,
    }),
)

let resizeObserver: ResizeObserver | null = null
let dragOrigin: { clientX: number; clientY: number; x: number; y: number; moved: boolean } | null = null
let hasInitialFit = false
let resizeAnchor: { id: string; x: number; y: number } | null = null

onMounted(() => {
  if (!container.value) return

  let windowWidth = window.innerWidth
  resizeObserver = new ResizeObserver(([entry]) => {
    // Reenquadrar ao girar o dispositivo, sem mover a câmera ao recolher o painel.
    const windowResized = windowWidth !== window.innerWidth
    windowWidth = window.innerWidth
    viewportWidth.value = entry?.contentRect.width ?? 0
    viewportHeight.value = entry?.contentRect.height ?? 0

    if ((!hasInitialFit || windowResized) && viewportWidth.value > 0 && viewportHeight.value > 0) {
      hasInitialFit = true
      void nextTick(fitForReading)
    }
  })
  resizeObserver.observe(container.value)
})

onBeforeUnmount(() => resizeObserver?.disconnect())

watch(
  () => props.plan,
  () => {
    expandedIds.value = new Set()
    expandedHeights.value = new Map()
    resizeAnchor = null
    hasInitialFit = false
    void nextTick(() => {
      hasInitialFit = true
      fitForReading()
    })
  },
)

function attentionCount(node: PlanNode): number {
  return props.attentionCounts.get(node.id) ?? 0
}

function nodeHeight(node: PlanNode): number {
  return expandedIds.value.has(node.id) ? (expandedHeights.value.get(node.id) ?? expandedNodeHeight) : compactNodeHeight
}

function widthOf(node: PlanNode): number {
  return expandedIds.value.has(node.id) ? expandedNodeWidth.value : nodeWidth
}

const layout = computed(() => {
  const root = hierarchy(props.plan, (node) => node.children)
  const positionedRoot = tree<PlanNode>()
    .nodeSize([1, 1])
    .separation(
      (first, second) =>
        (nodeHeight(first.data) + nodeHeight(second.data)) / 2 +
        (first.parent === second.parent ? verticalGap : verticalGap * 1.35),
    )(root)
  const positionedNodes = positionedRoot.descendants()
  const maximumDepth = Math.max(...positionedNodes.map((node) => node.depth))
  const minimumTreeY = Math.min(...positionedNodes.map((node) => node.x - nodeHeight(node.data) / 2))
  const maximumTreeY = Math.max(...positionedNodes.map((node) => node.x + nodeHeight(node.data) / 2))
  const columnWidths = new Map<number, number>()
  for (const node of positionedNodes) {
    columnWidths.set(node.depth, Math.max(columnWidths.get(node.depth) ?? 0, widthOf(node.data)))
  }
  const columnCenters = new Map<number, number>()
  let nextColumnX = paddingX
  for (let depth = maximumDepth; depth >= 0; depth--) {
    const width = columnWidths.get(depth) ?? nodeWidth
    columnCenters.set(depth, nextColumnX + width / 2)
    nextColumnX += width + (depth === 0 ? 0 : horizontalGap)
  }
  const planWidth = nextColumnX + paddingX
  const height = maximumTreeY - minimumTreeY + paddingY * 2

  function point(node: HierarchyPointNode<PlanNode>) {
    return {
      x: columnCenters.get(node.depth) ?? paddingX + nodeWidth / 2,
      y: node.x - minimumTreeY + paddingY,
    }
  }

  const rootPoint = point(positionedRoot)
  const output = {
    x: rootPoint.x + widthOf(props.plan) / 2 + outputGap + outputWidth / 2,
    y: rootPoint.y,
  }

  return {
    width: planWidth + outputGap + outputWidth,
    height,
    output,
    rootPoint,
    nodes: positionedNodes.map((node) => ({
      node,
      ...point(node),
    })),
    links: positionedRoot.links().map((link) => ({
      parent: { node: link.source, ...point(link.source) },
      child: { node: link.target, ...point(link.target) },
    })),
  }
})

const isOverview = computed(() => zoom.value < overviewScale)
const viewportTransform = computed(() => `translate(${translateX.value} ${translateY.value}) scale(${zoom.value})`)
// Sem Execution Time, o tempo total seria o da raiz, que o próprio nó raiz já mostra.
const outputTimes = computed(() => [
  ...(props.executionTimeMs !== undefined
    ? [{ label: t('analysis.execution'), value: formatTimeValue(props.executionTimeMs) }]
    : []),
  ...(props.planningTimeMs !== undefined
    ? [{ label: t('analysis.planning'), value: formatTimeValue(props.planningTimeMs) }]
    : []),
])
const outputHeight = computed(() => 76 + outputTimes.value.length * 23)

function accumulatedRows(node: PlanNode): number {
  return node.metrics.actualRows * node.metrics.loops
}

function timeRatio(node: PlanNode): number {
  return Math.min(1, timeShare(node, props.plan))
}

function formatTimeValue(value: number): string {
  return value >= 1_000 ? `${timeFormatter.value.format(value / 1_000)} s` : `${timeFormatter.value.format(value)} ms`
}

function formatTime(node: PlanNode): string {
  return formatTimeValue(accumulatedTime(node))
}

function formatTimeShare(node: PlanNode): string {
  return `${decimalFormatter.value.format(timeShare(node, props.plan) * 100)}%`
}

function formatRows(node: PlanNode): string {
  const rows = accumulatedRows(node)
  return t(rows === 1 ? 'analysis.rows.one' : 'analysis.rows.other', {
    count: rowFormatter.value.format(rows),
  })
}

function compactRows(node: PlanNode): string {
  return node.metrics.loops === 0 ? t('analysis.notRun') : formatRows(node)
}

function subtitle(node: PlanNode): string {
  if (node.relation) return node.indexName ? `${node.relation} · ${node.indexName}` : node.relation
  if (node.indexName) return node.indexName
  return node.joinType ? `${node.joinType} join` : ''
}

function truncate(value: string, maximumLength: number): string {
  return value.length <= maximumLength ? value : `${value.slice(0, maximumLength - 1)}…`
}

function numberLabel(node: PlanNode): string {
  return `#${props.nodeNumbers.get(node.id)}`
}

// A primeira linha sempre começa pelo número do nó.
function overviewLines(node: PlanNode): string[] {
  const lines: string[] = []
  for (const word of [numberLabel(node), ...node.type.split(/\s+/)]) {
    const last = lines.length - 1
    const joined = last >= 0 ? `${lines[last]} ${word}` : word
    if (last >= 0 && (joined.length <= overviewLineLength || lines.length === overviewMaximumLines)) {
      lines[last] = joined
    } else {
      lines.push(word)
    }
  }
  return lines.map((line) => truncate(line, overviewLineLength))
}

function topOf(node: PlanNode): number {
  return -nodeHeight(node) / 2
}

function compactBottom(node: PlanNode): number {
  return topOf(node) + compactNodeHeight
}

function linkPath(
  childX: number,
  childY: number,
  parentX: number,
  parentY: number,
  child: PlanNode,
  parent: PlanNode,
): string {
  const startX = childX + widthOf(child) / 2
  const endX = parentX - widthOf(parent) / 2
  const middleX = (startX + endX) / 2
  return `M ${startX} ${childY} C ${middleX} ${childY}, ${middleX} ${parentY}, ${endX} ${parentY}`
}

function select(node: PlanNode): void {
  emit('select', node)
}

function toggleExpanded(node: PlanNode): void {
  const positionBeforeChange = layout.value.nodes.find((item) => item.node.data.id === node.id)
  const next = new Set(expandedIds.value)
  if (next.has(node.id)) next.delete(node.id)
  else next.add(node.id)
  expandedIds.value = next
  select(node)
  void nextTick(() => {
    const positionAfterChange = layout.value.nodes.find((item) => item.node.data.id === node.id)
    if (!positionBeforeChange || !positionAfterChange) return

    translateX.value += (positionBeforeChange.x - positionAfterChange.x) * zoom.value
    translateY.value += (positionBeforeChange.y - positionAfterChange.y) * zoom.value
    const element = [...(viewport.value?.querySelectorAll<SVGElement>('.plan-node') ?? [])].find(
      (candidate) => candidate.dataset.nodeId === node.id,
    )
    if (next.has(node.id))
      element?.querySelector<HTMLButtonElement>('.plan-node-inspector__toggle')?.focus({ preventScroll: true })
    else element?.focus({ preventScroll: true })
  })
}

function resizeExpanded(node: PlanNode, height: number): void {
  if (expandedHeights.value.get(node.id) === height) return
  const scheduleAnchor = resizeAnchor === null
  if (scheduleAnchor) {
    const selected = layout.value.nodes.find((item) => item.node.data.id === props.selectedId)
    if (selected) resizeAnchor = { id: selected.node.data.id, x: selected.x, y: selected.y }
  }
  const next = new Map(expandedHeights.value)
  next.set(node.id, height)
  expandedHeights.value = next
  if (!scheduleAnchor || !resizeAnchor) return
  const before = resizeAnchor
  void nextTick(() => {
    if (resizeAnchor !== before) return
    resizeAnchor = null
    const after = layout.value.nodes.find((item) => item.node.data.id === before.id)
    if (!after) return
    translateX.value += (before.x - after.x) * zoom.value
    translateY.value += (before.y - after.y) * zoom.value
  })
}

function accessibleLabel(node: PlanNode): string {
  const name = `${numberLabel(node)} ${node.type}`
  const label = node.metrics.loops
    ? [name, subtitle(node), formatRows(node), formatTime(node)].filter(Boolean).join(', ')
    : [name, subtitle(node), t('analysis.notRun')].filter(Boolean).join(', ')
  const count = attentionCount(node)
  return count > 0
    ? `${label}, ${t(count === 1 ? 'analysis.nodeTips.one' : 'analysis.nodeTips.other', { count })}`
    : label
}

function outputAccessibleLabel(): string {
  const times = outputTimes.value.map((item) => `${item.label} ${item.value}`)
  return [t('tree.outputTitle'), compactRows(props.plan), ...times].join(', ')
}

function clampScale(value: number): number {
  return Math.min(maximumScale, Math.max(minimumScale, value))
}

function fitForReading(): void {
  if (viewportWidth.value <= 0 || viewportHeight.value <= 0) return

  const viewportPadding = viewportWidth.value < 500 ? 12 : 20
  const controls = toolbar.value
  const toolbarSpace = controls ? viewportWidth.value - controls.offsetLeft : 0
  const availableWidth = Math.max(1, viewportWidth.value - viewportPadding * 2 - toolbarSpace)
  const availableHeight = Math.max(1, viewportHeight.value - viewportPadding * 2)
  const scaleToFit = Math.min(availableWidth / layout.value.width, availableHeight / layout.value.height, 1)
  const nextZoom = clampScale(Math.max(readableMinimumScale, scaleToFit))
  const renderedWidth = layout.value.width * nextZoom
  const renderedHeight = layout.value.height * nextZoom

  zoom.value = nextZoom
  translateX.value =
    renderedWidth <= availableWidth
      ? viewportPadding + (availableWidth - renderedWidth) / 2
      : viewportPadding - paddingX * nextZoom
  translateY.value = Math.max((viewportHeight.value - renderedHeight) / 2, viewportPadding - paddingY * nextZoom)
}

function focusNode(nodeId: string): void {
  const target = layout.value.nodes.find((item) => item.node.data.id === nodeId)
  if (!target || viewportWidth.value <= 0 || viewportHeight.value <= 0) return

  const nextZoom = Math.max(zoom.value, readableMinimumScale)
  zoom.value = nextZoom
  translateX.value = viewportWidth.value / 2 - target.x * nextZoom
  translateY.value = viewportHeight.value / 2 - target.y * nextZoom
}

function zoomBy(factor: number, originX = viewportWidth.value / 2, originY = viewportHeight.value / 2): void {
  const nextZoom = clampScale(zoom.value * factor)
  const worldX = (originX - translateX.value) / zoom.value
  const worldY = (originY - translateY.value) / zoom.value

  translateX.value = originX - worldX * nextZoom
  translateY.value = originY - worldY * nextZoom
  zoom.value = nextZoom
}

function onWheel(event: WheelEvent): void {
  const bounds = viewport.value?.getBoundingClientRect()
  if (!bounds) return

  zoomBy(event.deltaY < 0 ? 1.12 : 1 / 1.12, event.clientX - bounds.left, event.clientY - bounds.top)
}

function onPointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  const target = event.target as Element
  if (target.closest('.plan-node')) return

  dragOrigin = {
    clientX: event.clientX,
    clientY: event.clientY,
    x: translateX.value,
    y: translateY.value,
    moved: false,
  }
  isPanning.value = true
  viewport.value?.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent): void {
  if (!dragOrigin) return
  const deltaX = event.clientX - dragOrigin.clientX
  const deltaY = event.clientY - dragOrigin.clientY
  if (Math.hypot(deltaX, deltaY) > clickTolerance) dragOrigin.moved = true
  if (!dragOrigin.moved) return
  translateX.value = dragOrigin.x + deltaX
  translateY.value = dragOrigin.y + deltaY
}

function onPointerUp(event: PointerEvent): void {
  const clickedEmptyArea = dragOrigin !== null && !dragOrigin.moved
  endPan(event)
  if (clickedEmptyArea) emit('deselect')
}

function endPan(event: PointerEvent): void {
  dragOrigin = null
  isPanning.value = false
  if (viewport.value?.hasPointerCapture(event.pointerId)) {
    viewport.value.releasePointerCapture(event.pointerId)
  }
}

defineExpose({ focusNode })
</script>

<template>
  <div ref="container" class="plan-tree-container" :style="{ '--tree-height': viewportHeight + 'px' }">
    <div ref="toolbar" class="plan-tree-toolbar" role="group" :aria-label="t('tree.controls')">
      <div class="plan-tree-toolbar__group">
        <button type="button" :aria-label="t('tree.zoomIn')" :title="t('tree.zoomIn')" @click="zoomBy(1.2)">
          <PhMagnifyingGlassPlus :size="18" aria-hidden="true" />
        </button>
        <button type="button" :aria-label="t('tree.zoomOut')" :title="t('tree.zoomOut')" @click="zoomBy(1 / 1.2)">
          <PhMagnifyingGlassMinus :size="18" aria-hidden="true" />
        </button>
        <button type="button" :aria-label="t('tree.fit')" :title="t('tree.fit')" @click="fitForReading">
          <PhCornersOut :size="18" aria-hidden="true" />
        </button>
      </div>
      <div v-if="$slots.actions" class="plan-tree-toolbar__group">
        <slot name="actions" />
      </div>
    </div>

    <svg
      ref="viewport"
      class="plan-tree"
      :class="{
        'plan-tree--panning': isPanning,
      }"
      :viewBox="`0 0 ${Math.max(viewportWidth, 1)} ${Math.max(viewportHeight, 1)}`"
      :aria-label="t('tree.aria')"
      @wheel.prevent="onWheel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="endPan"
      @dblclick.self="fitForReading"
    >
      <defs>
        <marker
          id="plan-flow-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path class="flow-arrow" d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
      </defs>

      <g :transform="viewportTransform">
        <g class="plan-links">
          <path
            v-for="link in layout.links"
            :key="`${link.child.node.data.id}-${link.parent.node.data.id}`"
            class="plan-link"
            marker-end="url(#plan-flow-arrow)"
            :d="
              linkPath(
                link.child.x,
                link.child.y,
                link.parent.x,
                link.parent.y,
                link.child.node.data,
                link.parent.node.data,
              )
            "
          />
          <path
            class="plan-link plan-output-link"
            marker-end="url(#plan-flow-arrow)"
            :d="`M ${layout.rootPoint.x + widthOf(plan) / 2} ${layout.rootPoint.y} L ${layout.output.x - outputWidth / 2} ${layout.output.y}`"
          />
        </g>

        <g
          v-for="item in layout.nodes"
          :key="item.node.data.id"
          class="plan-node"
          :data-node-id="item.node.data.id"
          :class="{
            'plan-node--selected': selectedId === item.node.data.id,
            'plan-node--attention': attentionCount(item.node.data) > 0,
            'plan-node--expanded': expandedIds.has(item.node.data.id),
          }"
          :transform="`translate(${item.x}, ${item.y})`"
          :role="expandedIds.has(item.node.data.id) ? 'group' : 'button'"
          :tabindex="expandedIds.has(item.node.data.id) ? undefined : 0"
          :aria-label="accessibleLabel(item.node.data)"
          :aria-pressed="expandedIds.has(item.node.data.id) ? undefined : selectedId === item.node.data.id"
          :aria-expanded="expandedIds.has(item.node.data.id) ? undefined : false"
          @click.stop="!expandedIds.has(item.node.data.id) && toggleExpanded(item.node.data)"
          @keydown.enter.prevent="!expandedIds.has(item.node.data.id) && toggleExpanded(item.node.data)"
          @keydown.space.prevent="!expandedIds.has(item.node.data.id) && toggleExpanded(item.node.data)"
        >
          <rect
            class="plan-node__surface"
            :x="-widthOf(item.node.data) / 2"
            :y="topOf(item.node.data)"
            :width="widthOf(item.node.data)"
            :height="nodeHeight(item.node.data)"
            rx="4"
          />
          <title>{{ accessibleLabel(item.node.data) }}</title>

          <template v-if="!expandedIds.has(item.node.data.id)">
            <text v-if="isOverview" class="plan-node__overview" text-anchor="middle" dominant-baseline="central">
              <tspan
                v-for="(line, index) in overviewLines(item.node.data)"
                :key="index"
                x="0"
                :y="(index - (overviewLines(item.node.data).length - 1) / 2) * overviewLineHeight"
              >
                <template v-if="index === 0">
                  <tspan class="plan-node__overview-number">{{ numberLabel(item.node.data) }}</tspan>
                  <tspan>{{ line.slice(numberLabel(item.node.data).length) }}</tspan>
                </template>
                <template v-else>{{ line }}</template>
              </tspan>
            </text>
            <template v-else>
              <g
                v-if="attentionCount(item.node.data)"
                class="plan-node__attention"
                :transform="`translate(${nodeWidth / 2 - 45}, ${topOf(item.node.data) + 10})`"
                aria-hidden="true"
              >
                <rect class="plan-node__attention-surface" width="36" height="23" rx="3" />
                <PhWarningCircle class="plan-node__attention-icon" x="5" y="4" :size="15" weight="bold" />
                <text class="plan-node__attention-count" x="27" y="16" text-anchor="middle">
                  {{ attentionCount(item.node.data) }}
                </text>
              </g>
              <text class="plan-node__title" :x="-nodeWidth / 2 + 15" :y="topOf(item.node.data) + 27">
                {{ truncate(item.node.data.type, attentionCount(item.node.data) ? 17 : 18) }}
              </text>
              <text
                v-if="subtitle(item.node.data)"
                class="plan-node__subtitle"
                :x="-nodeWidth / 2 + 15"
                :y="topOf(item.node.data) + 52"
              >
                {{ truncate(item.node.data.relation ?? subtitle(item.node.data), 21) }}
              </text>
              <text class="plan-node__number" :x="nodeWidth / 2 - 15" :y="topOf(item.node.data) + 52" text-anchor="end">
                {{ numberLabel(item.node.data) }}
              </text>
              <text class="plan-node__rows" :x="-nodeWidth / 2 + 15" :y="topOf(item.node.data) + 80">
                {{ truncate(compactRows(item.node.data), 24) }}
              </text>
              <text
                v-if="item.node.data.metrics.loops"
                class="plan-node__time"
                :x="-nodeWidth / 2 + 15"
                :y="topOf(item.node.data) + 103"
              >
                {{ formatTime(item.node.data) }}
              </text>
              <text
                v-if="item.node.data.metrics.loops"
                class="plan-node__time"
                :x="nodeWidth / 2 - 15"
                :y="topOf(item.node.data) + 103"
                text-anchor="end"
              >
                {{ formatTimeShare(item.node.data) }}
              </text>
            </template>
            <rect
              class="plan-node__time-track"
              :x="-nodeWidth / 2"
              :y="compactBottom(item.node.data) - 4"
              :width="nodeWidth"
              height="4"
            />
            <rect
              :class="`plan-node__time-value plan-node__time-value--${timeBand(item.node.data, plan)}`"
              :x="-nodeWidth / 2"
              :y="compactBottom(item.node.data) - 4"
              :width="nodeWidth * timeRatio(item.node.data)"
              height="4"
            />
          </template>

          <foreignObject
            v-if="expandedIds.has(item.node.data.id)"
            :x="-expandedNodeWidth / 2"
            :y="topOf(item.node.data)"
            :width="expandedNodeWidth"
            :height="nodeHeight(item.node.data)"
          >
            <PlanNodeDetails
              :node="item.node.data"
              :number="nodeNumbers.get(item.node.data.id) ?? 0"
              :attention-count="attentionCount(item.node.data)"
              :time-share="formatTimeShare(item.node.data)"
              @toggle="toggleExpanded(item.node.data)"
              @select="select(item.node.data)"
              @resize="resizeExpanded(item.node.data, $event)"
            />
          </foreignObject>
        </g>

        <g
          class="plan-output"
          :transform="`translate(${layout.output.x}, ${layout.output.y})`"
          role="img"
          :aria-label="outputAccessibleLabel()"
        >
          <rect
            class="plan-output__surface"
            :x="-outputWidth / 2"
            :y="-outputHeight / 2"
            :width="outputWidth"
            :height="outputHeight"
            rx="3"
          />
          <text v-if="isOverview" class="plan-output__overview" text-anchor="middle" dominant-baseline="central">
            {{ t('tree.outputTitle') }}
          </text>
          <template v-else>
            <text class="plan-output__title" :x="-outputWidth / 2 + 15" :y="-outputHeight / 2 + 27">
              {{ t('tree.outputTitle') }}
            </text>
            <text class="plan-output__rows" :x="-outputWidth / 2 + 15" :y="-outputHeight / 2 + 52">
              {{ compactRows(plan) }}
            </text>
            <template v-for="(item, index) in outputTimes" :key="item.label">
              <text class="plan-output__label" :x="-outputWidth / 2 + 15" :y="-outputHeight / 2 + 80 + index * 23">
                {{ item.label }}
              </text>
              <text
                class="plan-output__time"
                :x="outputWidth / 2 - 15"
                :y="-outputHeight / 2 + 80 + index * 23"
                text-anchor="end"
              >
                {{ item.value }}
              </text>
            </template>
          </template>
        </g>
      </g>
    </svg>
  </div>
</template>
