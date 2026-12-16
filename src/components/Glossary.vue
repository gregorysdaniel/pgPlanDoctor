<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { PhMagnifyingGlass, PhX } from '@phosphor-icons/vue'
import { glossaryTerms } from '../content/glossaryContent'
import { useI18n } from '../i18n'

const { localeCode, t } = useI18n()
const route = useRoute()
const query = ref('')

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase(localeCode.value)
}

const filteredTerms = computed(() => {
  const normalizedQuery = normalize(query.value.trim())
  const collator = new Intl.Collator(localeCode.value)

  return glossaryTerms.value.filter((term) => {
    if (!normalizedQuery) return true

    return normalize([
      term.term,
      term.definition,
      term.detail,
      ...(term.aliases ?? []),
    ].join(' ')).includes(normalizedQuery)
  }).sort((a, b) => collator.compare(a.term, b.term))
})
</script>

<template>
  <main class="glossary-page">
    <div class="glossary-page__shell">
      <header class="glossary-header">
        <div>
          <h1>{{ t('glossary.title') }}</h1>
          <p>{{ t('glossary.lead') }}</p>
        </div>
        <label class="glossary-search">
          <PhMagnifyingGlass :size="19" aria-hidden="true" />
          <input
            v-model="query"
            type="search"
            :aria-label="t('glossary.searchLabel')"
            :placeholder="t('glossary.searchPlaceholder')"
          />
          <button
            v-if="query"
            type="button"
            :aria-label="t('glossary.clearSearch')"
            @click="query = ''"
          >
            <PhX :size="17" weight="bold" aria-hidden="true" />
          </button>
        </label>
      </header>

      <div v-if="filteredTerms.length" class="glossary-list">
        <article
          v-for="term in filteredTerms"
          :id="term.id"
          :key="term.id"
          tabindex="-1"
          :class="{ 'glossary-term--selected': route.hash === '#' + term.id }"
        >
          <h2>{{ term.term }}</h2>
          <div class="glossary-term__copy">
            <p>{{ term.definition }}</p>
            <p class="glossary-term__detail">{{ term.detail }}</p>
            <p v-if="term.aliases?.length" class="glossary-term__aliases">
              <strong>{{ t('glossary.alsoKnownAs') }}</strong>
              {{ term.aliases.join(' · ') }}
            </p>
          </div>
        </article>
      </div>

      <section v-else class="glossary-empty" aria-live="polite">
        <h2>{{ t('glossary.emptyTitle') }}</h2>
        <p>{{ t('glossary.emptyLead') }}</p>
      </section>
    </div>
  </main>
</template>
