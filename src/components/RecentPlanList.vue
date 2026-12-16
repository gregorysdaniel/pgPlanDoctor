<script setup lang="ts">
import { PhCaretRight } from '@phosphor-icons/vue'
import { computed } from 'vue'
import { formatRecentPlanTitle, type RecentPlan } from '../composables/useRecentPlans'
import { useI18n } from '../i18n'

defineProps<{
  plans: readonly RecentPlan[]
}>()

defineEmits<{ open: [plan: RecentPlan] }>()
const { locale, t } = useI18n()

function formatAnalyzedAt(value: string): string {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  const time = new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' }).format(date)

  if (isSameCalendarDay(date, today)) return t('input.today', { time })
  if (isSameCalendarDay(date, yesterday)) return t('input.yesterday', { time })

  const formattedDate = new Intl.DateTimeFormat(locale.value, {
    day: 'numeric', month: 'short',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  }).format(date)
  return `${formattedDate}, ${time}`
}

function isSameCalendarDay(first: Date, second: Date): boolean {
  return first.getFullYear() === second.getFullYear()
    && first.getMonth() === second.getMonth()
    && first.getDate() === second.getDate()
}

const number = computed(() => new Intl.NumberFormat(locale.value))
</script>

<template>
  <section class="input-recents" aria-labelledby="recent-plans-title">
    <h2 id="recent-plans-title">{{ t('input.recentTitle') }}</h2>
    <ul id="recent-plan-items" class="input-recents__list">
      <li v-for="plan in plans" :key="plan.id">
        <button type="button" :title="t('input.openRecentPlan', { title: formatRecentPlanTitle(plan) })" @click="$emit('open', plan)">
          <strong>{{ formatRecentPlanTitle(plan) }}</strong>
          <span>{{ t(plan.nodeCount === 1 ? 'input.operator.one' : 'input.operator.other', { count: number.format(plan.nodeCount) }) }}</span>
          <span :class="{ 'recent-attention': plan.attentionCount }">
            {{ t(plan.attentionCount === 1 ? 'input.attention.one' : 'input.attention.other', { count: number.format(plan.attentionCount) }) }}
          </span>
          <time :datetime="plan.analyzedAt">{{ formatAnalyzedAt(plan.analyzedAt) }}</time>
          <PhCaretRight :size="15" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </section>
</template>
