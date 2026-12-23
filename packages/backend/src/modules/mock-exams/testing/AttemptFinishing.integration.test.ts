import { expect } from '@effect/vitest'
import { MockExamAttemptNotInProgress } from '@inzpro/api-contracts/modules/mock-exams/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { Cursor, PageLimit } from '@inzpro/domain/common/pagination'
import { fivePassedMockExamsBadge } from '@inzpro/domain/modules/learning-xp/badge'
import { Effect } from 'effect'
import { LearningRewardsService } from '~backend/modules/learning-xp/public.js'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { WrittenReviewService } from '~backend/modules/written-study/public.js'
import { stairRiserHeightAssetId } from '~backend/seed/ContentAssets.js'
import { catalogueTestTime } from '~backend/testing/Clock.js'
import {
  addExamQuestion,
  examRuntime,
  otherExamConfiguration,
  publishExam,
  questionStatisticsOf,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { dailyStatistics, scoreStatistics } from '~backend/testing/ExamStatisticsStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as FinishAttemptCommand from '../application/FinishAttemptCommand.js'
import * as ExamLearner from './ExamLearner.js'

type Exam = Effect.Success<ReturnType<typeof publishExam>>

type Learner = ReturnType<typeof ExamLearner.onPath>

const newLearner = Effect.fnUntraced(function* (exam: Exam) {
  return ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
})

const examLearner = Effect.fnUntraced(function* (
  sections: Parameters<typeof publishExam>[0]['sections'],
  passThreshold: number,
) {
  const exam = yield* publishExam({ sections, passThreshold })

  return { exam, learner: yield* newLearner(exam) }
})

const startAndAnswer = Effect.fnUntraced(function* (
  learner: Learner,
  answers: ReadonlyArray<'A' | 'B'>,
) {
  const attempt = yield* learner.start()

  yield* Effect.forEach(answers, (text, index) => learner.answer(attempt.id, index + 1, text))

  return attempt
})

const finishWith = Effect.fnUntraced(function* (
  learner: Learner,
  answers: ReadonlyArray<'A' | 'B'>,
) {
  const attempt = yield* startAndAnswer(learner, answers)

  return (yield* learner.finish(attempt.id)).attempt
})

const totalXp = (learner: Learner) =>
  Effect.map(learner.client.LearningXp.GetLearningXp(), xp => xp.total)

integration('finishing a mock exam', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('scores by section, counting an unanswered question as wrong', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner([{ drawn: 2 }, { drawn: 2 }], 2)
        const attempt = yield* learner.start()
        const questions = yield* learner.questions(attempt.id, 4)

        yield* Effect.forEach(
          questions.filter(question => question.section === 1),
          question => learner.answer(attempt.id, question.position, 'A'),
        )

        const finished = (yield* learner.finish(attempt.id)).attempt
        const repeated = (yield* learner.finish(attempt.id)).attempt
        const refused = yield* Effect.flip(learner.answer(attempt.id, 1, 'B'))

        expect(finished).toMatchObject({
          status: 'finished',
          endReason: 'submitted',
          result: {
            correct: 2,
            incorrect: 2,
            unanswered: 2,
            percent: 50,
            passed: true,
            sections: [{ correct: 2 }, { correct: 0 }],
            pauseCount: 0,
            pauseSeconds: 0,
          },
        })
        expect(repeated).toEqual(finished)
        expect(refused).toMatchObject(new MockExamAttemptNotInProgress())
      }),
    )

    it.effect('scores only the questions still valid and keeps that result for good', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner([{ drawn: 3 }, { drawn: 1 }], 3)
        const attempt = yield* learner.start()
        const drawn = yield* learner.questions(attempt.id, 4)

        const [first, second, third, fourth] = drawn.toSorted(
          (left, right) => left.section - right.section || left.position - right.position,
        )

        yield* Effect.forEach([first!, second!, fourth!], question =>
          learner.answer(attempt.id, question.position, 'A'),
        )
        yield* withdrawExamQuestion(second!.questionRevisionId)
        yield* withdrawExamQuestion(fourth!.questionRevisionId)

        const finished = (yield* learner.finish(attempt.id)).attempt

        yield* withdrawExamQuestion(first!.questionRevisionId)
        yield* withdrawExamQuestion(third!.questionRevisionId)

        expect(finished.result).toMatchObject({
          correct: 1,
          incorrect: 1,
          unanswered: 1,
          scored: 2,
          percent: 50,
          passed: null,
          sections: [
            { questionCount: 2, correct: 1 },
            { questionCount: 0, correct: 0 },
          ],
        })
        expect((yield* learner.read(attempt.id))?.result).toEqual(finished.result)
        expect((yield* learner.history()).data[0]?.result).toEqual(finished.result)
        expect(
          Object.fromEntries(
            (yield* learner.review(attempt.id)).data.map(row => [row.position, row.isWithdrawn]),
          ),
        ).toMatchObject({ [second!.position]: true, [fourth!.position]: true })
      }),
    )

    it.effect('scores nothing when every question was withdrawn', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 2 }], 1)
        const attempt = yield* learner.start()

        yield* Effect.forEach(exam.sections[0]!.questions, question =>
          withdrawExamQuestion(question.revisionId),
        )

        expect((yield* learner.finish(attempt.id)).attempt.result).toMatchObject({
          correct: 0,
          incorrect: 0,
          unanswered: 0,
          scored: 0,
          percent: 0,
          passed: null,
          sections: [{ questionCount: 0, correct: 0 }],
        })
      }),
    )

    it.effect('keeps score, sections and XP in step with a withdrawal made while finishing', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 2 }], 2)
        const attempt = yield* startAndAnswer(learner, ['A', 'A'])
        const withdrawal = withdrawExamQuestion(exam.sections[0]!.questions[0]!.revisionId)
        const context = yield* Effect.context<Effect.Services<typeof withdrawal>>()
        const writtenReviewService = yield* WrittenReviewService

        yield* FinishAttemptCommand.execute({
          userId: learner.userId,
          pathId: exam.pathId,
          attemptId: attempt.id,
        }).pipe(
          Effect.provideService(WrittenReviewService, {
            recordWrittenEvidence: (recipient, evidence) =>
              Effect.promise(() => Effect.runPromiseWith(context)(withdrawal)).pipe(
                Effect.andThen(writtenReviewService.recordWrittenEvidence(recipient, evidence)),
              ),
          }),
        )

        const finished = (yield* learner.read(attempt.id))!

        expect(finished.result).toMatchObject({
          correct: 2,
          scored: 2,
          passed: true,
          sections: [{ questionCount: 2, correct: 2 }],
        })
        expect(finished.earnedXp).toBe(24)
      }),
    )

    it.effect('finishes every exam submitted at once by learners who drew the same questions', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({ sections: [{ drawn: 12 }], passThreshold: 2 })

        const submissions = yield* Effect.forEach(Array.from({ length: 6 }), () =>
          Effect.gen(function* () {
            const learner = yield* newLearner(exam)

            const attempt = yield* startAndAnswer(
              learner,
              Array.from({ length: 12 }, () => 'A' as const),
            )

            return { learner, attempt }
          }),
        )

        const finished = yield* Effect.forEach(
          submissions,
          ({ learner, attempt }) => learner.finish(attempt.id),
          { concurrency: 'unbounded' },
        )

        expect(finished.map(response => response.attempt.status)).toEqual(
          submissions.map(() => 'finished'),
        )
      }),
    )

    it.effect('rolls the whole finish back when a part of it fails', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 1 }], 1)
        const attempt = yield* startAndAnswer(learner, ['A'])
        const learningRewardsService = yield* LearningRewardsService

        const exit = yield* FinishAttemptCommand.execute({
          userId: learner.userId,
          pathId: exam.pathId,
          attemptId: attempt.id,
        }).pipe(
          Effect.provideService(LearningRewardsService, {
            ...learningRewardsService,
            grantLearningRewards: () => Effect.die(new Error('Rewards failure')),
          }),
          Effect.exit,
        )

        const { revisionId } = exam.sections[0]!.questions[0]!

        expect(exit._tag).toBe('Failure')
        expect(yield* learner.read(attempt.id)).toMatchObject({
          status: 'in-progress',
          result: null,
        })
        expect(yield* totalXp(learner)).toBe(0)
        expect(yield* questionStatisticsOf(revisionId)).toEqual([])

        yield* learner.finish(attempt.id)

        expect(yield* questionStatisticsOf(revisionId)).toHaveLength(1)
      }),
    )

    it.effect('pays answers once a day and three finished exams a day', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner([{ drawn: 2 }], 1)

        for (const { earnedXp, badgeXp } of [
          { earnedXp: 23, badgeXp: 400 },
          { earnedXp: 20, badgeXp: 0 },
          { earnedXp: 20, badgeXp: 0 },
          { earnedXp: 0, badgeXp: 0 },
        ]) {
          const attempt = yield* startAndAnswer(learner, ['A', 'B'])
          const before = yield* totalXp(learner)
          const finished = (yield* learner.finish(attempt.id)).attempt

          yield* learner.finish(attempt.id)

          expect(finished.earnedXp).toBe(earnedXp)
          expect(yield* totalXp(learner)).toBe(before + earnedXp + badgeXp)
        }
      }),
    )

    it.effect('awards the badge of five passed exams with the fifth', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner([{ drawn: 1 }], 1)

        const badges = yield* Effect.forEach(Array.from({ length: 5 }), () =>
          finishWith(learner, ['A']).pipe(
            Effect.map(finished => finished.badges.map(badge => badge.code)),
          ),
        )

        expect(badges.map(codes => codes.includes(fivePassedMockExamsBadge))).toEqual([
          false,
          false,
          false,
          false,
          true,
        ])
      }),
    )

    it.effect('shares the daily limit across paths and renews it at Warsaw midnight', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner([{ drawn: 1 }], 1)

        const other = yield* publishExam({
          sections: [{ drawn: 1 }],
          passThreshold: 1,
          configuration: otherExamConfiguration,
        })

        yield* learner.client.Preparation.CompleteOnboarding({ payload: otherExamConfiguration })

        const onOtherPath = ExamLearner.onPath(learner, other.pathId)

        yield* finishWith(learner, [])
        yield* finishWith(learner, [])

        const first = yield* learner.start()
        const second = yield* onOtherPath.start()

        const together = yield* Effect.all(
          [learner.finish(first.id), onOtherPath.finish(second.id)],
          { concurrency: 'unbounded' },
        )

        expect(
          together.map(response => response.attempt.earnedXp).toSorted((a, b) => a - b),
        ).toEqual([0, 10])

        yield* ExamLearner.atMinute(11 * 60)

        expect((yield* finishWith(learner, [])).earnedXp).toBe(10)
      }),
    )

    it.effect('keeps the rewards of a timed-out exam with the attempt', () =>
      Effect.gen(function* () {
        const { learner } = yield* examLearner([{ drawn: 1 }], 1)
        const attempt = yield* startAndAnswer(learner, ['A'])

        yield* ExamLearner.atMinute(11)

        const expired = yield* learner.read(attempt.id)

        expect(expired?.badges.length).toBeGreaterThan(0)
        expect((yield* learner.history()).data[0]?.badges).toEqual(expired?.badges)
      }),
    )

    it.effect('counts a finished exam and each of its answers once in the statistics', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 2 }], 1)
        const failing = yield* newLearner(exam)
        const passed = yield* finishWith(learner, ['A', 'A'])
        const failed = yield* finishWith(failing, [])
        const key = { blueprintId: exam.blueprintId, version: exam.version }
        const studyDay = studyDayOf(catalogueTestTime).start

        yield* learner.finish(passed.id)

        expect(yield* dailyStatistics(key)).toEqual([
          {
            studyDay,
            finishedCount: 2,
            passedCount: 1,
            activeSeconds: passed.result!.activeSeconds + failed.result!.activeSeconds,
          },
        ])
        expect(yield* scoreStatistics(key)).toEqual([
          { studyDay, percent: 0, attemptCount: 1 },
          { studyDay, percent: 100, attemptCount: 1 },
        ])
        expect(
          yield* Effect.forEach(exam.sections[0]!.questions, question =>
            questionStatisticsOf(question.revisionId),
          ),
        ).toMatchObject(
          exam.sections[0]!.questions.map(() => [
            { mode: 'exam', assistance: 'none', studyDay, answerCount: 1, correctCount: 1 },
          ]),
        )
      }),
    )

    it.effect('reveals answers, explanations and notes only once the exam is finished', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 3 }], 2)
        const stranger = yield* newLearner(exam)
        const attempt = yield* startAndAnswer(learner, ['B'])
        const question = (yield* learner.question(attempt.id, 1))!

        expect((yield* learner.review(attempt.id)).data).toEqual([])

        yield* learner.finish(attempt.id)

        const first = yield* learner.review(attempt.id, { limit: PageLimit.make(2) })

        const second = yield* learner.review(attempt.id, {
          limit: PageLimit.make(2),
          cursor: first.meta.nextCursor!,
        })

        expect(first.data.map(row => row.position)).toEqual([1, 2])
        expect(first.data[0]).toMatchObject({
          body: question.body,
          selectedAnswerId: question.answers.find(answer => answer.text === 'B')!.id,
          correctAnswerId: question.answers.find(answer => answer.text === 'A')!.id,
          isFavorite: false,
          note: null,
          explanation: { content: { version: 1 } },
        })
        expect(second.data.map(row => row.position)).toEqual([3])
        expect(second.meta.hasMore).toBe(false)
        expect((yield* stranger.review(attempt.id)).data).toEqual([])
        expect(
          yield* Effect.flip(learner.review(attempt.id, { cursor: Cursor.make('invalid') })),
        ).toBeInstanceOf(InvalidRequest)
      }),
    )

    it.effect('reviews a question with its source references and explanation image', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 1, eligible: 0 }], 1)
        const { documentId } = exam.sections[0]!

        const content = [
          { type: 'paragraph', content: [{ type: 'text', text: 'Because A' }] },
          {
            type: 'image',
            attrs: { assetId: stairRiserHeightAssetId, alt: 'Stairs', caption: null },
          },
        ]

        yield* addExamQuestion(exam.pathId, documentId, {
          explanation: { version: 1, doc: { type: 'doc', content } },
          references: [
            { documentId, address: 'art:5', page: null, kind: 'direct_basis', isCritical: true },
          ],
        })

        const attempt = yield* learner.start()

        yield* learner.finish(attempt.id)

        const [reviewed] = (yield* learner.review(attempt.id)).data

        expect(reviewed?.explanation.assets).toEqual([
          { id: stairRiserHeightAssetId, url: expect.any(String) },
        ])
        expect(reviewed?.references).toMatchObject([
          { kind: 'direct_basis', address: 'art:5', document: { code: `test-${documentId}` } },
        ])
      }),
    )

    it.effect('pages through the finished exams of their owner, newest first', () =>
      Effect.gen(function* () {
        const { exam, learner } = yield* examLearner([{ drawn: 1 }], 1)
        const stranger = yield* newLearner(exam)
        const older = yield* finishWith(learner, [])

        yield* ExamLearner.atMinute(1)

        const newer = yield* finishWith(learner, [])
        const first = yield* learner.history({ limit: PageLimit.make(1) })

        const second = yield* learner.history({
          limit: PageLimit.make(1),
          cursor: first.meta.nextCursor!,
        })

        expect(first.data.map(row => row.id)).toEqual([newer.id])
        expect(first.meta.hasMore).toBe(true)
        expect(second.data.map(row => row.id)).toEqual([older.id])
        expect(second.meta.hasMore).toBe(false)
        expect((yield* stranger.history()).data).toEqual([])
      }),
    )
  })
})
