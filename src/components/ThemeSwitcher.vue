<script setup lang="ts">
import { computed } from 'vue'
import { PhMoon, PhSun } from '@phosphor-icons/vue'
import { useTheme } from '../composables/useTheme'
import { useI18n } from '../i18n'

const { theme, toggleTheme } = useTheme()
const { t } = useI18n()

const label = computed(() => t(theme.value === 'dark' ? 'theme.useLight' : 'theme.useDark'))
</script>

<template>
  <button class="theme-button" type="button" :aria-label="label" :title="label" @click="toggleTheme">
    <PhSun v-if="theme === 'dark'" :size="16" weight="bold" aria-hidden="true" />
    <PhMoon v-else :size="16" weight="bold" aria-hidden="true" />
  </button>
</template>
