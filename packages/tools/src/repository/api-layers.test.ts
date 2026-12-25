import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { layerFacts, layerProblems } from '../oxlint/conventions/rules/api-layer-graph.ts'

const root = fileURLToPath(new URL('../../../backend/src/', import.meta.url))

describe('API dependency graph', () => {
  it('registers each implementation once, connects module groups and pairs ports with adapters', () => {
    expect(layerProblems(root)).toEqual([])
  })

  it('resolves aliased imports and ignores comments and strings', () => {
    const facts = layerFacts(
      'layers.ts',
      [
        'import { Access as Staff } from "./application/AccessService.js"',
        '// Staff.layer',
        "const label = 'Staff.layer'",
        'export const services = Staff.layer',
      ].join('\n'),
    )

    expect(facts.uses).toEqual(['./application/AccessService.js#layer'])
    expect([...facts.groups]).toEqual(['services'])
  })
})
