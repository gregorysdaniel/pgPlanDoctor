<script setup lang="ts">
import { PhArrowLeft, PhBracketsCurly, PhCaretRight, PhCode, PhPlus, PhSidebarSimple } from '@phosphor-icons/vue'
import { computed, nextTick, ref, watch } from 'vue'
import { ElButton, ElDialog, ElLink, ElPopover } from 'element-plus'
import { useRouter } from 'vue-router'
import PlanTree from './PlanTree.vue'
import { evaluatePlan, type HeuristicTip } from '../domain/heuristics'
import type { ExplainPlan, PlanNode } from '../domain/plan'
import { useI18n } from '../i18n'

const props = defineProps<{
  plan: ExplainPlan
  originalJson: string
  originalSql: string | null
}>()

const router = useRouter()
const { locale, t } = useI18n()
const integerFormatter = computed(() => new Intl.NumberFormat(locale.value))

const originalSource = ref<'json' | 'sql'>('json')
const originalSourceVisible = ref(false)
const tree = ref<InstanceType<typeof PlanTree> | null>(null)
const toolsOpen = ref(true)
const tools = ref<HTMLElement | null>(null)
const showTools = ref<HTMLButtonElement | null>(null)
const hideTools = ref<HTMLButtonElement | null>(null)
const back = ref<HTMLButtonElement | null>(null)

const root = computed(() => props.plan.root)
const tips = computed(() => evaluatePlan(root.value))
const attentionCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const tip of tips.value) counts.set(tip.node.id, (counts.get(tip.node.id) ?? 0) + 1)
  return counts
})
const selectedNode = ref<PlanNode>(root.value)
const selectedTipId = ref<string | null>(null)
const selectedNodeTips = computed(
  () => tips.value.filter((tip) => tip.node.id === selectedNode.value.id),
)
const selectedTip = computed(
  () => tips.value.find((tip) => tip.id === selectedTipId.value) ?? null,
)

watch(
  root,
  (plan) => {
    selectedNode.value = plan
    selectedTipId.value = null
  },
)

function formatInteger(value: number): string {
  return integerFormatter.value.format(value)
}

function tipNodeLabel(tip: HeuristicTip): string {
  return tip.node.relation ? `${tip.node.type} · ${tip.node.relation}` : tip.node.type
}

function openOriginalSource(source: 'json' | 'sql'): void {
  originalSource.value = source
  originalSourceVisible.value = true
}

function selectNode(node: PlanNode): void {
  const shouldOpenTools = selectedNode.value.id !== node.id || selectedTipId.value === null
  selectedNode.value = node
  if (!selectedNodeTips.value.some((tip) => tip.id === selectedTipId.value)) {
    selectedTipId.value = selectedNodeTips.value[0]?.id ?? null
  }
  if (shouldOpenTools && selectedNodeTips.value.length > 0) toolsOpen.value = true
}

watch(selectedTipId, () => {
  if (tools.value) tools.value.scrollTop = 0
})

async function selectTip(tip: HeuristicTip): Promise<void> {
  selectedNode.value = tip.node
  selectedTipId.value = tip.id
  tree.value?.focusNode(tip.node.id)
  await nextTick()
  back.value?.focus({ preventScroll: true })
}

async function returnToList(): Promise<void> {
  const index = tips.value.findIndex(tip => tip.id === selectedTipId.value)
  selectedTipId.value = null
  await nextTick()
  tools.value?.querySelectorAll<HTMLButtonElement>('.analysis-tip-list button')[index]?.focus()
}

async function toggleTools(): Promise<void> {
  toolsOpen.value = !toolsOpen.value
  await nextTick()
  const target = toolsOpen.value ? hideTools.value : showTools.value
  target?.focus({ preventScroll: true })
}
</script>

<template>
  <main class="analysis-screen">
    <div class="analysis-workspace" :class="{ 'analysis-workspace--tools-collapsed': !toolsOpen }">
      <section class="graph-pane" aria-labelledby="graph-title">
        <PlanTree
          ref="tree"
          :plan="root"
          :selected-id="selectedNode.id"
          :attention-counts="attentionCounts"
          :execution-time-ms="plan.executionTimeMs"
          :planning-time-ms="plan.planningTimeMs"
          @select="selectNode"
        >
          <template #heading>
            <button
              v-if="!toolsOpen"
              ref="showTools"
              class="analysis-tools-toggle"
              type="button"
              :aria-label="t('analysis.showTools')"
              :title="t('analysis.showTools')"
              @click="toggleTools"
            >
              <PhSidebarSimple :size="18" aria-hidden="true" />
              {{ formatInteger(tips.length) }}
            </button>
            <h1 id="graph-title">{{ t('analysis.flowTitle') }}</h1>
          </template>
          <template #actions>
            <div class="graph-pane__actions">
              <ElButton
                :aria-label="t('actions.viewOriginalJson')"
                :title="t('actions.viewOriginalJson')"
                @click="openOriginalSource('json')"
              >
                <PhBracketsCurly :size="16" weight="bold" aria-hidden="true" />
                <span>{{ t('actions.viewJson') }}</span>
              </ElButton>
              <ElButton
                v-if="originalSql"
                class="graph-pane__view-sql"
                :aria-label="t('actions.viewOriginalSql')"
                :title="t('actions.viewOriginalSql')"
                @click="openOriginalSource('sql')"
              >
                <PhCode :size="16" weight="bold" aria-hidden="true" />
                <span>{{ t('actions.viewSql') }}</span>
              </ElButton>
              <ElButton
                class="graph-pane__new-plan"
                :aria-label="t('actions.analyzeAnotherPlan')"
                :title="t('actions.analyzeAnotherPlan')"
                @click="router.push({ name: 'input' })"
              >
                <PhPlus :size="16" weight="bold" aria-hidden="true" />
                <span>{{ t('actions.newPlan') }}</span>
              </ElButton>
            </div>
          </template>
        </PlanTree>
      </section>

      <aside
        v-if="toolsOpen"
        ref="tools"
        class="analysis-tools"
        :aria-label="selectedTip ? t('analysis.tipDetailTitle') : t('analysis.toolsTitle')"
      >
        <header class="analysis-tools__header">
          <button
            v-if="selectedTip"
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
            ref="hideTools"
            class="analysis-tools__close"
            type="button"
            :aria-label="t('analysis.hideTools')"
            :title="t('analysis.hideTools')"
            @click="toggleTools"
          >
            <PhSidebarSimple :size="18" aria-hidden="true" />
          </button>
        </header>

        <section v-if="!selectedTip" class="analysis-tips" :aria-label="t('analysis.tipsTitle')">
          <p v-if="tips.length === 0" class="analysis-tips__empty">{{ t('analysis.noTips') }}</p>
          <ol v-else class="analysis-tip-list">
            <li v-for="tip in tips" :key="tip.id">
              <button
                type="button"
                @click="selectTip(tip)"
              >
                <span class="analysis-tip-list__heading">
                  <strong>{{ tip.title }}</strong>
                  <PhCaretRight :size="15" aria-hidden="true" />
                </span>
                <span class="analysis-tip-list__node">{{ tipNodeLabel(tip) }}</span>
                <span class="analysis-tip-list__signal">
                  <span class="rule-label">{{ tip.rule }}</span>
                  <span class="analysis-tip-list__metric">{{ tip.metric }}</span>
                </span>
                <span class="analysis-tip-list__evidence">{{ tip.evidence }}</span>
              </button>
            </li>
          </ol>
        </section>

        <section v-if="selectedTip" class="analysis-tip-detail" aria-labelledby="analysis-tip-title">
          <header class="analysis-tip-detail__heading">
            <span class="rule-label">{{ selectedTip.rule }}</span>
            <h2 id="analysis-tip-title" aria-live="polite" aria-atomic="true">{{ selectedTip.title }}</h2>
            <p class="analysis-tip-detail__node">{{ tipNodeLabel(selectedTip) }}</p>
          </header>

          <dl class="tip-measurements" :aria-label="t('analysis.whatPlanShowed')">
            <div v-for="(item, index) in selectedTip.measurements" :key="item.label">
              <dt>{{ item.label }}</dt>
              <dd>
                <span v-if="selectedTip.rule === 'R06' && index > 0">{{ index === 1 ? '×' : '=' }}</span>
                {{ item.value }}
              </dd>
            </div>
          </dl>

          <nav
            v-if="selectedNodeTips.length > 1"
            class="analysis-node-tips"
            :aria-label="t('analysis.nodeTipsTitle')"
          >
            <div class="analysis-node-tips__heading">
              <h3>{{ t('analysis.nodeTipsTitle') }}</h3>
              <span class="analysis-tips__count">{{ formatInteger(selectedNodeTips.length) }}</span>
            </div>
            <ol>
              <li v-for="tip in selectedNodeTips" :key="tip.id">
                <button
                  type="button"
                  :aria-pressed="selectedTipId === tip.id"
                  @click="selectedTipId = tip.id"
                >
                  <span>{{ tip.rule }} · {{ tip.title }}</span>
                  <span class="analysis-node-tips__metric">{{ tip.metric }}</span>
                </button>
              </li>
            </ol>
          </nav>

          <p v-if="selectedTip.node.metrics.loops === 0" class="heuristic-limit">{{ t('analysis.zeroLoops') }}</p>
          <dl v-else class="analysis-tip-structure">
            <div>
              <dt>{{ t('analysis.howToRead') }}</dt>
              <dd>{{ selectedTip.interpretation }}</dd>
            </div>
            <div>
              <dt>{{ t('analysis.nextStep') }}</dt>
              <dd>
                {{ selectedTip.suggestion.prefix }}<ElPopover
                  placement="top"
                  trigger="click"
                  :teleported="false"
                  :width="280"
                >
                  <template #reference>
                    <button class="technical-term" type="button">
                      {{ selectedTip.suggestion.technicalTerm }}
                    </button>
                  </template>
                  <strong>{{ selectedTip.suggestion.technicalTerm }}</strong>
                  <p>{{ selectedTip.suggestion.explanation }}</p>
                  <RouterLink
                    class="technical-term-glossary-link"
                    :to="{
                      name: 'glossary',
                      hash: `#${selectedTip.suggestion.glossaryId}`,
                    }"
                  >
                    {{ t('glossary.viewTerm') }}
                  </RouterLink>
                </ElPopover>{{ selectedTip.suggestion.suffix }}
              </dd>
            </div>
            <div>
              <dt>{{ t('analysis.howToConfirm') }}</dt>
              <dd>{{ selectedTip.validation }}</dd>
            </div>
          </dl>

          <p class="heuristic-limit">{{ t('analysis.heuristicLimit') }}</p>
          <div class="analysis-tip-detail__links">
            <RouterLink
              class="heuristic-learning-link"
              :to="{ name: 'about', hash: '#' + selectedTip.rule }"
              target="_blank"
              rel="noopener"
            >
              {{ t('analysis.rule', { id: selectedTip.rule }) }}
            </RouterLink>
            <RouterLink
              class="heuristic-learning-link"
              :to="{
                name: 'learning-article',
                params: { slug: 'heuristicas-nao-sao-diagnosticos' },
              }"
            >
              {{ t('analysis.learnHeuristic') }}
            </RouterLink>
            <ElLink
              :href="selectedTip.documentation.url"
              target="_blank"
              rel="noopener noreferrer"
              type="primary"
            >
              {{ selectedTip.documentation.label }}
            </ElLink>
          </div>
        </section>
      </aside>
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
