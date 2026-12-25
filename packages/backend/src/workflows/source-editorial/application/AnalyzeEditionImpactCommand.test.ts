import { describe, expect, it } from '@effect/vitest'
import { Effect } from 'effect'

import {
  actorId,
  editions,
  refusalOf,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import * as AnalyzeEditionImpactCommand from './AnalyzeEditionImpactCommand.js'

const analyze = AnalyzeEditionImpactCommand.execute({ actorId, editions })

describe('AnalyzeEditionImpactCommand', () => {
  it.effect('opens the checks and records the analysis in one transaction', () => {
    const { entries, layer } = sourceEditorialStubs()

    return Effect.gen(function* () {
      yield* analyze

      expect(entries).toEqual([
        'begin',
        'require sources:manage',
        'compare',
        'register 1',
        'record analyze_edition_impact',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('compares nothing without the permission to manage sources', () => {
    const { entries, layer } = sourceEditorialStubs({ permitted: false })

    return Effect.gen(function* () {
      expect(yield* refusalOf(analyze)).toBe('StaffPermissionMissing')
      expect(entries).toEqual(['begin', 'require sources:manage', 'rollback'])
    }).pipe(Effect.provide(layer))
  })
})
