<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ruleIds } from '../data/rules'
import { benchmarkGithubUrl, feedbackFormUrl } from '../projectLinks'
import { useI18n } from '../i18n'

interface HeuristicValidation {
  id: string
  heuristic: string
  activation: string
  comparison: string
}

interface TechnicalStep {
  title: string
  description: string
}

const { t } = useI18n()
const route = useRoute()

const technicalSteps = computed<TechnicalStep[]>(() => [
  {
    title: t('about.pipeline.parse.title'),
    description: t('about.pipeline.parse.text'),
  },
  {
    title: t('about.pipeline.model.title'),
    description: t('about.pipeline.model.text'),
  },
  {
    title: t('about.pipeline.rules.title'),
    description: t('about.pipeline.rules.text'),
  },
])

const heuristicValidations = computed<HeuristicValidation[]>(() =>
  ruleIds.map((id) => {
    const key = `about.${id.toLowerCase()}`
    return {
      id,
      heuristic: t(`${key}.name`),
      activation: t(`${key}.activation`),
      comparison: t(`${key}.comparison`),
    }
  }),
)
</script>

<template>
  <main class="project-info">
    <article class="project-info__document">
      <header class="project-info__header">
        <h1>{{ t('about.title') }}</h1>
        <p v-html="t('about.intro')"></p>
        <p class="project-info__feedback-prompt">
          {{ t('about.feedbackPrompt') }}
          <a :href="feedbackFormUrl" target="_blank" rel="noopener noreferrer">
            {{ t('about.feedbackLink') }}
          </a>
        </p>
      </header>

      <section id="processing">
        <h2>{{ t('about.howTitle') }}</h2>
        <p>{{ t('about.howText') }}</p>

        <div class="project-info__technical-list">
          <div v-for="step in technicalSteps" :key="step.title">
            <h3>{{ step.title }}</h3>
            <p>{{ step.description }}</p>
          </div>
        </div>

        <p>{{ t('about.attentionText') }}</p>
      </section>

      <section>
        <h2>{{ t('about.validationTitle') }}</h2>
        <p>{{ t('about.validationText') }}</p>

        <div class="validation-table" tabindex="0" :aria-label="t('about.benchmarkAria')">
          <table>
            <thead>
              <tr>
                <th>{{ t('about.rule') }}</th>
                <th>{{ t('about.heuristic') }}</th>
                <th>{{ t('about.activation') }}</th>
                <th>{{ t('about.comparison') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in heuristicValidations"
                :id="item.id"
                :key="item.id"
                :class="{ 'validation-table__selected': route.hash === '#' + item.id }"
              >
                <td>
                  <code>{{ item.id }}</code>
                </td>
                <td>{{ item.heuristic }}</td>
                <td>
                  <strong>{{ t('about.activation') }}</strong>{{ item.activation }}
                </td>
                <td>
                  <strong>{{ t('about.comparison') }}</strong>{{ item.comparison }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p class="project-info__note">
          {{ t('about.protocol') }}
        </p>
        <a class="project-info__external-link" :href="benchmarkGithubUrl" target="_blank" rel="noopener noreferrer">
          {{ t('about.github') }}
        </a>
      </section>

      <section>
        <h2>{{ t('about.limitsTitle') }}</h2>
        <p>{{ t('about.limitsText') }}</p>
        <ul class="project-info__limits">
          <li>{{ t('about.limitHeuristics') }}</li>
          <li>{{ t('about.limitIndexes') }}</li>
          <li>{{ t('about.limitTypes') }}</li>
          <li>{{ t('about.limitCommand') }}</li>
          <li>{{ t('about.limitExecution') }}</li>
          <li>{{ t('about.limitFormat') }}</li>
        </ul>
      </section>
    </article>
  </main>
</template>
