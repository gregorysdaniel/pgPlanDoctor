<script setup lang="ts">
import pgPlanDoctorLogo from '../pg-plan-doctor-logo.png'
import { useI18n } from '../i18n'
import LanguageSwitcher from './LanguageSwitcher.vue'
import ThemeSwitcher from './ThemeSwitcher.vue'

const { t } = useI18n()
</script>

<template>
  <header class="app-header">
    <div class="app-header__inner">
      <RouterLink class="brand" :to="{ name: 'input' }" aria-label="pgPlanDoctor">
        <img :src="pgPlanDoctorLogo" width="28" height="28" alt="" />
        <span>pgPlanDoctor</span>
      </RouterLink>
      <nav class="app-header__nav" :aria-label="t('nav.aria')">
        <slot name="nav" />
      </nav>
      <div class="app-header__actions">
        <LanguageSwitcher />
        <ThemeSwitcher />
      </div>
    </div>
  </header>
</template>
