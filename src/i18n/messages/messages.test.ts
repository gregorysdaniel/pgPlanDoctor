import { expect, it } from 'vitest'
import * as common from './common'
import * as heuristics from './heuristics'
import * as learning from './learning'
import * as planAnalysis from './planAnalysis'
import * as planInput from './planInput'
import * as planTree from './planTree'
import * as projectInfo from './projectInfo'

const modules = Object.entries({
  common,
  heuristics,
  learning,
  planAnalysis,
  planInput,
  planTree,
  projectInfo,
})

function parameters(message: string): string[] {
  return [...new Set(message.match(/\{\w+\}/g))].sort()
}

// O compilador já exige as mesmas chaves nos dois idiomas.
it.each(modules)('as mensagens de %s usam os mesmos parâmetros nos dois idiomas', (_name, { ptBR, en }) => {
  const translations: Record<string, string> = en
  const mismatched = Object.entries(ptBR)
    .filter(([key, message]) => `${parameters(message)}` !== `${parameters(translations[key])}`)
    .map(([key]) => key)

  expect(mismatched).toEqual([])
})

it('não repete chaves entre módulos, porque uma mensagem substituiria a outra', () => {
  const keys = modules.flatMap(([, { ptBR }]) => Object.keys(ptBR))
  const repeated = keys.filter((key, index) => keys.indexOf(key) !== index)

  expect(repeated).toEqual([])
})
