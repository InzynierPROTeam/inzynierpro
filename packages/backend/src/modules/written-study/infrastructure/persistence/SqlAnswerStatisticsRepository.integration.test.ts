import { expect } from '@effect/vitest'
import { type LearningMode, studyMode } from '@inzpro/domain/modules/learning/review'
import { Effect } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { integration } from '~backend/testing/SharedApi.js'
import {
  answerOptionStatisticsOf,
  questionStatisticsOf,
} from '~backend/testing/WrittenStudyStatements.js'

import { AnswerStatisticsRepository } from '../../application/ports/AnswerStatisticsRepository.js'
import * as WrittenReviewPolicy from '../../domain/WrittenReviewPolicy.js'
import { adaptersRuntime } from '../../testing/StudyAdapters.js'
import { daysIn, studyLearner } from '../../testing/StudyLearner.js'

integration('SqlAnswerStatisticsRepository', shared => {
  shared.layer(adaptersRuntime)(it => {
    it.effect('adds answers up per revision, mode, day and chosen option', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(1)
        const answerStatisticsRepository = yield* AnswerStatisticsRepository

        const session = yield* learner.start(documentId)
        const found = (yield* learner.question(session.id, 1))!

        const [right, wrong] = found.answers.toSorted(
          (left, other) => Number(other.isCorrect) - Number(left.isCorrect),
        )

        const mode: LearningMode = studyMode
        const assistance: WrittenReviewPolicy.AssistanceLevel = WrittenReviewPolicy.noAssistance

        const answered = (option: (typeof found.answers)[number]) => ({
          questionRevisionId: found.questionRevisionId,
          answerId: option.id,
          isCorrect: option.isCorrect,
          mode,
          assistance,
          studyDay: studyDayOf(daysIn(0)).start,
        })

        yield* answerStatisticsRepository.record([answered(right!)])
        yield* answerStatisticsRepository.record([answered(wrong!)])

        expect(yield* questionStatisticsOf(found.questionRevisionId)).toMatchObject([
          { mode: studyMode, answerCount: 2, correctCount: 1 },
        ])
        expect(
          (yield* answerOptionStatisticsOf(found.questionRevisionId)).map(
            ({ selectionCount }) => selectionCount,
          ),
        ).toEqual([1, 1])
      }),
    )
  })
})
