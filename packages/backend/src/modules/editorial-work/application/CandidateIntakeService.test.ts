import { expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateIntakeService } from './CandidateIntakeService.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

it.effect('audits the batch under the edit grant', () => {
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
    yield* (yield* CandidateIntakeService).submit(actorId, {
      origin: 'manual',
      label: 'Admin',
      candidates: [{ kind: 'oral', question: 'Test?', metadata: {} }],
    })
    expect(journal.entries).toEqual(['content:edit', 'history', 'add_candidate'])
  }).pipe(Effect.provide(CandidateIntakeService.layer.pipe(Layer.provideMerge(layer))))
})
