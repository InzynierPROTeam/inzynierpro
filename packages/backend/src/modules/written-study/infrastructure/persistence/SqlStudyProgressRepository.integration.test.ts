import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudyMaterialReader } from '../../application/ports/StudyMaterialReader.js'
import { StudyProgressRepository } from '../../application/ports/StudyProgressRepository.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { studyLearner } from '../../testing/StudyLearner.js'

integration('SqlStudyProgressRepository', shared => {
  shared.layer(adaptersRuntime)(it => {
    it.effect('covers a question once per round, moves rounds and deletes a path', () =>
      Effect.gen(function* () {
        const { learner, pathId, questions } = yield* studyLearner(2)
        const studyProgressRepository = yield* StudyProgressRepository
        const studyMaterialReader = yield* StudyMaterialReader
        const [question] = questions
        const first = LearningRoundNumber.make(1)
        const second = LearningRoundNumber.make(2)

        const progress = studyMaterialReader.learningRound(learner.userId, pathId)

        const cover = (round: typeof first) =>
          studyProgressRepository.cover(
            learner.userId,
            pathId,
            question!.id,
            question!.revisionId,
            round,
          )

        yield* cover(first)
        yield* cover(first)

        expect(yield* progress).toMatchObject({ round: 1, coveredQuestionCount: 1 })

        yield* studyProgressRepository.storeRound(learner.userId, pathId, second)

        expect(yield* progress).toMatchObject({ round: 2, coveredQuestionCount: 0 })

        yield* studyProgressRepository.deletePath(learner.userId, pathId)

        expect(yield* progress).toMatchObject({ round: 1, coveredQuestionCount: 0 })
      }),
    )
  })
})
