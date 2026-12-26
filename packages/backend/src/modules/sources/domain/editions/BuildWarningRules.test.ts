import { describe, expect, it } from '@effect/vitest'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Exit, Option } from 'effect'

import { address, buildId, warning } from '../../testing/SourceSamples.js'
import {
  followUnitRemoval,
  followUnitSave,
  openWarnings,
  requireOpenWarning,
} from './BuildWarningRules.js'

const saved = {
  address: address('art:1'),
  originalAddress: Option.none<DocumentSectionAddress>(),
  changed: true,
}

describe('requireOpenWarning', () => {
  it.effect.each([
    { situation: 'an open warning of the saved unit', fields: {}, save: saved, accepted: true },
    {
      situation: 'a warning of the address the unit had before',
      fields: {},
      save: { ...saved, address: address('art:2'), originalAddress: Option.some(address('art:1')) },
      accepted: true,
    },
    {
      situation: 'a warning without an address',
      fields: { address: Option.none<DocumentSectionAddress>() },
      save: saved,
      accepted: true,
    },
    { situation: 'a handled warning', fields: { handled: true }, save: saved, accepted: false },
    {
      situation: 'an unresolved amendment with an unchanged unit',
      fields: {},
      save: { ...saved, changed: false },
      accepted: false,
    },
    {
      situation: 'a warning of another unit',
      fields: { address: Option.some(address('art:9')) },
      save: saved,
      accepted: false,
    },
  ])('decides on $situation', ({ fields, save, accepted }) =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(
        requireOpenWarning([warning(0, fields)], { buildId, index: EliWarningIndex.make(0) }, save),
      )

      expect(Exit.isSuccess(exit)).toBe(accepted)
    }),
  )

  it.effect('refuses a choice that names no warning', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        requireOpenWarning([warning(0)], { buildId, index: EliWarningIndex.make(1) }, saved),
      )

      expect(failure._tag).toBe('SourceConflict')
    }),
  )
})

describe('followUnitSave', () => {
  const moves = new Map([[address('art:1'), address('art:2')]])

  it('returns only the warnings that the save changes', () => {
    const untouched = warning(1, { address: Option.some(address('art:7')) })

    const resolvedElsewhere = warning(2, {
      handled: true,
      resolutionAddress: Option.some(address('art:7')),
    })

    const resolvedHere = warning(3, {
      handled: true,
      resolutionAddress: Option.some(address('art:1')),
    })

    expect(
      followUnitSave([warning(0), untouched, resolvedElsewhere, resolvedHere], {
        moves,
        handled: Option.none(),
        address: address('art:2'),
      }),
    ).toEqual([
      warning(0, { address: Option.some(address('art:2')) }),
      { ...resolvedHere, resolutionAddress: Option.some(address('art:2')) },
    ])
  })

  it('handles the chosen warning together with its repeats from other builds', () => {
    const repeat = warning(1, { instruction: 'change 0' })

    expect(
      followUnitSave([warning(0), repeat], {
        moves: new Map(),
        handled: Option.some(warning(0)),
        address: address('art:1'),
      }).map(row => [row.index, row.handled, Option.getOrNull(row.resolutionAddress)]),
    ).toEqual([
      [0, true, 'art:1'],
      [1, true, 'art:1'],
    ])
  })
})

describe('followUnitRemoval', () => {
  const removed = new Set([address('art:1')])

  it.effect('forgets where a handled warning was resolved, leaving others alone', () =>
    Effect.gen(function* () {
      const handled = warning(0, {
        handled: true,
        resolutionAddress: Option.some(address('art:1')),
      })

      expect(
        yield* followUnitRemoval(
          [handled, warning(1, { address: Option.some(address('art:5')) })],
          removed,
        ),
      ).toEqual([{ ...handled, resolutionAddress: Option.none() }])
    }),
  )

  it.effect('keeps a unit that still has an open warning', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(followUnitRemoval([warning(0)], removed))

      expect(failure._tag).toBe('SourceConflict')
    }),
  )
})

describe('openWarnings', () => {
  it('lists each open warning once, the first build that reported it winning', () => {
    const repeat = warning(1, { instruction: 'change 0' })
    const handled = warning(2, { handled: true })

    expect(openWarnings([warning(0), repeat, handled, warning(3)])).toEqual([
      warning(0),
      warning(3),
    ])
  })
})
