import { describe, expect, test } from 'vitest'

import { checkUnitLayerGraph, layerFacts } from './api-layer-graph.ts'

const unit = 'modules/mock-exams'
const service = `${unit}/application/LearnerData.ts`
const port = `${unit}/application/ports/AttemptReader.ts`
const adapter = `${unit}/infrastructure/persistence/SqlAttemptReader.ts`
const handler = `${unit}/jobs/DeadlineHandler.ts`
const registry = `${unit}/layers.ts`

const sources = {
  'layers.ts':
    "import * as MockExams from '~backend/modules/mock-exams/layers.js'\nexport const all = [MockExams.adapters, MockExams.services, MockExams.consume]",
  'worker.ts': '',
  'http.ts': '',
  [service]:
    "export class LearnerData extends Context.Service<LearnerData, {}>()('backend/mock-exams/LearnerData') { static readonly layer = Layer.effect(LearnerData, make) }",
  [port]:
    "export class AttemptReader extends Context.Service<AttemptReader, {}>()('backend/mock-exams/AttemptReader') {}",
  [adapter]: 'export const layer = Layer.effect(AttemptReader, AttemptReader.of({}))',
  [handler]: 'export const handle = run',
  [registry]: [
    "import { LearnerData } from './application/LearnerData.js'",
    "import * as SqlAttemptReader from './infrastructure/persistence/SqlAttemptReader.js'",
    "import * as DeadlineHandler from './jobs/DeadlineHandler.js'",
    'export const adapters = SqlAttemptReader.layer',
    'export const services = LearnerData.layer',
    'export const consume = queue.process(DeadlineHandler.handle)',
  ].join('\n'),
}

const problems = (changes: Record<string, string> = {}) => {
  const all = { ...sources, ...changes }

  return checkUnitLayerGraph([service, port, adapter, handler, registry], file =>
    layerFacts(file, new Map(Object.entries(all)).get(file) ?? ''),
  )
}

const without = (line: string) => ({ [registry]: sources[registry].replace(line, 'ignored') })

describe('the layer graph of backend modules', () => {
  test('accepts a module that registers each layer once and implements each port once', () => {
    expect(problems()).toEqual([])
  })

  test.each([
    ['SqlAttemptReader.layer', adapter],
    ['LearnerData.layer', service],
    ['DeadlineHandler.handle', handler],
  ])('reports %s missing from the module registry', (line, file) => {
    expect(problems(without(line))).toContain(`Register ${file} exactly once in ${registry}`)
  })

  test('reports a port without an adapter and one with two', () => {
    const missing = `Expected exactly one adapter for the port ${unit}/AttemptReader`
    const second = `${unit}/infrastructure/persistence/SqlSecondReader.ts`
    const twice = { ...sources, [second]: sources[adapter] }

    expect(problems({ [adapter]: 'export const helper = 1' })).toContain(missing)
    expect(
      checkUnitLayerGraph([port, adapter, second], file =>
        layerFacts(file, new Map(Object.entries(twice)).get(file) ?? ''),
      ),
    ).toContain(missing)
  })

  test('reports a duplicate service key and a group the root does not use', () => {
    expect(problems({ [service]: sources[port] })).toContain(
      `${port} duplicates backend/mock-exams/AttemptReader from ${service}`,
    )
    expect(problems({ [registry]: sources[registry] + '\nexport const queues = 1' })).toContain(
      `${registry} exports unused group queues`,
    )
  })

  test.each([
    ['Context.Service<object>', ''],
    ['Context.Reference<object>', ', { defaultValue: () => ({}) }'],
  ])('reports a key that %s takes from a port', (factory, options) => {
    const http = `${unit}/http/AttemptHandlers.ts`
    const code = `const repository = ${factory}('backend/mock-exams/AttemptReader'${options})`
    const all = new Map(Object.entries({ ...sources, [http]: code }))

    expect(
      checkUnitLayerGraph([port, adapter, http], file => layerFacts(file, all.get(file) ?? '')),
    ).toContain(`${http} duplicates backend/mock-exams/AttemptReader from ${port}`)
  })
})
