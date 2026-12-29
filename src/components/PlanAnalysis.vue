<script setup lang="ts">
import { PhArrowLeft, PhBracketsCurly, PhCaretDown, PhCaretRight, PhCode, PhSidebarSimple, PhX } from '@phosphor-icons/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { ElDialog, ElLink, ElPopover } from 'element-plus'
import PlanTree from './PlanTree.vue'
import SuggestedCommand from './SuggestedCommand.vue'
import { evaluatePlan, type HeuristicTip } from '../domain/heuristics'
import { accumulatedTime, numberNodes, timeShare, type ExplainPlan, type PlanNode } from '../domain/plan'
import { useI18n } from '../i18n'

const props = defineProps<{
  plan: ExplainPlan
  originalJson: string
  originalSql: string | null
}>()

const { locale, t } = useI18n()
const integerFormatter = computed(() => new Intl.NumberFormat(locale.value))
const decimalFormatter = computed(
  () => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }),
)

const originalSource = ref<'json' | 'sql'>('json')
const originalSourceVisible = ref(false)
const tree = ref<InstanceType<typeof PlanTree> | null>(null)
const toolsOpen = ref(true)
const tools = ref<HTMLElement | null>(null)
const openToolsButton = ref<HTMLButtonElement | null>(null)
const closeToolsButton = ref<HTMLButtonElement | null>(null)
const back = ref<HTMLButtonElement | null>(null)

const root = computed(() => props.plan.root)
const nodeNumbers = computed(() => numberNodes(root.value))
const tips = computed(() => evaluatePlan(root.value))
const attentionCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const tip of tips.value) counts.set(tip.node.id, (counts.get(tip.node.id) ?? 0) + 1)
  return counts
})
// Os nós com maior tempo acumulado abrem a lista; os não executados ficam no fim.
const tipGroups = computed(() => {
  const groups = new Map<string, { node: PlanNode; tips: HeuristicTip[] }>()
  for (const tip of tips.value) {
    const group = groups.get(tip.node.id)
    if (group) group.tips.push(tip)
    else groups.set(tip.node.id, { node: tip.node, tips: [tip] })
  }
  return [...groups.values()].sort(
    (first, second) => accumulatedTime(second.node) - accumulatedTime(first.node),
  )
})
const selectedNode = ref<PlanNode | null>(root.value)
const detailOpen = ref(false)
const expandedTipId = ref<string | null>(null)
const detail = computed(() => {
  if (!detailOpen.value) return null
  return tipGroups.value.find((group) => group.node.id === selectedNode.value?.id) ?? null
})

watch(
  root,
  (plan) => {
    selectedNode.value = plan
    detailOpen.value = false
    expandedTipId.value = null
  },
)

function formatInteger(value: number): string {
  return integerFormatter.value.format(value)
}

function formatTimeShare(node: PlanNode): string {
  if (node.metrics.loops === 0) return t('analysis.notRun')
  return `${decimalFormatter.value.format(timeShare(node, root.value) * 100)}%`
}

function nodeLabel(node: PlanNode): string {
  const target = node.relation ?? node.indexName
  return target ? `${node.type} · ${target}` : node.type
}

function groupAccessibleLabel(node: PlanNode, nodeTips: HeuristicTip[]): string {
  return [
    `#${nodeNumbers.value.get(node.id)} ${nodeLabel(node)}`,
    formatTimeShare(node),
    ...nodeTips.map((tip) => `${tip.shortTitle} ${tip.metric}`),
  ].join(', ')
}

function openOriginalSource(source: 'json' | 'sql'): void {
  originalSource.value = source
  originalSourceVisible.value = true
}

function selectNode(node: PlanNode): void {
  if (detailOpen.value && selectedNode.value?.id === node.id) return
  selectedNode.value = node
  detailOpen.value = attentionCounts.value.has(node.id)
  expandedTipId.value = null
  if (detailOpen.value) toolsOpen.value = true
}

function clearSelection(): void {
  selectedNode.value = null
  detailOpen.value = false
  expandedTipId.value = null
}

function toggleTip(tip: HeuristicTip): void {
  expandedTipId.value = expandedTipId.value === tip.id ? null : tip.id
}

watch([detail, expandedTipId], () => {
  if (tools.value) tools.value.scrollTop = 0
}, { flush: 'post' })

async function openFromList(node: PlanNode, tip?: HeuristicTip): Promise<void> {
  selectedNode.value = node
  detailOpen.value = true
  expandedTipId.value = tip?.id ?? null
  tree.value?.focusNode(node.id)
  await nextTick()
  back.value?.focus({ preventScroll: true })
}

async function returnToList(): Promise<void> {
  const index = tipGroups.value.findIndex((group) => group.node.id === selectedNode.value?.id)
  detailOpen.value = false
  expandedTipId.value = null
  await nextTick()
  tools.value?.querySelectorAll<HTMLButtonElement>('.analysis-node-list button')[index]?.focus()
}

async function setToolsOpen(open: boolean): Promise<void> {
  toolsOpen.value = open
  await nextTick()
  const target = open ? closeToolsButton.value : openToolsButton.value
  target?.focus({ preventScroll: true })
}
</script>

<template>
  <main class="analysis-screen">
    <div class="analysis-workspace" :class="{ 'analysis-workspace--tools-collapsed': !toolsOpen }">
      <button
        v-if="!toolsOpen"
        ref="openToolsButton"
        class="analysis-tools-toggle"
        type="button"
        :aria-expanded="toolsOpen"
        aria-controls="analysis-tools-panel"
        :aria-label="t('analysis.showTools')"
        :title="t('analysis.showTools')"
        @click="setToolsOpen(true)"
      >
        <PhSidebarSimple :size="18" aria-hidden="true" />
      </button>

      <aside
        v-show="toolsOpen"
        id="analysis-tools-panel"
        ref="tools"
        class="analysis-tools"
        :aria-label="detail ? t('analysis.nodeDetailTitle') : t('analysis.toolsTitle')"
      >
        <header class="analysis-tools__header">
          <button
            v-if="detail"
            ref="back"
            class="analysis-tools__back"
            type="button"
            @click="returnToList"
          >
            <PhArrowLeft :size="16" weight="bold" aria-hidden="true" />
            {{ t('analysis.backToTips') }}
          </button>
          <div v-else class="analysis-tools__title-row">
            <h2>{{ t('analysis.toolsTitle') }}</h2>
            <span class="analysis-tips__count">{{ formatInteger(tips.length) }}</span>
          </div>
          <button
            ref="closeToolsButton"
            class="analysis-tools__close"
            type="button"
            :aria-label="t('analysis.hideTools')"
            :title="t('analysis.hideTools')"
            @click="setToolsOpen(false)"
          >
            <PhX :size="16" weight="bold" aria-hidden="true" />
          </button>
        </header>

        <section v-if="!detail" class="analysis-tips" :aria-label="t('analysis.tipsTitle')">
          <p v-if="tips.length === 0" class="analysis-tips__empty">{{ t('analysis.noTips') }}</p>
          <ol v-else class="analysis-node-list">
            <li v-for="group in tipGroups" :key="group.node.id">
              <button
                type="button"
                :aria-label="groupAccessibleLabel(group.node, group.tips)"
                @click="openFromList(group.node)"
              >
                <span class="analysis-node-row">
                  <span>#{{ nodeNumbers.get(group.node.id) }} <strong>{{ nodeLabel(group.node) }}</strong></span>
                  <span :title="group.node.metrics.loops ? t('tree.relativeTime') : undefined">{{ formatTimeShare(group.node) }}</span>
                </span>
                <!-- O clique na dica já a abre expandida; o nó e o teclado abrem todas recolhidas. -->
                <span
                  v-for="tip in group.tips"
                  :key="tip.id"
                  class="analysis-node-list__tip"
                  :title="tip.title"
                  @click.stop="openFromList(group.node, tip)"
                >
                  <span>{{ tip.shortTitle }}</span>
                  <span class="analysis-tip-metric">{{ tip.metric }}</span>
                </span>
              </button>
            </li>
          </ol>
        </section>

        <section v-if="detail" class="analysis-node-detail" aria-labelledby="analysis-node-title">
          <header class="analysis-node-row analysis-node-detail__header">
            <h2 id="analysis-node-title" aria-live="polite" aria-atomic="true">
              #{{ nodeNumbers.get(detail.node.id) }} <strong>{{ nodeLabel(detail.node) }}</strong>
            </h2>
            <span :title="detail.node.metrics.loops ? t('tree.relativeTime') : undefined">{{ formatTimeShare(detail.node) }}</span>
          </header>

          <article v-for="tip in detail.tips" :key="tip.id" class="analysis-tip">
            <h3>
              <button
                v-if="detail.tips.length > 1"
                type="button"
                :aria-expanded="expandedTipId === tip.id"
                :aria-controls="expandedTipId === tip.id ? `${tip.id}-body` : undefined"
                @click="toggleTip(tip)"
              >
                <component
                  :is="expandedTipId === tip.id ? PhCaretDown : PhCaretRight"
                  :size="13"
                  weight="bold"
                  aria-hidden="true"
                />
                <span>{{ tip.title }}</span>
                <span v-if="expandedTipId !== tip.id" class="analysis-tip-metric">{{ tip.metric }}</span>
              </button>
              <template v-else>{{ tip.title }}</template>
            </h3>

            <div
              v-if="detail.tips.length === 1 || expandedTipId === tip.id"
              :id="`${tip.id}-body`"
              class="analysis-tip__body"
            >
              <dl class="tip-measurements" :aria-label="t('analysis.whatPlanShowed')">
                <div v-for="(item, index) in tip.measurements" :key="item.label">
                  <dt>{{ item.label }}</dt>
                  <dd>
                    <span v-if="tip.rule === 'R06' && index > 0">{{ index === 1 ? '×' : '=' }}</span>
                    {{ item.value }}
                  </dd>
                </div>
              </dl>

              <p v-if="tip.node.metrics.loops === 0" class="analysis-tip__not-run">{{ t('analysis.zeroLoops') }}</p>
              <dl v-else class="analysis-tip-structure">
                <div>
                  <dt>{{ t('analysis.howToRead') }}</dt>
                  <dd>{{ tip.interpretation }}</dd>
                </div>
                <div>
                  <dt>{{ t('analysis.nextStep') }}</dt>
                  <dd>
                    {{ tip.suggestion.prefix }}<ElPopover
                      placement="top"
                      trigger="click"
                      :teleported="false"
                      :width="280"
                    >
                      <template #reference>
                        <button class="technical-term" type="button">
                          {{ tip.suggestion.technicalTerm }}
                        </button>
                      </template>
                      <strong>{{ tip.suggestion.technicalTerm }}</strong>
                      <p>{{ tip.suggestion.explanation }}</p>
                      <RouterLink
                        class="technical-term-glossary-link"
                        :to="{
                          name: 'glossary',
                          hash: `#${tip.suggestion.glossaryId}`,
                        }"
                      >
                        {{ t('glossary.viewTerm') }}
                      </RouterLink>
                    </ElPopover>{{ tip.suggestion.suffix }}
                  </dd>
                </div>
                <div v-if="tip.command">
                  <dt>{{ t('analysis.suggestedCommand') }}</dt>
                  <dd><SuggestedCommand :sql="tip.command" /></dd>
                </div>
                <div>
                  <dt>{{ t('analysis.howToConfirm') }}</dt>
                  <dd>{{ tip.validation }}</dd>
                </div>
              </dl>

              <div class="analysis-tip__links">
                <RouterLink
                  class="heuristic-learning-link"
                  :to="{ name: 'about', hash: '#' + tip.rule }"
                  target="_blank"
                  rel="noopener"
                >
                  {{ t('analysis.rule', { id: tip.rule }) }}
                </RouterLink>
                <ElLink
                  :href="tip.documentation.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  type="primary"
                >
                  {{ tip.documentation.label }}
                </ElLink>
              </div>
            </div>
          </article>

          <footer class="analysis-node-detail__limit">
            <p>{{ t('analysis.heuristicLimit') }}</p>
            <RouterLink
              class="heuristic-learning-link"
              :to="{
                name: 'learning-article',
                params: { slug: 'heuristicas-nao-sao-diagnosticos' },
              }"
            >
              {{ t('analysis.learnHeuristic') }}
            </RouterLink>
          </footer>
        </section>
      </aside>

      <section class="graph-pane" aria-labelledby="graph-title">
        <h1 id="graph-title" class="graph-pane__title">{{ t('analysis.flowTitle') }}</h1>
        <PlanTree
          ref="tree"
          :plan="root"
          :selected-id="selectedNode?.id ?? null"
          :node-numbers="nodeNumbers"
          :attention-counts="attentionCounts"
          :execution-time-ms="plan.executionTimeMs"
          :planning-time-ms="plan.planningTimeMs"
          @select="selectNode"
          @deselect="clearSelection"
        >
          <template #actions>
            <button
              type="button"
              :aria-label="t('actions.viewOriginalJson')"
              :title="t('actions.viewJson')"
              @click="openOriginalSource('json')"
            >
              <PhBracketsCurly :size="18" aria-hidden="true" />
            </button>
            <button
              v-if="originalSql"
              type="button"
              :aria-label="t('actions.viewOriginalSql')"
              :title="t('actions.viewSql')"
              @click="openOriginalSource('sql')"
            >
              <PhCode :size="18" aria-hidden="true" />
            </button>
          </template>
        </PlanTree>
      </section>
    </div>
  </main>

  <ElDialog
    v-model="originalSourceVisible"
    class="original-source-dialog"
    :title="t(originalSource === 'json' ? 'dialog.originalPlan' : 'dialog.originalSql')"
    :teleported="false"
    width="min(860px, calc(100% - 32px))"
  >
    <pre :key="originalSource" tabindex="0"><code>{{ originalSource === 'json' ? originalJson : originalSql }}</code></pre>
  </ElDialog>
</template>
