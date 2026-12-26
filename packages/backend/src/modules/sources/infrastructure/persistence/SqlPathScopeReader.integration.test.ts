import { expect } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { PathScopeReader } from '../../application/ports/PathScopeReader.js'
import * as Sources from '../../layers.js'

const unlistedSession = ExamSessionId.make('90000000-0000-7000-8000-000000000005')

const database = onTestDatabase(
  Layer.mergeAll(
    Sources.adapters,
    Qualifications.services.pipe(Layer.provide(Qualifications.adapters)),
  ),
)

integration('the SQL path scope reader', shared => {
  shared.layer(database)(it => {
    it.effect('moves a learner onto the list of their session once it is confirmed', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor

        const { qualificationPathId } = yield* visitor.client.Preparation.CompleteOnboarding({
          payload: { ...examConfiguration, examSessionId: unlistedSession },
        })

        const pathId = QualificationPathId.make(qualificationPathId)
        const pathScopeReader = yield* PathScopeReader

        yield* QualificationFixtures.rolledBack(
          Effect.gen(function* () {
            expect(yield* pathScopeReader.studiedBy(visitor.userId, pathId)).toMatchObject(
              Option.some({ namesLearnerSession: false, learnerHasSession: true }),
            )

            yield* SourceFixtures.addScopeVersion({
              pathId,
              label: 'Their list',
              sessionIds: [unlistedSession],
              documents: [],
            })

            expect(yield* pathScopeReader.studiedBy(visitor.userId, pathId)).toEqual(
              Option.some({
                label: 'Their list',
                namesSessions: true,
                namesLearnerSession: true,
                learnerHasSession: true,
              }),
            )
          }),
        )
      }),
    )
  })
})
