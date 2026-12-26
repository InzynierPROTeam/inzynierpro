import { expect } from '@effect/vitest'
import { Effect } from 'effect'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { StudyMaterialReader } from '../../../application/ports/StudyMaterialReader.js'
import { StudyProgressRepository } from '../../../application/ports/StudyProgressRepository.js'
import { type StudyNeighbour, studyNeighbours } from '../../../testing/StudyLearner.js'

integration('SqlStudyProgressRepository', shared => {
  shared.layer(examRuntime)(it => {
    const progressOf = Effect.fnUntraced(function* ({ userId, pathId, questions }: StudyNeighbour) {
      const studyProgressRepository = yield* StudyProgressRepository
      const studyMaterialReader = yield* StudyMaterialReader
      const [question] = questions

      return {
        progress: studyMaterialReader.learningRound(userId, pathId),
        cover: (round: LearningRoundNumber) =>
          studyProgressRepository.cover(userId, pathId, question!.id, question!.revisionId, round),
        storeRound: (round: LearningRoundNumber) =>
          studyProgressRepository.storeRound(userId, pathId, round),
        deletePath: studyProgressRepository.deletePath(userId, pathId),
      }
    })

    const first = LearningRoundNumber.make(1)
    const second = LearningRoundNumber.make(2)

    it.effect('covers a question once per round and moves rounds', () =>
      Effect.gen(function* () {
        const { mine } = yield* studyNeighbours(2)
        const { progress, cover, storeRound } = yield* progressOf(mine)

        yield* cover(first)
        yield* cover(first)

        expect(yield* progress).toMatchObject({ round: 1, coveredQuestionCount: 1 })

        yield* storeRound(second)

        expect(yield* progress).toMatchObject({ round: 2, coveredQuestionCount: 0 })
      }),
    )

    it.effect('deletes the progress of one learner on one path', () =>
      Effect.gen(function* () {
        const neighbours = yield* studyNeighbours(1)
        const mine = yield* progressOf(neighbours.mine)

        const kept = [
          yield* progressOf(neighbours.myOtherPath),
          yield* progressOf(neighbours.stranger),
        ]

        for (const { cover, storeRound } of [mine, ...kept]) {
          yield* storeRound(second)
          yield* cover(second)
        }

        yield* mine.deletePath

        expect(yield* mine.progress).toMatchObject({ round: 1, coveredQuestionCount: 0 })

        for (const { progress } of kept) {
          expect(yield* progress).toMatchObject({ round: 2, coveredQuestionCount: 1 })
        }
      }),
    )
  })
})
