<script setup lang="ts">
import { computed, ref } from 'vue'
import { PhCaretDown, PhWarningCircle } from '@phosphor-icons/vue'
import type { RecentPlan } from '../composables/useRecentPlans'
import { getPlanExamples } from '../data/planData'
import { useI18n } from '../i18n'
import PlanReference from './PlanReference.vue'
import PlanJsonEditor from './PlanJsonEditor.vue'
import RecentPlanList from './RecentPlanList.vue'

defineProps<{
  error: string | null
  loading?: boolean
  recentPlans: readonly RecentPlan[]
}>()

const emit = defineEmits<{
  analyze: []
  openRecentPlan: [plan: RecentPlan]
}>()

const model = defineModel<string>({ required: true })
const { t } = useI18n()
const planExamples = computed(getPlanExamples)
const showReference = ref(false)
</script>

<template>
  <main class="input-screen">
    <div class="input-workspace">
      <header class="input-workspace__header">
        <h1 id="input-title">{{ t('input.title') }}</h1>
        <button
          type="button"
          class="input-help"
          aria-controls="plan-reference"
          :aria-expanded="showReference"
          @click="showReference = !showReference"
        >
          {{ t('input.howToJson') }}
          <PhCaretDown :size="14" weight="bold" aria-hidden="true" />
        </button>
      </header>

      <PlanReference v-show="showReference" id="plan-reference" />

      <div class="input-execution-warning" role="note">
        <PhWarningCircle :size="17" weight="bold" aria-hidden="true" />
        <p><strong>{{ t('input.warningTitle') }}</strong> {{ t('input.warningText') }}</p>
      </div>

      <PlanJsonEditor
        v-model="model"
        :error="error"
        :loading="loading"
        :examples="planExamples"
        @analyze="emit('analyze')"
      />

      <RecentPlanList v-if="recentPlans.length" :plans="recentPlans" @open="emit('openRecentPlan', $event)" />
    </div>
  </main>
</template>
