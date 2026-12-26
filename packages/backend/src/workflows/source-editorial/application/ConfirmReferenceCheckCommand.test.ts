import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'

import {
  actorId,
  itemId,
  referenceItem,
  refusalOf,
  type SourceEditorialState,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import * as ConfirmReferenceCheckCommand from './ConfirmReferenceCheckCommand.js'

const confirm = ConfirmReferenceCheckCommand.execute({
  actorId,
  itemId,
  reasoning: 'Odpowiedź pozostaje poprawna.',
})

const refusals: ReadonlyArray<readonly [string, SourceEditorialState, string]> = [
  ['without the permissions', { permitted: false }, 'StaffPermissionMissing'],
  ['of an item with no check', { check: Option.none() }, 'WorkItemNotFound'],
  [
    'of an item of another kind',
    { items: [referenceItem({ kind: 'question_issue' })] },
    'WorkItemNotFound',
  ],
  ['of a closed item', { items: [referenceItem({ status: 'done' })] }, 'WorkChangeRefused'],
  ['of a check that cannot be resolved', { published: false }, 'WorkChangeRefused'],
]

describe('ConfirmReferenceCheckCommand', () => {
  it.effect('records the verification and settles the item in one transaction', () => {
    const { entries, layer } = sourceEditorialStubs()

    return Effect.gen(function* () {
      yield* confirm

      expect(entries).toEqual([
        'begin',
        'require work_items:handle',
        'require content:verify',
        `lock ${itemId}`,
        'find check',
        'compare',
        'add verification',
        `Settle ${itemId} Odpowiedź pozostaje poprawna.`,
        'record confirm_reference_check',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect.each(refusals)('refuses the confirmation %s', ([, state, refusal]) => {
    const { entries, layer } = sourceEditorialStubs(state)

    return Effect.gen(function* () {
      expect(yield* refusalOf(confirm)).toBe(refusal)
      expect(entries).not.toContain('add verification')
      expect(entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
