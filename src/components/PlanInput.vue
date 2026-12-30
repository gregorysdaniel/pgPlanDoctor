<script setup lang="ts">
import { computed } from 'vue'
import { PhWarningCircle } from '@phosphor-icons/vue'
import type { RecentPlan } from '../composables/useRecentPlans'
import { getPlanExamples } from '../data/planData'
import { useI18n } from '../i18n'
import PlanReference from './PlanReference.vue'
import PlanJsonEditor from './PlanJsonEditor.vue'
import RecentPlanList from './RecentPlanList.vue'

defineProps<{
  error: string | null
  loading?: boolean
}>()

const emit = defineEmits<{
  analyze: []
  openRecentPlan: [plan: RecentPlan]
}>()

const model = defineModel<string>({ required: true })
const sql = defineModel<string>('sql', { required: true })
const { t } = useI18n()
const planExamples = computed(getPlanExamples)
</script>

<template>
  <main class="input-screen">
    <div class="input-workspace">
      <div class="input-intro">
        <h1>{{ t('input.title') }}</h1>
        <p class="input-intro__description">{{ t('input.description') }}</p>
        <PlanReference />
        <p class="input-intro__privacy">{{ t('input.localDetail') }}</p>
        <div class="input-execution-warning" role="note">
          <PhWarningCircle :size="17" weight="bold" aria-hidden="true" />
          <p>
            <strong>{{ t('input.warningTitle') }}</strong> {{ t('input.warningText') }}
          </p>
        </div>
      </div>

      <div class="input-workspace__main">
        <PlanJsonEditor
          v-model="model"
          v-model:sql="sql"
          :error="error"
          :loading="loading"
          :examples="planExamples"
          @analyze="emit('analyze')"
        />

        <RecentPlanList @open="emit('openRecentPlan', $event)" />
      </div>
    </div>
  </main>
</template>
