<script setup lang="ts">
import { PhCaretRight } from '@phosphor-icons/vue'
import { learningArticles } from '../content/learningContent'
import { useI18n } from '../i18n'

const { t } = useI18n()
</script>

<template>
  <main class="learning-index">
    <header class="learning-index__header">
      <h1>{{ t('learning.title') }}</h1>
      <p>{{ t('learning.lead') }}</p>
    </header>

    <section class="learning-path" :aria-label="t('learning.contents')">
      <ol>
        <li v-for="article in learningArticles" :key="article.slug">
          <RouterLink :to="{ name: 'learning-article', params: { slug: article.slug } }">
            <span class="learning-path__copy">
              <strong>{{ article.title }}</strong>
              <span>{{ article.summary }}</span>
            </span>
            <PhCaretRight class="learning-path__arrow" :size="16" aria-hidden="true" />
          </RouterLink>
        </li>
      </ol>
    </section>
  </main>
</template>
