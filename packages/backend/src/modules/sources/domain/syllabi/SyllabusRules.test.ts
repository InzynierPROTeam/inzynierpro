import { describe, expect, it } from '@effect/vitest'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Option } from 'effect'

import { day, buildId } from '../../testing/SourceSamples.js'
import { actItem, documentItem } from '../../testing/SyllabusSamples.js'
import type { SyllabusAmendments } from './SyllabusModel.js'
import * as SyllabusRules from './SyllabusRules.js'

const first = { identifier: EliIdentifier.make('DU/2025/418'), article: '1' }

const second = { identifier: EliIdentifier.make('DU/2025/1080'), article: '41' }

const identifier = EliIdentifier.make('DU/1901/5')

const actOf = (amendments: SyllabusAmendments) => ({
  kind: 'act' as const,
  identifier,
  amendments,
})

const builtWith = (amendments: SyllabusAmendments) => [
  documentItem,
  { ...actItem, target: { ...actOf(amendments), buildId } },
]

describe('SyllabusRules', () => {
  it('builds listed amendments as of the state date of the list', () => {
    expect(
      SyllabusRules.toEliAmendments({ mode: 'listed', provisions: [first] }, day('2026-01-01')),
    ).toEqual(Option.some({ mode: 'listed', stateDate: '2026-01-01', provisions: [first] }))
  })

  it('discovers the amendments of an act followed by date', () => {
    expect(SyllabusRules.toEliAmendments({ mode: 'by_date' }, day('2026-01-01'))).toEqual(
      Option.some({ mode: 'by_date', stateDate: '2026-01-01' }),
    )
  })

  it('asks no amendments of an act without them', () => {
    expect(SyllabusRules.toEliAmendments({ mode: 'none' }, day('2026-01-01'))).toEqual(
      Option.none(),
    )
  })

  it('keeps the build of an act asked for again, in any order of its amendments', () => {
    const previous = builtWith({ mode: 'listed', provisions: [first, second] })

    expect(
      SyllabusRules.carriedBuild(actOf({ mode: 'listed', provisions: [second, first] }), previous),
    ).toEqual(Option.some(buildId))
  })

  it('asks for a new build once the amendments differ', () => {
    const previous = builtWith({ mode: 'listed', provisions: [first] })

    expect(SyllabusRules.carriedBuild(actOf({ mode: 'by_date' }), previous)).toEqual(Option.none())
    expect(
      SyllabusRules.carriedBuild(actOf({ mode: 'listed', provisions: [second] }), previous),
    ).toEqual(Option.none())
  })
})
