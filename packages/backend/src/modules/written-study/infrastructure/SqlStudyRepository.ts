import {
  dailyCountPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Layer, Option, Predicate } from 'effect'
import { SqlClient } from 'effect/sql'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import { WrittenEvidenceSource } from '~backend/modules/written-study/domain/ReviewStateModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeDailyPlanStatements } from './DailyPlanStatements.js'
import { makeFavoriteStatements } from './FavoritesStatements.js'
import { makeMaterialStatements } from './MaterialStatements.js'
import { makeNoteStatements } from './NotesStatements.js'
import { makeReviewStatements } from './ReviewStatements.js'
import { makeSessionStatements } from './SessionStatements.js'
import { makeStatisticsStatements } from './StatisticsStatements.js'

export const layer = Layer.effect(
  StudyRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const dailyPlans = makeDailyPlanStatements(sql)
    const favorites = makeFavoriteStatements(sql)
    const material = makeMaterialStatements(sql)
    const notes = makeNoteStatements(sql)
    const reviews = makeReviewStatements(sql)
    const sessions = makeSessionStatements(sql)
    const statistics = makeStatisticsStatements(sql)

    return StudyRepository.of({
      createSession: Effect.fn('StudyRepository.createSession')(function* (session) {
        const created = yield* sessions.createSession({
          userId: session.userId,
          qualificationPathId: session.qualificationPathId,
          kind: session.kind,
          documentId: session.documentId,
          userExamGoalVersion: session.goalVersion,
          questionCount: QuestionCount.make(session.questions.length),
        })

        const id = created.id

        const questions = session.questions.map((question, index) => ({
          studySessionId: id,
          position: SessionQuestionPosition.make(index + 1),
          questionId: question.questionId,
          questionRevisionId: question.questionRevisionId,
        }))

        const options = session.questions.flatMap((question, index) =>
          question.answerIds.map((answerId, optionIndex) => ({
            studySessionId: id,
            position: index + 1,
            questionRevisionId: question.questionRevisionId,
            optionPosition: optionIndex + 1,
            questionAnswerId: answerId,
          })),
        )

        if (Arr.isReadonlyArrayNonEmpty(questions)) {
          yield* sessions.addQuestions(questions)
        }

        if (Arr.isReadonlyArrayNonEmpty(options)) {
          yield* sessions.addAnswerOptions(options)
        }

        return created
      }, InfrastructureError.wrap('StudyRepository')),
      markFavorite: Effect.fn('StudyRepository.markFavorite')(
        (userId, questionId) => favorites.mark({ userId, questionId }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      unmarkFavorite: Effect.fn('StudyRepository.unmarkFavorite')(
        (userId, questionId) => favorites.unmark({ userId, questionId }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      recordExplanationOpening: Effect.fn('StudyRepository.recordExplanationOpening')(function* (
        sessionId,
        position,
      ) {
        const { openedAt } = yield* sessions.openExplanation({ sessionId, position })

        return openedAt
      }, InfrastructureError.wrap('StudyRepository')),
      recordNoteOpening: Effect.fn('StudyRepository.recordNoteOpening')(function* (
        sessionId,
        position,
      ) {
        const { openedAt } = yield* sessions.openNote({ sessionId, position })

        return openedAt
      }, InfrastructureError.wrap('StudyRepository')),
      saveNote: Effect.fn('StudyRepository.saveNote')(
        (userId, questionId, text) => notes.save({ userId, questionId, text }),
        Effect.mapError(
          error =>
            new InfrastructureError({
              service: 'StudyRepository',
              cause: Predicate.isTagged(error, 'SqlError') ? error.reason._tag : error._tag,
            }),
        ),
      ),
      clearNote: Effect.fn('StudyRepository.clearNote')(
        (userId, questionId) => notes.clear({ userId, questionId }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      recordAnswer: Effect.fn('StudyRepository.recordAnswer')(
        answer =>
          sessions.addAnswer({
            studySessionId: answer.sessionId,
            position: answer.position,
            questionRevisionId: answer.questionRevisionId,
            questionAnswerId: answer.answerId,
            isCorrect: answer.isCorrect,
            isAssisted: answer.isAssisted,
          }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      recordLearningEvent: Effect.fn('StudyRepository.recordLearningEvent')(function* (
        evidence,
        context,
      ) {
        const source = WrittenEvidenceSource.$match(evidence.source, {
          StudySessionAnswer: ({ sessionId, position }) => ({
            studySessionId: Option.some(sessionId),
            position: Option.some(position),
            mockExamAttemptId: Option.none(),
            attemptPosition: Option.none(),
          }),
          MockExamAnswer: ({ attemptId, position }) => ({
            studySessionId: Option.none(),
            position: Option.none(),
            mockExamAttemptId: Option.some(attemptId),
            attemptPosition: Option.some(position),
          }),
        })

        const event = yield* reviews.addLearningEvent({
          userId: evidence.userId,
          qualificationPathId: evidence.qualificationPathId,
          userExamGoalVersion: evidence.goalVersion,
          questionId: evidence.questionId,
          questionRevisionId: evidence.questionRevisionId,
          mode: context.mode,
          isCorrect: evidence.isCorrect,
          assistance: context.assistance,
          answeredAt: context.answeredAt,
          ...source,
        })

        return event.id
      }, InfrastructureError.wrap('StudyRepository')),
      recordAnswerStatistic: Effect.fn('StudyRepository.recordAnswerStatistic')(function* ({
        questionRevisionId,
        answerId,
        isCorrect,
        mode,
        assistance,
        studyDay,
      }) {
        yield* statistics.addQuestionAnswer({
          questionRevisionId,
          mode,
          assistance,
          studyDay,
          correctCount: isCorrect ? 1 : 0,
        })
        yield* statistics.addOptionSelection({
          questionRevisionId,
          answerId,
          mode,
          assistance,
          studyDay,
        })
      }, InfrastructureError.wrap('StudyRepository')),
      storeReviewState: Effect.fn('StudyRepository.storeReviewState')(function* ({
        card,
        ...state
      }) {
        yield* reviews.storeState({ ...card, ...state })
      }, InfrastructureError.wrap('StudyRepository')),
      moveSession: Effect.fn('StudyRepository.moveSession')(
        (sessionId, currentPosition) => sessions.moveSession({ sessionId, currentPosition }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      endSession: Effect.fn('StudyRepository.endSession')(
        sessionId => sessions.endSession(sessionId),
        InfrastructureError.wrap('StudyRepository'),
      ),
      recordCoverage: Effect.fn('StudyRepository.recordCoverage')(
        (userId, pathId, questionId, questionRevisionId, roundNumber) =>
          material.storeCoverage({
            userId,
            qualificationPathId: pathId,
            questionId,
            questionRevisionId,
            roundNumber,
          }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      createDailyPlan: Effect.fn('StudyRepository.createDailyPlan')(
        (userId, pathId, plan) =>
          dailyPlans.createPlan({
            userId,
            qualificationPathId: pathId,
            studyDay: plan.studyDay,
            roundNumber: plan.round,
            targetDate: plan.targetDate,
            remainingQuestionCount: plan.remainingQuestionCount,
            targetQuestionCount: plan.targetQuestionCount,
            planSettingsVersion: plan.settingsVersion,
          }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      replanDailyPlan: Effect.fn('StudyRepository.replanDailyPlan')(
        (userId, pathId, plan) =>
          dailyPlans.replan({
            userId,
            pathId,
            studyDay: plan.studyDay,
            targetDate: plan.targetDate,
            targetQuestionCount: plan.targetQuestionCount,
            planSettingsVersion: plan.settingsVersion,
          }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      appendDailyPlanSettings: Effect.fn('StudyRepository.appendDailyPlanSettings')(
        (userId, pathId, { version, preference }) =>
          dailyPlans.addSettings({
            userId,
            qualificationPathId: pathId,
            version,
            mode: preference.mode,
            targetDate:
              preference.mode === targetDatePlanPreference
                ? Option.some(preference.targetDate)
                : Option.none(),
            dailyQuestionCount:
              preference.mode === dailyCountPlanPreference
                ? Option.some(preference.dailyQuestionCount)
                : Option.none(),
          }),
        InfrastructureError.wrap('StudyRepository'),
      ),
      countDailyPlanAnswer: Effect.fn('StudyRepository.countDailyPlanAnswer')(function* (
        userId,
        pathId,
        studyDay,
      ) {
        const plan = yield* dailyPlans.countAnswer({ userId, pathId, studyDay })

        return Option.exists(plan, ({ completed }) => completed)
      }, InfrastructureError.wrap('StudyRepository')),
      completeDailyPlanRound: Effect.fn('StudyRepository.completeDailyPlanRound')(function* (
        userId,
        pathId,
        studyDay,
      ) {
        const plan = yield* dailyPlans.completeRound({ userId, pathId, studyDay })

        return Option.exists(plan, ({ completed }) => completed)
      }, InfrastructureError.wrap('StudyRepository')),
      resetPath: Effect.fn('StudyRepository.resetPath')(function* (userId, pathId) {
        const path = { userId, pathId }

        yield* reviews.deletePathStates(path)
        yield* reviews.deletePathLearningEvents(path)
        yield* sessions.deletePathSessions(path)
        yield* material.deletePathCoverage(path)
        yield* material.deletePathLearningRounds(path)
        yield* dailyPlans.deletePathPlans(path)
        yield* dailyPlans.deletePathSettings(path)
      }, InfrastructureError.wrap('StudyRepository')),
      deleteNotesAndFavorites: Effect.fn('StudyRepository.deleteNotesAndFavorites')(function* (
        userId,
      ) {
        yield* notes.deleteByUser(userId)
        yield* favorites.deleteByUser(userId)
      }, InfrastructureError.wrap('StudyRepository')),
      storeLearningRound: Effect.fn('StudyRepository.storeLearningRound')(
        (userId, pathId, roundNumber) =>
          material.storeLearningRound({ userId, qualificationPathId: pathId, roundNumber }),
        InfrastructureError.wrap('StudyRepository'),
      ),
    })
  }),
)
