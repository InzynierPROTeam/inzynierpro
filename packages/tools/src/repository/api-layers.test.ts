import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import {
  checkLayerGraph,
  layerFacts,
  layerProblems,
} from '../oxlint/conventions/rules/api-layer-graph.ts'

const root = fileURLToPath(new URL('../../../../apps/api/src/', import.meta.url))

describe('API dependency graph', () => {
  it('registers each implementation once, connects module groups and pairs ports with adapters', () => {
    expect(layerProblems(root)).toEqual([])
  })

  it('reports duplicate registrations, unused groups, duplicate service keys and missing adapters', () => {
    const registry = 'modules/staff/layers.ts'
    const service = 'modules/staff/application/access.service.ts'
    const port = 'modules/staff/application/staff.repository.ts'

    const sources = new Map([
      [
        registry,
        "import {Access} from './application/access.service.js'; export const services = Layer.merge(Access.layer, Access.layer)",
      ],
      [
        service,
        "export class Access extends Context.Service<Access, {}>()('api/modules/staff/Access') { static readonly layer = Layer.effect(Access, make) }",
      ],
      [
        port,
        "export class StaffRepository extends Context.Service<StaffRepository, {}>()('api/modules/staff/Access') {}",
      ],
    ])

    const problems = checkLayerGraph([...sources.keys()], file =>
      layerFacts(file, sources.get(file) ?? ''),
    )

    expect(problems).toEqual([
      registry + ' exports unused group services',
      port + ' duplicates api/modules/staff/Access from ' + service,
      'Register ' + service + ' exactly once in ' + registry,
      'Expected one port and one adapter for staff/Access',
    ])
  })

  it('resolves aliased imports and ignores comments and strings', () => {
    const facts = layerFacts(
      'layers.ts',
      [
        'import { Access as Staff } from "./application/access.service.js"',
        '// Staff.layer',
        "const label = 'Staff.layer'",
        'export const services = Staff.layer',
      ].join('\n'),
    )

    expect(facts.uses).toEqual(['./application/access.service.js#layer'])
    expect([...facts.groups]).toEqual(['services'])
  })
})
