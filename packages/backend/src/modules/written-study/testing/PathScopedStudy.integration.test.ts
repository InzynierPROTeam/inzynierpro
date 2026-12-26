import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { uncoveredQuestions } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option } from 'effect'
import { LearningRoundNumber, studyMomentAt } from '~backend/modules/learning/public.js'
import { examConfiguration, examRuntime } from '~backend/testing/ExamContent.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { PersonalQuestionReader } from '../application/ports/PersonalQuestionReader.js'
import { PersonalQuestionRepository } from '../application/ports/PersonalQuestionRepository.js'
import { ReviewQueueReader } from '../application/ports/ReviewQueueReader.js'
import { StudyMaterialReader } from '../application/ports/StudyMaterialReader.js'
import { daysIn, studyLearner } from './StudyLearner.js'

const round = LearningRoundNumber.make(1)
const limit = QuestionCount.make(10)

integration('written study within a path scope', shared => {
  shared.layer(examRuntime)(it => {
    it.effect(
      'leaves out documents off the learner’s list and keeps their progress for later',
      () =>
        Effect.gen(function* () {
          const { learner, documentId, pathId, questions } = yield* studyLearner(2)
          const { userId } = learner
          const studyMaterialReader = yield* StudyMaterialReader
          const personalQuestionReader = yield* PersonalQuestionReader
          const personalQuestionRepository = yield* PersonalQuestionRepository
          const reviewQueueReader = yield* ReviewQueueReader
          const session = yield* learner.start(documentId)

          yield* Effect.forEach([1, 2], position => learner.answer(session.id, position, false))
          yield* personalQuestionRepository.markFavorite(userId, questions[0]!.id)

          const studied = Effect.gen(function* () {
            const document = Option.some(documentId)
            const moment = studyMomentAt(daysIn(30))

            const documents = yield* studyMaterialReader.documents(userId, pathId, round, {
              limit: PageLimit.make(100),
            })

            const candidates = yield* studyMaterialReader.sessionCandidates(
              userId,
              pathId,
              round,
              documentId,
              uncoveredQuestions,
              limit,
            )

            return {
              listed: documents.data.some(({ id }) => id === documentId),
              candidates: candidates.length,
              favorites: yield* personalQuestionReader.favoriteCount(userId, pathId, document),
              due: (yield* reviewQueueReader.queue(userId, pathId, document, moment)).dueCount,
              onPath: yield* studyMaterialReader.isPathQuestion(userId, pathId, questions[0]!.id),
            }
          })

          const own = { label: 'Their list', sessionIds: [examConfiguration.examSessionId], pathId }
          const before = yield* studied

          yield* QualificationFixtures.rolledBack(
            Effect.gen(function* () {
              yield* SourceFixtures.addScopeVersion({ ...own, documents: [] })

              expect(yield* studied).toEqual({
                listed: false,
                candidates: 0,
                favorites: 0,
                due: 0,
                onPath: false,
              })

              yield* SourceFixtures.addScopeVersion({ ...own, documents: [{ documentId }] })

              expect(yield* studied).toEqual(before)
            }),
          )

          expect(before).toMatchObject({ listed: true, favorites: 1, due: 2, onPath: true })
        }),
    )
  })
})
