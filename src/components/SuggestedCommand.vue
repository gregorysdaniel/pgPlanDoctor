<script setup lang="ts">
import { PhCheck, PhCopy } from '@phosphor-icons/vue'
import { useClipboard } from '../composables/useClipboard'
import { useI18n } from '../i18n'

defineProps<{ sql: string }>()

const { t } = useI18n()
const { copyStatus, copy } = useClipboard()
</script>

<template>
  <div class="suggested-command">
    <pre tabindex="0" :aria-label="t('analysis.suggestedCommand')"><code>{{ sql }}</code></pre>
    <button type="button" class="copy-sql" :aria-label="t('input.copy')" :title="t('input.copy')" @click="copy(sql)">
      <PhCheck v-if="copyStatus === 'copied'" :size="18" aria-hidden="true" />
      <PhCopy v-else :size="18" aria-hidden="true" />
    </button>
  </div>
  <span class="suggested-command__status" role="status">{{ copyStatus ? t('input.' + copyStatus) : '' }}</span>
</template>
