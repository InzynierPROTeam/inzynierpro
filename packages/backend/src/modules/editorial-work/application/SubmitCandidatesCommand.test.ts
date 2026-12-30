import { expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateIntakeService } from './CandidateIntakeService.js'
import { CandidateRepository } from './ports/CandidateRepository.js'
import * as SubmitCandidatesCommand from './SubmitCandidatesCommand.js'

it.effect('records the candidate operation before committing', () => {
  const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    journal.transaction,
    Layer.mock(StaffChanges)({
      perform: (_, permission, operation, change) =>
        journal.note(permission).pipe(
          Effect.andThen(operation),
          Effect.tap(value => journal.note(change(value).operation)),
        ),
    }),
    Layer.mock(CandidateRepository)({
      record: () => journal.note('history'),
      submit: () =>
        Effect.succeed({
          batchId: actorId,
          candidates: [{ id: actorId, batchId: actorId, status: 'new' }],
        }),
    }),
  )

  return Effect.gen(function* () {
    yield* SubmitCandidatesCommand.execute({
      actorId,
      input: {
        origin: 'manual',
        label: 'Admin',
        candidates: [{ kind: 'oral', question: 'Test?', metadata: {} }],
      },
    })
    expect(journal.entries).toEqual(['begin', 'content:edit', 'history', 'add_candidate', 'commit'])
  }).pipe(Effect.provide(CandidateIntakeService.layer.pipe(Layer.provideMerge(layer))))
})
