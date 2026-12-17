import { ref } from 'vue'
import type { ExplainPlan } from '../domain/plan'

interface LoadedAnalysis {
  plan: ExplainPlan
  originalJson: string
  originalSql: string | null
}

const explainInput = ref('')
const sqlInput = ref('')
const loadedAnalysis = ref<LoadedAnalysis | null>(null)
const parseError = ref<string | null>(null)

export function usePlanSession() {
  return {
    explainInput,
    sqlInput,
    loadedAnalysis,
    parseError,
  }
}
