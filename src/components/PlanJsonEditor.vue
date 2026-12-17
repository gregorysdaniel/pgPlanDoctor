<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ElButton, ElDropdown, ElDropdownItem, ElDropdownMenu, ElTooltip } from 'element-plus'
import { PhArrowRight, PhCaretDown, PhFileArrowUp, PhInfo, PhWarningCircle } from '@phosphor-icons/vue'
import JsonCode from './JsonCode.vue'
import type { PlanExample } from '../data/planData'
import { useI18n } from '../i18n'

const props = defineProps<{
  error: string | null
  loading?: boolean
  examples: PlanExample[]
}>()

const emit = defineEmits<{
  analyze: []
}>()

const model = defineModel<string>({ required: true })
const sql = defineModel<string>('sql', { required: true })
const { locale, t } = useI18n()
const editor = ref<HTMLTextAreaElement | null>(null)
const sqlPurposeTooltip = ref<InstanceType<typeof ElTooltip> | null>(null)
const scrollTop = ref(0)
const scrollLeft = ref(0)
// Evita criar milhares de elementos para planos grandes. A área de texto continua editável.
const highlightLimit = 65_536
const highlighted = computed(() => model.value.length > 0 && model.value.length <= highlightLimit)
let selectedExample: PlanExample | undefined
const fileInput = ref<HTMLInputElement | null>(null)
const editorError = ref<'required' | 'importError' | null>(null)
const message = computed(() => editorError.value ? t('input.' + editorError.value) : props.error)
const lineCount = computed(() => model.value.split(/\r\n?|\n/).length)
const number = computed(() => new Intl.NumberFormat(locale.value))
function replaceInput(source: string): void {
  editorError.value = null
  model.value = source
  void focusInput()
}

function clearInputs(): void {
  sql.value = ''
  replaceInput('')
}

async function importFile(): Promise<void> {
  const file = fileInput.value?.files?.[0]
  if (!file || !fileInput.value) return
  fileInput.value.value = ''
  const initialValue = model.value
  try {
    const source = await file.text()
    if (editor.value && model.value === initialValue) replaceInput(source)
  } catch {
    editorError.value = 'importError'
  }
}

function synchronizeScroll(): void {
  scrollTop.value = editor.value?.scrollTop ?? 0
  scrollLeft.value = editor.value?.scrollLeft ?? 0
}

function analyze(): void {
  if (props.loading) return
  if (!model.value.trim()) {
    editorError.value = 'required'
    editor.value?.focus()
    return
  }
  editorError.value = null
  emit('analyze')
}

function loadExample(command: string | number | object): void {
  selectedExample = props.examples.find(item => item.id === command)
}

function onExampleMenuVisibilityChange(visible: boolean): void {
  if (visible || !selectedExample) return
  const example = selectedExample
  selectedExample = undefined
  sql.value = example.sql
  replaceInput(example.source)
}

async function focusInput(): Promise<void> {
  await nextTick()
  // Aguarda a liberação do foco pelo menu antes de focalizar o campo.
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  if (!editor.value) return
  editor.value.setSelectionRange(0, 0)
  editor.value.focus()
  editor.value.scrollTop = 0
  editor.value.scrollLeft = 0
  synchronizeScroll()
}

watch(model, synchronizeScroll, { flush: 'post' })
watch(message, (error) => {
  if (error) editor.value?.focus({ preventScroll: true })
}, { flush: 'post' })
</script>

<template>
  <section class="plan-editor" aria-labelledby="plan-editor-title">
    <header class="plan-editor__header">
      <h2 id="plan-editor-title">{{ t('input.editorLabel') }}</h2>
      <div class="plan-editor__tools">
        <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="importFile" />
        <button type="button" class="plan-import" :title="t('input.import')" :aria-label="t('input.import')" @click="fileInput?.click()">
          <PhFileArrowUp :size="17" aria-hidden="true" />
          <span>{{ t('input.importLabel') }}</span>
        </button>
        <ElDropdown
          trigger="click"
          placement="bottom-end"
          popper-class="plan-example-popper"
          @command="loadExample"
          @visible-change="onExampleMenuVisibilityChange"
        >
          <button class="plan-example-button" type="button" aria-haspopup="menu">
            {{ t('input.examples') }}
            <PhCaretDown :size="14" weight="bold" aria-hidden="true" />
          </button>
          <template #dropdown>
            <ElDropdownMenu class="plan-example-menu">
              <ElDropdownItem v-for="example in examples" :key="example.id" :command="example.id">
                {{ example.title }}
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </div>
    </header>

    <div
      class="code-editor"
      :class="{ 'code-editor--empty': !model, 'code-editor--invalid': message }"
      :style="{ '--editor-lines': lineCount }"
    >
      <div v-if="model" class="code-editor__gutter" aria-hidden="true">
        <div :style="{ transform: `translateY(-${scrollTop}px)` }">
          <span v-for="line in lineCount" :key="line">{{ number.format(line) }}</span>
        </div>
      </div>
      <div v-if="highlighted" class="code-editor__mirror" aria-hidden="true">
        <pre :style="{ transform: `translate(${-scrollLeft}px, ${-scrollTop}px)` }"><JsonCode :source="model" /></pre>
      </div>
      <textarea
        ref="editor"
        v-model="model"
        class="code-editor__textarea"
        aria-labelledby="plan-editor-title"
        :aria-invalid="Boolean(message)"
        autocapitalize="off"
        autocorrect="off"
        :aria-describedby="message ? 'plan-input-error' : undefined"
        :placeholder="t('input.placeholder')"
        aria-keyshortcuts="Control+Enter Meta+Enter"
        spellcheck="false"
        wrap="off"
        @input="editorError = null"
        @keydown.ctrl.enter.prevent="analyze"
        @keydown.meta.enter.prevent="analyze"
        @scroll="synchronizeScroll"
      ></textarea>
    </div>

    <p v-if="message" id="plan-input-error" class="parse-error" role="alert">
      <PhWarningCircle :size="18" weight="bold" aria-hidden="true" />
      <span>{{ message }}</span>
    </p>
  </section>

  <section class="plan-editor plan-editor__sql" aria-labelledby="original-sql-label">
    <header class="plan-editor__sql-heading">
      <label id="original-sql-label" for="original-sql">{{ t('input.sqlLabel') }}</label>
      <ElTooltip
        ref="sqlPurposeTooltip"
        :content="t('input.originalSqlPurpose')"
        :trigger="['hover', 'focus']"
        :teleported="false"
        placement="top"
        effect="light"
      >
        <button
          type="button"
          class="plan-editor__sql-help"
          :aria-label="t('input.originalSqlHelp')"
          @keydown.esc.stop="sqlPurposeTooltip?.onClose()"
        >
          <PhInfo :size="16" aria-hidden="true" />
        </button>
      </ElTooltip>
    </header>
    <textarea
      id="original-sql"
      v-model="sql"
      rows="3"
      :placeholder="t('input.originalSqlHint')"
      aria-keyshortcuts="Control+Enter Meta+Enter"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
      wrap="off"
      @keydown.ctrl.enter.prevent="analyze"
      @keydown.meta.enter.prevent="analyze"
    ></textarea>
  </section>

  <div class="plan-editor__actions">
    <button v-if="model || sql" type="button" @click="clearInputs">{{ t('input.clear') }}</button>
    <ElButton class="plan-analyze" :loading="loading" @click="analyze">
      {{ t('input.analyze') }}
      <PhArrowRight v-if="!loading" :size="15" aria-hidden="true" />
    </ElButton>
  </div>
</template>
