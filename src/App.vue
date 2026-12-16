<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import { useI18n } from './i18n'

const route = useRoute()
const { t } = useI18n()

const navigationSection = computed(() => route.meta.section)
const sections = [
  { name: 'input', label: 'nav.analysis' },
  { name: 'learning', label: 'nav.learn' },
  { name: 'glossary', label: 'glossary.title' },
  { name: 'about', label: 'nav.about' },
]
</script>

<template>
  <div class="pg-plan-doctor">
    <AppHeader>
      <template #nav>
        <RouterLink
          v-for="section in sections"
          :key="section.name"
          class="header-nav__link"
          :class="{ 'header-nav__link--active': navigationSection === section.name }"
          :to="{ name: section.name }"
          :aria-current="navigationSection === section.name ? 'page' : undefined"
        >
          {{ t(section.label) }}
        </RouterLink>
      </template>
    </AppHeader>

    <RouterView />
  </div>
</template>
