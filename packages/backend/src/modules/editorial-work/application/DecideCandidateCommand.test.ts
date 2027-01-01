import { expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { CandidateEditingService } from './CandidateEditingService.js'
import * as DecideCandidateCommand from './DecideCandidateCommand.js'
import { CandidateReader } from './ports/CandidateReader.js'
import { CandidateRepository } from './ports/CandidateRepository.js'

for (const changed of [true, false]) {
  it.effect('records the candidate operation only for a change ' + String(changed), () => {
    const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')
    const journal = makeJournal()

    const layer = Layer.mergeAll(
      journal.transaction,
      Layer.mock(CandidateReader)({}),
      Layer.mock(StaffChanges)({
        perform: (_, permission, operation, change) =>
          journal.note(permission).pipe(
            Effect.andThen(operation),
            Effect.tap(value => journal.note(change(value).operation)),
          ),
      }),
      Layer.mock(CandidateRepository)({
        decide: (_, __, sources) => {
          expect(sources).toEqual(['rejected', 'needs_review'])

          return Effect.succeed(changed)
        },
        record: () => journal.note('history'),
      }),
    )

    return Effect.gen(function* () {
      yield* DecideCandidateCommand.execute({ actorId, id: actorId, input: { status: 'new' } })
      expect(journal.entries).toEqual(
        changed
          ? ['begin', 'content:edit', 'history', 'decide_candidate', 'commit']
          : ['begin', 'content:edit', 'rollback'],
      )
    }).pipe(Effect.provide(CandidateEditingService.layer.pipe(Layer.provideMerge(layer))))
  })
}
