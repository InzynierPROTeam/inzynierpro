import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'

import {
  actorId,
  checkOf,
  firstAddress,
  fragmentAt,
  itemId,
  referenceItem,
  refusalOf,
  secondAddress,
  type SourceEditorialState,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import * as DecideNoReferenceImpactCommand from './DecideNoReferenceImpactCommand.js'

const decide = DecideNoReferenceImpactCommand.execute({
  actorId,
  itemId,
  fragment: fragmentAt(firstAddress),
  reasoning: 'Bez wpływu.',
})

const refusals: ReadonlyArray<readonly [string, SourceEditorialState, string]> = [
  ['without the permission', { permitted: false }, 'StaffPermissionMissing'],
  ['on an item with no check', { check: Option.none() }, 'WorkItemNotFound'],
  [
    'on a unit the check does not list',
    { check: Option.some(checkOf({ fragments: [fragmentAt(secondAddress)] })) },
    'WorkItemNotFound',
  ],
  ['on a check that cannot be resolved', { published: false }, 'WorkChangeRefused'],
  ['on a closed item', { active: [] }, 'WorkChangeRefused'],
  ['on a unit already decided', { decided: [fragmentAt(firstAddress)] }, 'WorkChangeRefused'],
]

describe('DecideNoReferenceImpactCommand', () => {
  it.effect('settles only the checks whose every unit is now decided', () => {
    const complete = itemIdOf(2)
    const partial = itemIdOf(3)
    const fixed = itemIdOf(4)

    const { entries, layer } = sourceEditorialStubs({
      active: [
        checkOf(),
        checkOf({ itemId: complete }),
        checkOf({
          itemId: partial,
          fragments: [fragmentAt(firstAddress), fragmentAt(secondAddress)],
        }),
        checkOf({ itemId: fixed }),
      ],
      items: [
        referenceItem(),
        referenceItem({ id: complete }),
        referenceItem({ id: fixed, hasPublishedFix: true }),
      ],
    })

    return Effect.gen(function* () {
      yield* decide

      expect(entries.filter(entry => entry.startsWith('Settle'))).toEqual([
        `Settle ${itemId} Bez wpływu.`,
        `Settle ${complete} Bez wpływu.`,
      ])
      expect(entries).not.toContain(`lock ${partial}`)
      expect(entries.at(-1)).toBe('commit')
    }).pipe(Effect.provide(layer))
  })

  it.effect.each(refusals)('refuses a decision %s', ([, state, refusal]) => {
    const { entries, layer } = sourceEditorialStubs(state)

    return Effect.gen(function* () {
      expect(yield* refusalOf(decide)).toBe(refusal)
      expect(entries).not.toContain('add decision')
      expect(entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
