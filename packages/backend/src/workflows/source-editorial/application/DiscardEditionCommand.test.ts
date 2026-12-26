import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { EditionReviewWork, ReferenceCheckRecords } from '~backend/modules/editorial-work/public.js'
import { EditionDiscarding, SourceConflict } from '~backend/modules/sources/public.js'
import { StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { actorId, toEditionId } from '../testing/SourceEditorialStubs.js'
import * as DiscardEditionCommand from './DiscardEditionCommand.js'

type Scenario = {
  readonly permitted?: boolean
  readonly draft?: boolean
  readonly checked?: boolean
}

const scenario = ({ permitted = true, draft = true, checked = false }: Scenario) => {
  const journal = makeJournal()

  return {
    journal,
    layer: Layer.mergeAll(
      journal.transaction,
      Layer.mock(StaffChanges)({
        perform: (_, permission, operation, changeOf) =>
          (permitted ? Effect.void : Effect.fail(new StaffPermissionMissing({ permission }))).pipe(
            Effect.andThen(operation),
            Effect.tap(result => journal.note(`record ${changeOf(result).operation}`)),
          ),
      }),
      Layer.mock(EditionDiscarding)({
        lockDiscardable: () =>
          journal
            .note('lock')
            .pipe(Effect.andThen(draft ? Effect.void : Effect.fail(new SourceConflict()))),
        discard: id => journal.note(`discard ${id}`),
      }),
      Layer.mock(ReferenceCheckRecords)({ refersToEdition: () => Effect.succeed(checked) }),
      Layer.mock(EditionReviewWork)({ dismiss: () => journal.note('dismiss reviews') }),
    ),
  }
}

const discard = DiscardEditionCommand.execute({ actorId, editionId: toEditionId }).pipe(
  Effect.as('discarded'),
  Effect.catchTags({ EditionInUse: ({ reason }) => Effect.succeed(reason) }),
  Effect.catch(error => Effect.succeed(error._tag)),
)

describe('DiscardEditionCommand', () => {
  it.effect.each([
    {
      situation: 'an unused draft',
      outcome: 'discarded',
      entries: [
        'begin',
        'lock',
        'dismiss reviews',
        `discard ${toEditionId}`,
        'record discard_edition',
        'commit',
      ],
    },
    {
      situation: 'a draft with a reference check',
      checked: true,
      outcome: 'reference_checks',
      entries: ['begin', 'lock', 'rollback'],
    },
    {
      situation: 'a published edition with reference checks',
      draft: false,
      checked: true,
      outcome: 'SourceConflict',
      entries: ['begin', 'lock', 'rollback'],
    },
    {
      situation: 'a stranger',
      permitted: false,
      outcome: 'StaffPermissionMissing',
      entries: ['begin', 'rollback'],
    },
  ])('decides on $situation', ({ outcome, entries, ...given }) => {
    const { journal, layer } = scenario(given)

    return Effect.gen(function* () {
      expect(yield* discard).toBe(outcome)
      expect(journal.entries).toEqual(entries)
    }).pipe(Effect.provide(layer))
  })
})
