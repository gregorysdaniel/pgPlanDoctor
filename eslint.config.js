import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import vue from 'eslint-plugin-vue'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import ts from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist/']),
  js.configs.recommended,
  ts.configs.recommended,
  vue.configs['flat/recommended'],
  {
    files: ['src/**/*.{ts,vue}'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
  {
    files: ['src/components/Glossary.vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
  {
    // O HTML destas páginas vem dos textos do projeto, nunca do plano informado.
    files: ['src/components/LearningArticle.vue', 'src/components/ProjectInfo.vue'],
    rules: { 'vue/no-v-html': 'off' },
  },
  // Desativa as regras de aparência, que ficam com o Prettier.
  prettier,
])
