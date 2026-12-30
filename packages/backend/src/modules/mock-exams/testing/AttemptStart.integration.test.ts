import { expect } from '@effect/vitest'
import {
  MockExamAttemptNotFound,
  MockExamRetryUnavailable,
  MockExamUnavailable,
} from '@inzpro/api-contracts/modules/mock-exams/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import {
  QuestionCount,
  type ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { examDocumentOutsidePath } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Random } from 'effect'
import { SecureRandom } from 'effect/crypto'
import {
  addExamDocument,
  addExamQuestion,
  assignBlueprint,
  examConfiguration,
  examlessConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
  publishBlueprintVersion,
  publishExam,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamBlueprintNotFound } from '../application/MockExamApplicationErrors.js'
import * as StartAttemptCommand from '../application/StartAttemptCommand.js'
import { InvalidExamBlueprint } from '../domain/MockExamErrors.js'
import { MockExamAccountData } from '../public.js'
import * as ExamLearner from './ExamLearner.js'

const startedExam = Effect.fnUntraced(function* (
  drawn: number,
  { eligible = drawn, passThreshold = 1 }: { eligible?: number; passThreshold?: number } = {},
) {
  const exam = yield* publishExam({ sections: [{ drawn, eligible }], passThreshold })
  const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

  return { exam, learner, attempt: yield* learner.start() }
})

const laterDraft = (documentId: ReferenceDocumentId, questionCount: number) => ({
  durationMinutes: ExamDurationMinutes.make(20),
  passThreshold: QuestionCount.make(1),
  sections: [
    {
      name: ExamSectionName.make('Later'),
      questionCount: QuestionCount.make(questionCount),
      documentIds: [documentId],
    },
  ],
})

integration('starting a mock exam', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('previews the blueprint of the path with the questions available to it', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({
          sections: [
            { drawn: 3, eligible: 4 },
            { drawn: 2, eligible: 3 },
          ],
          passThreshold: 3,
        })

        const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        expect(yield* learner.preview()).toMatchObject({
          qualificationPathId: exam.pathId,
          blueprint: {
            durationMinutes: 10,
            questionCount: 5,
            passThreshold: 3,
            sections: [
              { position: 1, name: 'Section 1', questionCount: 3, availableQuestionCount: 4 },
              { position: 2, name: 'Section 2', questionCount: 2, availableQuestionCount: 3 },
            ],
          },
          unavailableReason: null,
          unfinishedAttempt: null,
        })
      }),
    )

    it.effect('offers no exam on a path without a blueprint', () =>
      Effect.gen(function* () {
        const visitor = yield* ExamLearner.onboardedLearner(examlessConfiguration)
        const learner = ExamLearner.onPath(visitor, yield* pathOf(examlessConfiguration))

        expect(yield* learner.preview()).toMatchObject({
          blueprint: null,
          unavailableReason: 'no-blueprint',
        })
        expect(yield* Effect.flip(learner.start())).toMatchObject(
          new MockExamUnavailable({ reason: 'no-blueprint' }),
        )
      }),
    )

    it.effect('draws only published questions that were not withdrawn', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({
          sections: [{ drawn: 3, eligible: 4 }],
          passThreshold: 1,
        })

        const [section] = exam.sections
        const [withdrawn, alsoWithdrawn, ...valid] = section!.questions

        const unpublished = yield* addExamQuestion(exam.pathId, section!.documentId, {
          published: false,
        })

        yield* withdrawExamQuestion(withdrawn!.revisionId)

        const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
        const attempt = yield* learner.start()

        const drawn = (yield* learner.questions(attempt.id, 3)).map(question => question.questionId)

        expect(drawn).toHaveLength(3)
        expect(drawn).toEqual(
          expect.arrayContaining([alsoWithdrawn!.id, ...valid.map(question => question.id)]),
        )
        expect(drawn).not.toContain(unpublished.id)

        yield* learner.abandon(attempt.id)
        yield* withdrawExamQuestion(alsoWithdrawn!.revisionId)

        expect(yield* learner.preview()).toMatchObject({
          blueprint: { sections: [{ questionCount: 3, availableQuestionCount: 2 }] },
          unavailableReason: 'too-few-questions',
        })
        expect(yield* Effect.flip(learner.start())).toMatchObject(
          new MockExamUnavailable({ reason: 'too-few-questions' }),
        )
      }),
    )

    it.effect('requires written access on the path', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({ sections: [{ drawn: 1 }], passThreshold: 1 })

        const visitor = yield* ExamLearner.onboardedLearner({
          ...examConfiguration,
          accessScope: 'oral',
        })

        const learner = ExamLearner.onPath(visitor, exam.pathId)

        const refusals = yield* Effect.all([
          Effect.flip(learner.preview()),
          Effect.flip(learner.start()),
          Effect.flip(learner.latest()),
        ])

        expect(refusals).toMatchObject(refusals.map(() => new PathAccessDenied()))
      }),
    )

    it.effect('draws each section from its own documents and keeps the order it showed', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({
          sections: [
            { drawn: 3, eligible: 5 },
            { drawn: 2, eligible: 4 },
          ],
          passThreshold: 3,
        })

        const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
        const attempt = yield* learner.start()

        expect(attempt).toMatchObject({
          status: 'in-progress',
          passThreshold: 3,
          questionCount: 5,
          sections: [
            { position: 1, questionCount: 3 },
            { position: 2, questionCount: 2 },
          ],
        })

        const questions = yield* learner.questions(attempt.id, 5)

        expect(new Set(questions.map(question => question.questionId)).size).toBe(5)
        expect(questions.filter(question => question.section === 2)).toHaveLength(2)
        expect(
          questions.every(question =>
            exam.sections[question.section - 1]!.questions.some(
              ({ id }) => id === question.questionId,
            ),
          ),
        ).toBe(true)
        expect(yield* learner.questions(attempt.id, 5)).toEqual(questions)
        expect(yield* learner.question(attempt.id, 6)).toBeNull()
      }),
    )

    it.effect('draws other questions, mixes the sections and shuffles the options each time', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({
          sections: [
            { drawn: 3, eligible: 6 },
            { drawn: 3, eligible: 6 },
          ],
          passThreshold: 3,
        })

        const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        const draws = yield* Effect.forEach(['first', 'second', 'third', 'fourth'], seed =>
          Effect.gen(function* () {
            const { attempt } = yield* StartAttemptCommand.execute({
              userId: learner.userId,
              pathId: exam.pathId,
            }).pipe(Random.withSeed(seed))

            const questions = yield* learner.questions(attempt.id, 6)

            yield* learner.abandon(attempt.id)

            return questions
          }),
        )

        const chosen = draws.map(questions =>
          questions
            .map(question => question.questionId)
            .toSorted()
            .join(),
        )

        const sectionOrders = draws.map(questions =>
          questions.map(question => question.section).join(''),
        )

        const optionOrders = draws.flat().map(question => ({
          questionId: question.questionId,
          order: question.answers.map(answer => answer.text).join(''),
        }))

        expect(new Set(chosen).size).toBeGreaterThan(1)
        expect(sectionOrders.some(order => order !== '111222')).toBe(true)
        expect(
          optionOrders.every(({ order }) => Array.from(order).toSorted().join('') === 'ABC'),
        ).toBe(true)
        expect(new Set(optionOrders.map(({ order }) => order)).size).toBeGreaterThan(1)
      }),
    )

    it.effect('sends neither correctness nor study material while the exam runs', () =>
      Effect.gen(function* () {
        const { learner, attempt, exam } = yield* startedExam(1)

        const bodies = yield* Effect.forEach(['', '/questions/1'], suffix =>
          Effect.promise(async () => {
            const url = `/api/v1/mock-exams/paths/${exam.pathId}/attempts/${attempt.id}${suffix}`
            const response = await learner.jar.fetch(new URL(url, learner.baseUrl))

            return response.text()
          }),
        )

        expect(bodies.join()).not.toMatch(/isCorrect|correctAnswerId|explanation|references|note/)
      }),
    )

    it.effect('returns the unfinished attempt instead of starting another', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam(2, { eligible: 4 })

        const again = yield* learner.start()

        expect(again).toEqual(attempt)
        expect((yield* learner.preview()).unfinishedAttempt).toMatchObject({
          id: attempt.id,
          status: 'in-progress',
          result: null,
          badges: [],
        })
      }),
    )

    it.effect('creates one attempt for two starts at the same moment', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({ sections: [{ drawn: 2 }], passThreshold: 1 })
        const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        const [first, second] = yield* Effect.all([learner.start(), learner.start()], {
          concurrency: 'unbounded',
        })

        expect(second.id).toBe(first.id)
      }),
    )

    it.effect('keeps a started attempt on its version when a newer one is published', () =>
      Effect.gen(function* () {
        const { exam, learner, attempt } = yield* startedExam(2, { eligible: 4 })

        yield* publishBlueprintVersion(
          exam.blueprintId,
          laterDraft(exam.sections[0]!.documentId, 3),
        )

        const later = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        expect(yield* later.start()).toMatchObject({
          durationMinutes: 20,
          sections: [{ name: 'Later', questionCount: 3 }],
        })
        expect(yield* learner.read(attempt.id)).toMatchObject({
          durationMinutes: 10,
          sections: [{ questionCount: 2 }],
        })
      }),
    )

    it.effect('shows an attempt to its owner only', () =>
      Effect.gen(function* () {
        const { exam, attempt } = yield* startedExam(1)
        const other = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        expect(yield* other.read(attempt.id)).toBeNull()
        expect(yield* other.question(attempt.id, 1)).toBeNull()
        expect(yield* other.latest()).toBeNull()
        expect((yield* other.review(attempt.id)).data).toEqual([])
        expect((yield* other.history()).data).toEqual([])
      }),
    )

    it.effect('does not show an attempt under another path of its owner', () =>
      Effect.gen(function* () {
        const { learner, attempt } = yield* startedExam(1)
        const otherPath = yield* pathOf(otherExamConfiguration)

        yield* learner.client.Preparation.CompleteOnboarding({ payload: otherExamConfiguration })

        const onOtherPath = ExamLearner.onPath(learner, otherPath)

        expect(yield* onOtherPath.read(attempt.id)).toBeNull()
        expect(yield* Effect.flip(onOtherPath.abandon(attempt.id))).toEqual(
          new MockExamAttemptNotFound(),
        )
      }),
    )

    it.effect('forgets the attempts of one learner on a path reset and keeps those of others', () =>
      Effect.gen(function* () {
        const { exam, learner, attempt } = yield* startedExam(1)
        const other = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)
        const kept = yield* other.start()

        yield* MockExamAccountData.use(mockExamAccountData =>
          mockExamAccountData.resetPath(learner.userId, exam.pathId),
        )

        expect(yield* learner.read(attempt.id)).toBeNull()
        expect(yield* other.read(kept.id)).toEqual(kept)
      }),
    )

    it.effect('returns the newest attempt, as reading it by identifier does', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({ sections: [{ drawn: 2 }], passThreshold: 1 })
        const learner = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        expect(yield* learner.latest()).toBeNull()

        const first = yield* learner.start()

        yield* learner.abandon(first.id)

        const second = yield* learner.start()

        expect(yield* learner.latest()).toEqual(yield* learner.read(second.id))
      }),
    )

    it.effect('refuses a blueprint version or assignment a path lacks documents for', () =>
      Effect.gen(function* () {
        const exam = yield* publishExam({ sections: [{ drawn: 1 }], passThreshold: 1 })
        const elsewhere = yield* pathOf(otherExamConfiguration)
        const outside = yield* addExamDocument(elsewhere)

        const refused = yield* Effect.flip(
          publishBlueprintVersion(exam.blueprintId, laterDraft(outside, 1)),
        )

        const unassignable = yield* Effect.flip(assignBlueprint(exam.blueprintId, elsewhere))

        const unknown = ExamBlueprintId.make(
          yield* SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()),
        )

        expect([refused, unassignable]).toEqual([
          new InvalidExamBlueprint({ reason: examDocumentOutsidePath }),
          new InvalidExamBlueprint({ reason: examDocumentOutsidePath }),
        ])
        expect(yield* Effect.flip(assignBlueprint(unknown, elsewhere))).toEqual(
          new ExamBlueprintNotFound(),
        )
      }),
    )

    it.effect('retries the missed questions until every one has been answered correctly', () =>
      Effect.gen(function* () {
        const { exam, learner, attempt } = yield* startedExam(3, { passThreshold: 2 })
        const [right, wrong, unanswered] = yield* learner.questions(attempt.id, 3)

        yield* learner.answer(attempt.id, right!.position, 'A')
        yield* learner.answer(attempt.id, wrong!.position, 'B')

        const original = (yield* learner.finish(attempt.id)).attempt

        expect(original).toMatchObject({ retryQuestionCount: 2, result: { passed: false } })

        const other = ExamLearner.onPath(yield* ExamLearner.onboardedLearner(), exam.pathId)

        const noRetry = new MockExamRetryUnavailable({ reason: 'no-retry-questions' })

        expect(yield* Effect.flip(other.retry(attempt.id))).toMatchObject(noRetry)

        const firstRetry = yield* learner.retry(attempt.id)

        expect(firstRetry).toMatchObject({
          retryOf: attempt.id,
          questionCount: 2,
          passThreshold: 2,
        })
        expect((yield* learner.retry(attempt.id)).id).toBe(firstRetry.id)

        const missed = yield* learner.questions(firstRetry.id, 2)

        expect(missed.map(question => question.questionId)).toEqual([
          wrong!.questionId,
          unanswered!.questionId,
        ])
        expect(missed.map(question => question.selectedAnswerId)).toEqual([null, null])

        yield* learner.answer(firstRetry.id, 1, 'A')

        expect((yield* learner.finish(firstRetry.id)).attempt).toMatchObject({
          retryQuestionCount: 1,
          result: { passed: false },
        })
        expect(yield* learner.read(attempt.id)).toMatchObject({ retryQuestionCount: 0 })
        expect(yield* Effect.flip(learner.retry(attempt.id))).toMatchObject(noRetry)

        const secondRetry = yield* learner.retry(firstRetry.id)

        expect(secondRetry).toMatchObject({ questionCount: 1, passThreshold: 1 })

        yield* learner.answer(secondRetry.id, 1, 'A')

        expect((yield* learner.finish(secondRetry.id)).attempt).toMatchObject({
          retryQuestionCount: 0,
          result: { passed: true },
        })
        expect(yield* Effect.flip(learner.retry(secondRetry.id))).toMatchObject(noRetry)
        expect((yield* learner.read(attempt.id))?.result).toEqual(original.result)
      }),
    )
  })
})
