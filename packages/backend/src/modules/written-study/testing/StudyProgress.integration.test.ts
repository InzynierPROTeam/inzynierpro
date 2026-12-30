import { expect } from '@effect/vitest'
import { utcIsoDateTimeToDateTimeUtc, UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  DailyPlanSettingsVersion,
  DailyQuestionCount,
  defaultDailyPlanSettingsVersion,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import {
  cosmeticChange,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  firstDailyPlanBadge,
  firstWrittenSessionBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'
import { stairRiserHeightAssetId } from '~backend/seed/ContentAssets.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import {
  addExamDocument,
  addExamQuestion,
  archiveExamPath,
  attachExamQuestion,
  examConfiguration,
  examlessConfiguration,
  examRuntime,
  publishExamRevision,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import {
  answerOptionStatisticsOf,
  questionStatisticsOf,
} from '~backend/testing/WrittenStudyStatements.js'

import * as StudyLearner from './StudyLearner.js'

const signedUrl: unknown = expect.stringContaining('Signature')

const { studyLearner, material, learnerOn, atDay } = StudyLearner

const roundMaterial = (questionCount: number) => material(questionCount, examlessConfiguration)

const roundLearner = Effect.fnUntraced(function* (questionCount: number) {
  const content = yield* roundMaterial(questionCount)
  const learner = yield* learnerOn(content.pathId, examlessConfiguration)

  yield* learner.coverOthers(content.documentId)

  return { ...content, learner }
})

const atInstant = (instant: DateTime.Utc) =>
  BusinessClock.use(businessClock => businessClock.set(instant))

const coveredOf = ({ learner, documentId }: Effect.Success<ReturnType<typeof studyLearner>>) =>
  Effect.map(learner.preview({ documentId }), preview => preview!.document.completedQuestionCount)

const xpOf = (learner: Effect.Success<ReturnType<typeof learnerOn>>) =>
  learner.client.LearningXp.GetLearningXp()

const fixedCount = (count: number) => ({
  mode: 'daily_count' as const,
  dailyQuestionCount: DailyQuestionCount.make(count),
})

integration('progress from written study', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('lists documents with private coverage that archiving keeps', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(2)
        const { learner, documentId, pathId } = fixture
        const stranger = yield* learnerOn(pathId)
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)

        const own = (yield* learner.documents()).find(({ id }) => id === documentId)

        expect(own).toMatchObject({ availableQuestionCount: 2, completedQuestionCount: 1 })
        expect((yield* stranger.documents()).find(({ id }) => id === documentId)).toMatchObject({
          completedQuestionCount: 0,
        })
        expect(
          yield* learner.study.GetDocument({ params: { ...learner.path, documentId } }),
        ).toEqual({ document: own })

        yield* archiveExamPath(learner.userId, pathId)

        expect(yield* StudyLearner.refusalOf(learner.documents())).toBe('PathAccessDenied')

        yield* learner.client.Preparation.RestorePath({ params: { qualificationPathId: pathId } })

        expect((yield* learner.documents()).find(({ id }) => id === documentId)).toEqual(own)
      }),
    )

    it.effect('offers the pool without drafts or withdrawals and a count above 25', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(27)

        yield* addExamQuestion(pathId, documentId, { published: false })
        yield* withdrawExamQuestion(questions[0]!.revisionId)

        expect(yield* learner.preview({ documentId })).toMatchObject({
          availableQuestionCount: 26,
          settings: { canChangeQuestionCount: true, minimumQuestionCount: 1 },
        })

        yield* withdrawExamQuestion(questions[1]!.revisionId)

        expect(yield* learner.preview({ documentId })).toMatchObject({
          availableQuestionCount: 25,
          settings: { canChangeQuestionCount: false, minimumQuestionCount: 25 },
        })
      }),
    )

    it.effect('continues from a document until it is covered, then moves on', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId } = yield* roundLearner(1)
        const next = yield* roundMaterial(1)
        const sourceOnly = yield* addExamDocument(pathId)

        expect((yield* learner.preview({ fromDocumentId: documentId }))!.document.id).toBe(
          documentId,
        )

        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)

        expect((yield* learner.preview({ fromDocumentId: documentId }))!.document.id).toBe(
          next.documentId,
        )
        expect((yield* learner.documents()).map(({ id }) => id)).not.toContain(sourceOnly)
      }),
    )

    it.effect('starts a new round once the whole path is covered, also under concurrency', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* roundLearner(2)
        const session = yield* learner.start(documentId)

        const answers = yield* Effect.all(
          [learner.answer(session.id, 1), learner.answer(session.id, 2)],
          { concurrency: 'unbounded' },
        )

        expect(answers.filter(({ rewards }) => rewards.roundReward !== null)).toHaveLength(1)
        expect(yield* learner.preview({ documentId })).toMatchObject({
          document: { completedQuestionCount: 0 },
          questionSelection: 'uncovered',
        })
        expect((yield* learner.preview({ fromDocumentId: documentId }))!.document.id).not.toBe(
          documentId,
        )
      }),
    )

    it.effect('marks the day done when the round closes and plans the new round the next day', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* roundLearner(2)
        const session = yield* learner.start(documentId)

        yield* learner.plan()
        yield* learner.answerAll(session.id, 2)

        expect(yield* learner.plan()).toMatchObject({
          status: 'round_completed',
          targetQuestionCount: 0,
        })

        yield* atDay(1)

        const next = (yield* learner.plan())!

        expect(next).toMatchObject({ completedQuestionCount: 0, questionsBehindPace: 0 })
        expect(next.status).not.toBe('round_completed')
      }),
    )

    it.effect('counts a question added in the round and ignores a withdrawn one', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* roundLearner(2)
        const session = yield* learner.start(documentId)

        yield* addExamQuestion(pathId, documentId)

        const first = yield* learner.answer(session.id, 1)

        expect((yield* learner.answer(session.id, 2)).rewards.roundReward).toBeNull()
        expect(first.rewards.roundReward).toBeNull()

        yield* learner.end(session.id)
        yield* withdrawExamQuestion(questions[0]!.revisionId)

        const next = yield* learner.start(documentId)

        expect((yield* learner.answer(next.id, 1)).rewards.roundReward).not.toBeNull()
      }),
    )

    it.effect('grants a round completed by a withdrawal with the next regular answer', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* roundLearner(2)
        const session = yield* learner.start(documentId)
        const drawn = (yield* learner.question(session.id, 1))!

        expect((yield* learner.answer(session.id, 1)).rewards.roundReward).toBeNull()

        yield* learner.end(session.id)
        yield* withdrawExamQuestion(questions.find(({ id }) => id !== drawn.questionId)!.revisionId)

        const next = yield* learner.start(documentId)
        const answered = yield* learner.answer(next.id, 1)

        expect(answered.rewards.roundReward).not.toBeNull()
        expect((yield* learner.preview({ documentId }))!.document.completedQuestionCount).toBe(1)
      }),
    )

    it.effect('uncovers a substantively revised question and not a cosmetically revised one', () =>
      Effect.gen(function* () {
        const fixture = yield* studyLearner(2)
        const { learner, documentId, questions } = fixture
        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)
        yield* learner.answer(session.id, 2)
        yield* publishExamRevision(questions[0]!.id, cosmeticChange)

        expect(yield* coveredOf(fixture)).toBe(2)

        yield* publishExamRevision(questions[1]!.id, substantiveChange)

        expect(yield* coveredOf(fixture)).toBe(1)
      }),
    )

    it.effect('freezes the target for the day and counts only answers that cover', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(3)

        yield* learner.changePlan({
          preference: fixedCount(2),
          expectedVersion: defaultDailyPlanSettingsVersion,
        })

        expect(yield* learner.plan()).toMatchObject({
          targetQuestionCount: 2,
          completedQuestionCount: 0,
        })

        yield* learner.mark(questions[0]!.id)

        const favorites = yield* learner.startFavorites()

        yield* learner.answer(favorites.id, 1)

        expect(yield* learner.plan()).toMatchObject({ completedQuestionCount: 0 })

        const session = yield* learner.start(documentId)

        yield* learner.answer(session.id, 1)

        const reached = yield* learner.answer(session.id, 2)

        expect(reached.rewards.badges.map(({ code }) => code)).toContain(firstDailyPlanBadge)

        yield* learner.answer(session.id, 3)

        expect(yield* learner.plan()).toMatchObject({
          targetQuestionCount: 2,
          completedQuestionCount: 3,
        })
      }),
    )

    it.effect('recomputes the target only for a deliberate, current, valid change', () =>
      Effect.gen(function* () {
        const { learner } = yield* studyLearner(2)
        const first = yield* learner.plan()

        if (first.status === 'no_material' || first.status === 'exam_passed') {
          return yield* Effect.die(new Error('Expected a scheduled plan'))
        }

        const changed = yield* learner.changePlan({
          preference: fixedCount(1),
          expectedVersion: defaultDailyPlanSettingsVersion,
        })

        expect(changed).toMatchObject({ targetQuestionCount: 1, settings: { version: 2 } })
        expect(
          yield* learner.changePlan({
            preference: fixedCount(1),
            expectedVersion: defaultDailyPlanSettingsVersion,
          }),
        ).toEqual(changed)

        const change = (preference: Parameters<typeof learner.changePlan>[0]['preference']) =>
          StudyLearner.refusalOf(
            learner.changePlan({ preference, expectedVersion: defaultDailyPlanSettingsVersion }),
          )

        expect(yield* change(fixedCount(2))).toBe('DailyPlanSettingsConflict')
        expect(
          yield* StudyLearner.refusalOf(
            learner.changePlan({
              preference: { mode: 'target_date', targetDate: first.examDate },
              expectedVersion: DailyPlanSettingsVersion.make(2),
            }),
          ),
        ).toBe('InvalidDailyPlanSettings')

        const today = studyDayOf(yield* DateTime.now).start

        const own = yield* learner.changePlan({
          preference: {
            mode: 'target_date',
            targetDate: UtcIsoDateTime.make(DateTime.formatIso(today)),
          },
          expectedVersion: DailyPlanSettingsVersion.make(2),
        })

        expect(own).toMatchObject({ targetDate: DateTime.formatIso(today) })

        const restored = yield* learner.changePlan({
          preference: first.settings.preference,
          expectedVersion: DailyPlanSettingsVersion.make(3),
        })

        expect(restored).toMatchObject({ targetDate: first.targetDate })
      }),
    )

    it.effect('has no target on the exam day and refuses a learner without written access', () =>
      Effect.gen(function* () {
        const { learner, pathId } = yield* studyLearner(1)
        const plan = yield* learner.plan()

        if (plan.status === 'no_material' || plan.status === 'exam_passed') {
          return yield* Effect.die(new Error('Expected a scheduled plan'))
        }

        const examDay = utcIsoDateTimeToDateTimeUtc(plan.examDate)

        yield* atInstant(DateTime.add(examDay, { hours: 12 }))

        expect(yield* learner.plan()).toMatchObject({
          daysUntilExam: 0,
          targetQuestionCount: 0,
          questionsBehindPace: 0,
        })

        yield* atInstant(DateTime.add(examDay, { hours: 36 }))

        expect(yield* learner.plan()).toMatchObject({ status: 'exam_passed' })

        yield* atDay(0)

        const oralOnly = yield* learnerOn(pathId, {
          ...examConfiguration,
          accessScope: 'oral',
        })

        expect(yield* StudyLearner.refusalOf(oralOnly.plan())).toBe('PathAccessDenied')
      }),
    )

    it.effect('awards a question once per Warsaw day, beside the first session badge', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(1)

        const answerInNewSession = Effect.gen(function* () {
          const session = yield* learner.start(documentId)
          const answered = yield* learner.answer(session.id, 1)
          const ended = yield* learner.end(session.id)

          return { answered, ended }
        })

        const first = yield* answerInNewSession

        expect(first.answered.awardedXp).toBe(3)
        expect(first.ended.rewards.badges.map(({ code }) => code)).toContain(
          firstWrittenSessionBadge,
        )
        expect((yield* answerInNewSession).answered.awardedXp).toBe(0)

        yield* atDay(1)

        expect((yield* answerInNewSession).answered.awardedXp).toBe(3)
      }),
    )

    it.effect('adds one XP to a due review and shows the awards in the account total', () =>
      Effect.gen(function* () {
        const { learner, documentId } = yield* studyLearner(1)
        const session = yield* learner.start(documentId)
        const studied = yield* learner.answer(session.id, 1)

        yield* atDay(60)

        const review = yield* learner.startReview()
        const reviewed = yield* learner.answer(review.id, 1)

        expect([studied.awardedXp, reviewed.awardedXp]).toEqual([3, 4])
        expect((yield* xpOf(learner)).total).toBeGreaterThanOrEqual(7)
      }),
    )

    it.effect('awards a question shared by two paths once a day', () =>
      Effect.gen(function* () {
        const { learner, documentId, questions } = yield* studyLearner(1)

        yield* learner.client.Preparation.CompleteOnboarding({
          payload: StudyLearner.otherPathConfiguration,
        })

        const other = yield* material(0, StudyLearner.otherPathConfiguration)

        yield* attachExamQuestion(other.pathId, documentId, questions[0]!.id)

        const onFirst = yield* learner.start(documentId)

        const onSecond = yield* learner.study.StartSession({
          params: { qualificationPathId: other.pathId },
          payload: {
            documentId,
            questionCount: QuestionCount.make(1),
            questionSelection: 'uncovered',
          },
        })

        const first = (yield* learner.question(onFirst.id, 1))!

        const answerOn = (qualificationPathId: typeof other.pathId, sessionId: typeof onFirst.id) =>
          learner.study.SubmitSessionAnswer({
            params: { qualificationPathId, sessionId, position: SessionQuestionPosition.make(1) },
            payload: {
              questionRevisionId: first.questionRevisionId,
              answerId: first.answers.find(answer => answer.isCorrect)!.id,
            },
          })

        const answers = yield* Effect.all(
          [answerOn(learner.pathId, onFirst.id), answerOn(other.pathId, onSecond.id)],
          { concurrency: 'unbounded' },
        )

        expect(answers.map(({ awardedXp }) => awardedXp).toSorted((a, b) => a - b)).toEqual([0, 3])
      }),
    )

    it.effect('adds answers to anonymous statistics per revision, assistance and option', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(1)
        const second = yield* learnerOn(pathId)
        const session = yield* learner.start(documentId)
        const assisted = yield* second.start(documentId)

        yield* learner.answer(session.id, 1)
        yield* second.open(assisted.id, 1, 'explanation')
        yield* second.answer(assisted.id, 1, false)

        const revisionId = questions[0]!.revisionId
        const studyDay = studyDayOf(yield* DateTime.now).start
        const row = { mode: studyMode, studyDay }

        expect(yield* questionStatisticsOf(revisionId)).toEqual([
          {
            ...row,
            assistance: 'explanation',
            answerCount: 1,
            correctCount: 0,
          },
          { ...row, assistance: 'none', answerCount: 1, correctCount: 1 },
        ])
        expect(
          (yield* answerOptionStatisticsOf(revisionId)).map(({ selectionCount }) => selectionCount),
        ).toEqual([1, 1])
      }),
    )

    it.effect('counts answers on either side of Warsaw midnight on separate days', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(1)
        const second = yield* learnerOn(pathId)
        const midnight = DateTime.add(studyDayOf(yield* DateTime.now).start, { days: 1 })

        const answerAt = (who: typeof learner, instant: DateTime.Utc) =>
          Effect.gen(function* () {
            yield* atInstant(instant)

            const session = yield* who.start(documentId)

            yield* who.answer(session.id, 1)
          })

        yield* answerAt(learner, DateTime.subtract(midnight, { minutes: 1 }))
        yield* answerAt(second, DateTime.add(midnight, { minutes: 1 }))

        expect(yield* questionStatisticsOf(questions[0]!.revisionId)).toHaveLength(2)
      }),
    )

    it.effect('shows the explanation with signed assets and its resolved references', () =>
      Effect.gen(function* () {
        const { learner, documentId, pathId, questions } = yield* studyLearner(0)

        const content = [
          ...paragraphs('See').doc.content,
          {
            type: 'image',
            attrs: { assetId: stairRiserHeightAssetId, alt: 'Stairs', caption: null },
          },
        ]

        yield* addExamQuestion(pathId, documentId, {
          explanation: { version: 1, doc: { type: 'doc', content } },
          references: [
            { documentId, address: 'art:5', page: null, kind: 'direct_basis', isCritical: true },
          ],
        })

        const session = yield* learner.start(documentId)
        const shown = (yield* learner.question(session.id, 1))!

        expect(questions).toEqual([])
        expect(shown.explanation.assets).toEqual([{ id: stairRiserHeightAssetId, url: signedUrl }])
        expect(shown.references).toMatchObject([
          { kind: 'direct_basis', address: 'art:5', document: { code: `test-${documentId}` } },
        ])
        expect((yield* learner.answer(session.id, 1)).question.references).toEqual(shown.references)
        expect(yield* learner.details(shown.questionId)).toMatchObject({
          references: shown.references,
        })
      }),
    )
  })
})
