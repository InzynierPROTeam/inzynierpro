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

const anyBoolean: unknown = expect.any(Boolean)

const springSession = ExamSessionId.make('90000000-0000-7000-8000-000000000001')
const autumnSession = ExamSessionId.make('90000000-0000-7000-8000-000000000003')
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
              Option.some({ namesLearnerActsSession: false, learnerHasSession: true }),
            )

            yield* SourceFixtures.addScopeVersion({
              pathId,
              label: 'Their list',
              sessionIds: [unlistedSession],
              documents: [],
            })

            expect(yield* pathScopeReader.studiedBy(visitor.userId, pathId)).toEqual(
              Option.some({
                actsLabel: Option.some('Their list'),
                standardsLabel: Option.none(),
                namesActsSessions: true,
                namesStandardsSessions: anyBoolean,
                namesLearnerActsSession: true,
                namesLearnerStandardsSession: false,
                learnerHasSession: true,
              }),
            )
          }),
        )
      }),
    )

    it.effect('falls back to the list of the latest session, not the one confirmed last', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor

        const { qualificationPathId } = yield* visitor.client.Preparation.CompleteOnboarding({
          payload: { ...examConfiguration, examSessionId: unlistedSession },
        })

        const pathId = QualificationPathId.make(qualificationPathId)
        const pathScopeReader = yield* PathScopeReader

        yield* QualificationFixtures.rolledBack(
          Effect.gen(function* () {
            yield* SourceFixtures.addScopeVersion({
              pathId,
              label: 'Autumn list',
              sessionIds: [autumnSession],
              documents: [],
            })
            yield* SourceFixtures.addScopeVersion({
              pathId,
              label: 'Corrected spring list',
              sessionIds: [springSession],
              documents: [],
            })

            expect(yield* pathScopeReader.studiedBy(visitor.userId, pathId)).toMatchObject(
              Option.some({
                actsLabel: Option.some('Autumn list'),
                namesLearnerActsSession: false,
              }),
            )
          }),
        )
      }),
    )
  })
})
