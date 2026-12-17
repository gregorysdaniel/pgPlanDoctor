<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { PhCheck, PhCopy } from '@phosphor-icons/vue'
import { useI18n } from '../i18n'

const { t } = useI18n()
const sql = ref<HTMLElement | null>(null)
const copyStatus = ref<'copied' | 'copyError' | null>(null)
let timeout: number | undefined

async function copySql(): Promise<void> {
  if (!sql.value) return
  try {
    await navigator.clipboard.writeText(sql.value.textContent ?? '')
    copyStatus.value = 'copied'
  } catch {
    copyStatus.value = 'copyError'
  }
  clearTimeout(timeout)
  timeout = window.setTimeout(() => { copyStatus.value = null }, 3500)
}

onBeforeUnmount(() => clearTimeout(timeout))
</script>

<template>
  <section class="plan-reference" aria-labelledby="plan-reference-title">
    <header class="plan-reference__header">
      <h2 id="plan-reference-title">{{ t('input.howToJson') }}</h2>
      <button type="button" class="copy-sql" :aria-label="t('input.copy')" :title="t('input.copy')" @click="copySql">
        <PhCheck v-if="copyStatus === 'copied'" :size="18" aria-hidden="true" />
        <PhCopy v-else :size="18" aria-hidden="true" />
      </button>
    </header>
    <p>{{ t('input.sqlHint') }}</p>
    <pre ref="sql" class="sql-reference"><code>EXPLAIN (ANALYZE, FORMAT JSON)
SELECT * FROM your_table
WHERE your_column = 42;</code></pre>
    <RouterLink :to="{ name: 'learning-article', params: { slug: 'como-gerar-e-percorrer-um-plano' } }">
      {{ t('input.guide') }}
    </RouterLink>
    <span role="status">{{ copyStatus ? t('input.' + copyStatus) : '' }}</span>
  </section>
</template>
