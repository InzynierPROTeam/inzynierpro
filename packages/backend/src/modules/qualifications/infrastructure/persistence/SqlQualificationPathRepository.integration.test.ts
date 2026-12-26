import { expect } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Deferred, Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { QualificationPathRepository } from '../../application/ports/QualificationPathRepository.js'
import * as Qualifications from '../../layers.js'

const pathId = QualificationPathId.make('10000000-0000-7000-8000-000000000003')

integration('SqlQualificationPathRepository', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('makes an exclusive lock of a path and its shared locks wait for each other', () =>
      Effect.gen(function* () {
        const qualificationPathRepository = yield* QualificationPathRepository

        const sharedFirst = yield* overlap(
          qualificationPathRepository.lockShared(pathId),
          qualificationPathRepository.lockExclusive(pathId),
        )

        const exclusiveFirst = yield* overlap(
          qualificationPathRepository.lockExclusive(pathId),
          qualificationPathRepository.lockShared(pathId),
        )

        expect([sharedFirst, exclusiveFirst]).toEqual([
          [undefined, undefined],
          [undefined, undefined],
        ])
      }),
    )

    it.effect('lets two shared locks of a path be held at once', () =>
      Effect.gen(function* () {
        const qualificationPathRepository = yield* QualificationPathRepository
        const transaction = yield* Transaction
        const firstHolds = yield* Deferred.make<void>()
        const secondHolds = yield* Deferred.make<void>()

        const first = transaction.run(
          qualificationPathRepository
            .lockShared(pathId)
            .pipe(
              Effect.andThen(Deferred.succeed(firstHolds, undefined)),
              Effect.andThen(Deferred.await(secondHolds)),
            ),
        )

        const second = transaction.run(
          Deferred.await(firstHolds).pipe(
            Effect.andThen(qualificationPathRepository.lockShared(pathId)),
            Effect.andThen(Deferred.succeed(secondHolds, undefined)),
          ),
        )

        yield* Effect.all([first, second], { concurrency: 'unbounded' }).pipe(
          Effect.timeout('10 seconds'),
        )

        expect(yield* Deferred.isDone(secondHolds)).toBe(true)
      }),
    )

    it.effect('holds back a change of the specialization while a path is locked shared', () =>
      Effect.gen(function* () {
        const qualificationPathRepository = yield* QualificationPathRepository

        const outcomes = yield* overlap(
          qualificationPathRepository.lockShared(pathId),
          QualificationFixtures.touchSpecializationOf(pathId),
        )

        expect(outcomes).toEqual([undefined, undefined])
      }),
    )
  })
})
