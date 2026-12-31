import { expect } from '@effect/vitest'
import {
  DailyQuestionCount,
  defaultDailyPlanSettingsVersion,
  dailyCountPlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import {
  type OralSelfAssessment,
  pathOralQuestionScope,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import { oralSessionQuizAnswers, oralSessionQuizzes } from '~backend/database/tables/oral-study.js'
import { UserLocks } from '~backend/modules/identity/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { addOralExamCheck } from '~backend/testing/OralExamContent.js'
import { lockTableWrites, overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as ChangeDailyPlanSettingsCommand from '../application/material/ChangeDailyPlanSettingsCommand.js'
import * as OpenDailyPlanCommand from '../application/material/OpenDailyPlanCommand.js'
import * as StartFavoritesSessionCommand from '../application/personal/StartFavoritesSessionCommand.js'
import * as AnswerQuizCheckCommand from '../application/quiz/AnswerQuizCheckCommand.js'
import * as StartSessionQuizCommand from '../application/quiz/StartSessionQuizCommand.js'
import * as EndStudySessionCommand from '../application/session/EndStudySessionCommand.js'
import * as StartStudySessionCommand from '../application/session/StartStudySessionCommand.js'
import * as SubmitSelfAssessmentCommand from '../application/session/SubmitSelfAssessmentCommand.js'
import * as StartReviewSessionCommand from '../application/StartReviewSessionCommand.js'
import { atDay, refusalOf, studyLearner } from './StudyLearner.js'

const count = QuestionCount.make(1)
const position = SessionQuestionPosition.make(1)

const holdingAccount = <A, E, R>(
  userId: Parameters<UserLocks['Service']['lockUser']>[0],
  waiting: Effect.Effect<A, E, R>,
) =>
  overlap(
    UserLocks.use(service => service.lockUser(userId)),
    waiting,
  )

integration('the locks of oral study', shared => {
  shared.layer(examRuntime)(it => {
    const learning = Effect.gen(function* () {
      const { learner, categoryId, pathId, questions } = yield* studyLearner(2)
      const owner = { userId: learner.userId, pathId }

      return { learner, categoryId, pathId, questions, owner }
    })

    const studying = Effect.gen(function* () {
      const known = yield* learning
      const session = yield* known.learner.start(known.categoryId)
      const question = (yield* known.learner.question(session.id, 1))!
      const key = { ...known.owner, sessionId: session.id }

      const submit = (selfAssessment: OralSelfAssessment) =>
        SubmitSelfAssessmentCommand.execute({
          ...key,
          position,
          oralRevisionId: question.oralRevisionId,
          selfAssessment,
        })

      return { ...known, session, key, submit }
    })

    it.effect('starts one study session of a category at a time', () =>
      Effect.gen(function* () {
        const { learner, owner, categoryId } = yield* learning
        const offered = (yield* learner.preview({ categoryId }))!

        const start = StartStudySessionCommand.execute({
          group: Option.none(),
          ...owner,
          categoryId,
          questionCount: offered.settings.defaultQuestionCount,
          questionScope: pathOralQuestionScope,
        })

        const [, refused] = yield* overlap(start, refusalOf(start))

        expect(refused).toBe('UnfinishedSessionExists')
      }),
    )

    it.effect('starts one review session at a time', () =>
      Effect.gen(function* () {
        const { learner, owner, categoryId } = yield* studying
        const session = (yield* learner.latest(categoryId))!

        yield* learner.assess(session.id, 1, 'hard')
        yield* atDay(60)

        const start = StartReviewSessionCommand.execute({
          ...owner,
          categoryId: Option.none(),
          questionCount: count,
          questionScope: pathOralQuestionScope,
        })

        const [, refused] = yield* overlap(start, refusalOf(start))

        expect(refused).toBe('UnfinishedSessionExists')
      }),
    )

    it.effect('starts one session of favourites at a time', () =>
      Effect.gen(function* () {
        const { learner, owner, questions } = yield* learning

        yield* learner.mark(questions[0]!.id)

        const start = StartFavoritesSessionCommand.execute({
          ...owner,
          categoryId: Option.none(),
          questionCount: count,
        })

        const [, refused] = yield* overlap(start, refusalOf(start))

        expect(refused).toBe('UnfinishedSessionExists')
      }),
    )

    it.effect('takes one of two assessments of a question given at once', () =>
      Effect.gen(function* () {
        const { submit } = yield* studying

        const [, refused] = yield* overlap(submit('easy'), refusalOf(submit('hard')))

        expect(refused).toBe('OralQuestionAlreadyAssessed')
      }),
    )

    it.effect('refuses an assessment in a session that is being ended', () =>
      Effect.gen(function* () {
        const { key, submit } = yield* studying

        const [, refused] = yield* overlap(
          EndStudySessionCommand.execute(key),
          refusalOf(submit('easy')),
        )

        expect(refused).toBe('SessionAlreadyEnded')
      }),
    )

    it.effect('ends a session after the other changes of the account', () =>
      Effect.gen(function* () {
        const { learner, key, session } = yield* studying

        yield* holdingAccount(key.userId, EndStudySessionCommand.execute(key))

        expect(yield* learner.summary(session.id)).not.toBeNull()
      }),
    )

    it.effect('opens the daily plan after the other changes of the account', () =>
      Effect.gen(function* () {
        const { owner } = yield* learning

        const [, plan] = yield* holdingAccount(owner.userId, OpenDailyPlanCommand.execute(owner))

        expect(plan).toMatchObject({ completedQuestionCount: 0 })
      }),
    )

    const finished = Effect.gen(function* () {
      const { learner, categoryId, pathId, questions } = yield* studyLearner(1)
      const check = yield* addOralExamCheck(questions[0]!)
      const { id } = yield* learner.start(categoryId)

      yield* learner.assess(id, 1)
      yield* learner.end(id)

      return { learner, check, key: { userId: learner.userId, pathId, sessionId: id } }
    })

    it.effect('draws one quiz for two starts made at once', () =>
      Effect.gen(function* () {
        const { key } = yield* finished
        const start = StartSessionQuizCommand.execute({ ...key, formats: ['single_choice'] })

        const [, [first, second]] = yield* overlapInTurn(
          lockTableWrites(oralSessionQuizzes),
          start,
          start,
        )

        expect(second.id).toBe(first.id)
      }),
    )

    it.effect('rewards a quiz answer sent twice at once one time', () =>
      Effect.gen(function* () {
        const { learner, check, key } = yield* finished

        yield* learner.startQuiz(key.sessionId)

        const answer = AnswerQuizCheckCommand.execute({
          ...key,
          position: OralQuizCheckPosition.make(1),
          optionIds: [check.rightOptionId],
        })

        const [, [first, second]] = yield* overlapInTurn(
          lockTableWrites(oralSessionQuizAnswers),
          answer,
          answer,
        )

        expect(first.awardedXp).toBeGreaterThan(0)
        expect(second.awardedXp).toBe(0)
        expect(second.check).toEqual(first.check)
      }),
    )

    it.effect('refuses the second of two changes of the daily plan made at once', () =>
      Effect.gen(function* () {
        const { owner } = yield* learning

        const change = (dailyQuestionCount: number) =>
          ChangeDailyPlanSettingsCommand.execute({
            ...owner,
            change: {
              preference: {
                mode: dailyCountPlanPreference,
                dailyQuestionCount: DailyQuestionCount.make(dailyQuestionCount),
              },
              expectedVersion: defaultDailyPlanSettingsVersion,
            },
          })

        const [, refused] = yield* overlap(change(1), refusalOf(change(2)))

        expect(refused).toBe('StaleDailyPlanSettings')
      }),
    )
  })
})
