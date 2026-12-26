import { expect } from '@effect/vitest'
import {
  DailyQuestionCount,
  defaultDailyPlanSettingsVersion,
  dailyCountPlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Effect, Option } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as ChangeDailyPlanSettingsCommand from '../application/material/ChangeDailyPlanSettingsCommand.js'
import * as OpenDailyPlanCommand from '../application/material/OpenDailyPlanCommand.js'
import * as StartFavoritesSessionCommand from '../application/personal/StartFavoritesSessionCommand.js'
import { StudySessionRepository } from '../application/ports/StudySessionRepository.js'
import * as EndStudySessionCommand from '../application/session/EndStudySessionCommand.js'
import * as OpenAssistanceCommand from '../application/session/OpenAssistanceCommand.js'
import * as StartStudySessionCommand from '../application/session/StartStudySessionCommand.js'
import * as SubmitAnswerCommand from '../application/session/SubmitAnswerCommand.js'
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

integration('the locks of written study', shared => {
  shared.layer(examRuntime)(it => {
    const learning = Effect.gen(function* () {
      const { learner, documentId, pathId, questions } = yield* studyLearner(2)
      const owner = { userId: learner.userId, pathId }

      return { learner, documentId, pathId, questions, owner }
    })

    const studying = Effect.gen(function* () {
      const known = yield* learning
      const session = yield* known.learner.start(known.documentId)
      const question = (yield* known.learner.question(session.id, 1))!
      const key = { ...known.owner, sessionId: session.id }

      const submit = (isCorrect: boolean) =>
        SubmitAnswerCommand.execute({
          ...key,
          position,
          questionRevisionId: question.questionRevisionId,
          answerId: question.answers.find(option => option.isCorrect === isCorrect)!.id,
        })

      return { ...known, session, key, submit }
    })

    it.effect('starts one study session of a document at a time', () =>
      Effect.gen(function* () {
        const { learner, owner, documentId } = yield* learning
        const offered = (yield* learner.preview({ documentId }))!

        const start = StartStudySessionCommand.execute({
          ...owner,
          documentId,
          questionCount: offered.settings.defaultQuestionCount,
          questionSelection: offered.questionSelection,
        })

        const [, refused] = yield* overlap(start, refusalOf(start))

        expect(refused).toBe('UnfinishedSessionExists')
      }),
    )

    it.effect('starts one review session at a time', () =>
      Effect.gen(function* () {
        const { learner, owner, documentId } = yield* studying
        const session = (yield* learner.latest(documentId))!

        yield* learner.answer(session.id, 1, false)
        yield* atDay(30)

        const start = StartReviewSessionCommand.execute({
          ...owner,
          documentId: Option.none(),
          questionCount: count,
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
          documentId: Option.none(),
          questionCount: count,
        })

        const [, refused] = yield* overlap(start, refusalOf(start))

        expect(refused).toBe('UnfinishedSessionExists')
      }),
    )

    it.effect('takes one of two answers to a question given at once', () =>
      Effect.gen(function* () {
        const { submit } = yield* studying

        const [, refused] = yield* overlap(submit(true), refusalOf(submit(false)))

        expect(refused).toBe('QuestionAlreadyAnswered')
      }),
    )

    it.effect('refuses an answer to a session that is being ended', () =>
      Effect.gen(function* () {
        const { key, submit } = yield* studying

        const [, refused] = yield* overlap(
          EndStudySessionCommand.execute(key),
          refusalOf(submit(true)),
        )

        expect(refused).toBe('SessionAlreadyEnded')
      }),
    )

    it.effect('marks no assistance on a question that is being answered', () =>
      Effect.gen(function* () {
        const { key, submit } = yield* studying
        const studySessionRepository = yield* StudySessionRepository

        yield* overlap(
          submit(true),
          OpenAssistanceCommand.execute({ ...key, position, kind: 'explanation' }),
        )

        const stored = yield* studySessionRepository.find(key, Option.none())

        expect(Option.getOrThrow(stored).questions[0]).toMatchObject({
          explanationOpenedAt: Option.none(),
        })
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
