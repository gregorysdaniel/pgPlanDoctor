<script setup lang="ts">
import PlanAnalysis from '../components/PlanAnalysis.vue'
import { usePlanSession } from '../composables/usePlanSession'

const { loadedAnalysis } = usePlanSession()
</script>

<template>
  <PlanAnalysis
    v-if="loadedAnalysis"
    :plan="loadedAnalysis.plan"
    :original-json="loadedAnalysis.originalJson"
    :original-sql="loadedAnalysis.originalSql"
  />
</template>
