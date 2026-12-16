<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ source: string }>()

// Só a apresentação usa estes tokens. O parser recebe a entrada original, inclusive quando incompleta.
const tokens = computed(() => {
  const parts = props.source.split(/("(?:[^"\\\r\n]|\\.)*"[ \t]*:?)/g)
  return parts.map((text, index) => {
    if (index % 2 === 0) return { text, kind: undefined }
    return { text, kind: text.endsWith(':') ? 'json-key' : 'json-string' }
  })
})
</script>

<template>
  <code><span v-for="(token, index) in tokens" :key="index" :class="token.kind">{{ token.text }}</span></code>
</template>
