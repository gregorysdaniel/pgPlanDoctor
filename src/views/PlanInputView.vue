<script setup lang="ts">
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import PlanInput from '../components/PlanInput.vue'
import type { RecentPlan } from '../composables/useRecentPlans'
import { useRecentPlans } from '../composables/useRecentPlans'
import { usePlanSession } from '../composables/usePlanSession'
import { parseExplainJson, PlanParseError } from '../domain/planParser'
import { useI18n } from '../i18n'

const router = useRouter()
const { explainInput, sqlInput, loadedAnalysis, parseError } = usePlanSession()
const { addRecentPlan } = useRecentPlans()
const { t } = useI18n()

watch(explainInput, () => { parseError.value = null }, { flush: 'sync' })

async function analyzePlan(): Promise<void> {
  const originalJson = explainInput.value
  if (!originalJson.trim()) return

  try {
    const plan = parseExplainJson(originalJson)
    loadedAnalysis.value = {
      plan,
      originalJson,
      originalSql: sqlInput.value.trim() ? sqlInput.value : null,
    }
    parseError.value = null
    addRecentPlan(originalJson, plan.root)
    await router.push({ name: 'analysis' })
  } catch (error) {
    parseError.value =
      error instanceof PlanParseError
        ? error.message
        : t('input.loadError')
  }
}

async function openRecentPlan(recentPlan: RecentPlan): Promise<void> {
  const originalJson = recentPlan.source
  const current = loadedAnalysis.value
  const originalSql = current?.originalJson.trim() === originalJson ? current.originalSql : null

  try {
    explainInput.value = originalJson
    sqlInput.value = originalSql ?? ''
    const plan = parseExplainJson(originalJson)
    loadedAnalysis.value = { plan, originalJson, originalSql }
    parseError.value = null
    await router.push({ name: 'analysis' })
  } catch (error) {
    parseError.value =
      error instanceof PlanParseError
        ? error.message
        : t('input.loadError')
  }
}
</script>

<template>
  <PlanInput
    v-model="explainInput"
    v-model:sql="sqlInput"
    :error="parseError"
    @analyze="analyzePlan"
    @open-recent-plan="openRecentPlan"
  />
</template>
