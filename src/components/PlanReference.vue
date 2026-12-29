<script setup lang="ts">
import { ref } from 'vue'
import { PhCheck, PhCopy } from '@phosphor-icons/vue'
import { useClipboard } from '../composables/useClipboard'
import { useI18n } from '../i18n'

const { t } = useI18n()
const sql = ref<HTMLElement | null>(null)
const { copyStatus, copy } = useClipboard()

function copySql(): void {
  if (sql.value) void copy(sql.value.textContent ?? '')
}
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
