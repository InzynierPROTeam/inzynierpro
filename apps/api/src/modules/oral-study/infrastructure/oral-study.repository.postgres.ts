import {
  dailyCountPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Layer, Option, Predicate } from 'effect'
import { SqlClient } from 'effect/sql'
import {
  QuestionNoteWriteError,
  toStudyWriteError,
} from '~api/modules/oral-study/application/errors.js'
import { OralStudyRepository } from '~api/modules/oral-study/application/oral-study.repository.js'
import { OralReviewEvidence } from '~api/modules/oral-study/domain/oral-review-state.model.js'

import { makeDailyPlanStatements } from './daily-plan.statements.postgres.js'
import { makeFavoriteStatements } from './favorites.statements.postgres.js'
import { makeMaterialStatements } from './material.statements.postgres.js'
import { makeNoteStatements } from './notes.statements.postgres.js'
import { makeReviewStatements } from './review.statements.postgres.js'
import { makeSessionStatements } from './session.statements.postgres.js'
import { makeStatisticsStatements } from './statistics.statements.postgres.js'

export const OralStudyRepositoryLive = Layer.effect(
  OralStudyRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const dailyPlans = makeDailyPlanStatements(sql)
    const favorites = makeFavoriteStatements(sql)
    const material = makeMaterialStatements(sql)
    const notes = makeNoteStatements(sql)
    const reviews = makeReviewStatements(sql)
    const sessions = makeSessionStatements(sql)
    const statistics = makeStatisticsStatements(sql)

    return OralStudyRepository.of({
      saveNote: Effect.fn('OralStudyRepository.saveNote')(
        (userId, questionId, text) => notes.save({ userId, questionId, text }),
        Effect.mapError(
          error =>
            new QuestionNoteWriteError({
              reason: Predicate.isTagged(error, 'SqlError') ? error.reason._tag : error._tag,
            }),
        ),
      ),
      clearNote: Effect.fn('OralStudyRepository.clearNote')(
        (userId, questionId) => notes.clear({ userId, questionId }),
        toStudyWriteError,
      ),
      markFavorite: Effect.fn('OralStudyRepository.markFavorite')(
        (userId, questionId) => favorites.mark({ userId, questionId }),
        toStudyWriteError,
      ),
      unmarkFavorite: Effect.fn('OralStudyRepository.unmarkFavorite')(
        (userId, questionId) => favorites.unmark({ userId, questionId }),
        toStudyWriteError,
      ),
      recordLearningEvent: Effect.fn('OralStudyRepository.recordLearningEvent')(function* (
        evidence,
      ) {
        const event = yield* reviews.addLearningEvent({
          userId: evidence.userId,
          qualificationPathId: evidence.qualificationPathId,
          userExamGoalVersion: evidence.goalVersion,
          questionId: evidence.questionId,
          oralRevisionId: evidence.oralRevisionId,
          mode: evidence.mode,
          selfAssessment: evidence.selfAssessment,
          answeredAt: evidence.answeredAt,
          studySessionId: evidence.sessionId,
          position: evidence.position,
        })

        return event.id
      }, toStudyWriteError),
      recordSelfAssessmentStatistic: Effect.fn('OralStudyRepository.recordSelfAssessmentStatistic')(
        statistic => statistics.addSelfAssessment(statistic),
        toStudyWriteError,
      ),
      storeReviewState: Effect.fn('OralStudyRepository.storeReviewState')(function* ({
        card,
        evidence,
        ...state
      }) {
        const source = OralReviewEvidence.$match(evidence, {
          SelfAssessment: ({ learningEventId }) => ({
            learningEventId: Option.some(learningEventId),
            quizId: Option.none(),
            quizPosition: Option.none(),
          }),
          QuizAnswer: ({ quizId, position }) => ({
            learningEventId: Option.none(),
            quizId: Option.some(quizId),
            quizPosition: Option.some(position),
          }),
        })

        yield* reviews.storeState({ ...card, ...state, ...source })
      }, toStudyWriteError),
      createSession: Effect.fn('OralStudyRepository.createSession')(function* (session) {
        const created = yield* sessions.createSession({
          userId: session.userId,
          qualificationPathId: session.qualificationPathId,
          kind: session.kind,
          categoryId: session.categoryId,
          userExamGoalVersion: session.goalVersion,
          questionCount: QuestionCount.make(session.questions.length),
        })

        const questions = session.questions.map((question, index) => ({
          studySessionId: created.id,
          position: SessionQuestionPosition.make(index + 1),
          questionId: question.questionId,
          oralRevisionId: question.oralRevisionId,
        }))

        if (Arr.isReadonlyArrayNonEmpty(questions)) {
          yield* sessions.addQuestions(questions)
        }

        return created
      }, toStudyWriteError),
      recordSelfAssessment: Effect.fn('OralStudyRepository.recordSelfAssessment')(
        (sessionId, position, oralRevisionId, selfAssessment, earnedXp) =>
          sessions.addSelfAssessment({
            studySessionId: sessionId,
            position,
            oralRevisionId,
            selfAssessment,
            earnedXp,
          }),
        toStudyWriteError,
      ),
      moveSession: Effect.fn('OralStudyRepository.moveSession')(
        (sessionId, currentPosition) => sessions.moveSession({ sessionId, currentPosition }),
        toStudyWriteError,
      ),
      endSession: Effect.fn('OralStudyRepository.endSession')(
        sessionId => sessions.endSession(sessionId),
        toStudyWriteError,
      ),
      recordCoverage: Effect.fn('OralStudyRepository.recordCoverage')(
        (userId, pathId, questionId, oralRevisionId, roundNumber) =>
          material.storeCoverage({
            userId,
            qualificationPathId: pathId,
            questionId,
            oralRevisionId,
            roundNumber,
          }),
        toStudyWriteError,
      ),
      createDailyPlan: Effect.fn('OralStudyRepository.createDailyPlan')(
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
        toStudyWriteError,
      ),
      replanDailyPlan: Effect.fn('OralStudyRepository.replanDailyPlan')(
        (userId, pathId, plan) =>
          dailyPlans.replan({
            userId,
            pathId,
            studyDay: plan.studyDay,
            targetDate: plan.targetDate,
            targetQuestionCount: plan.targetQuestionCount,
            planSettingsVersion: plan.settingsVersion,
          }),
        toStudyWriteError,
      ),
      appendDailyPlanSettings: Effect.fn('OralStudyRepository.appendDailyPlanSettings')(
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
        toStudyWriteError,
      ),
      countDailyPlanAnswer: Effect.fn('OralStudyRepository.countDailyPlanAnswer')(function* (
        userId,
        pathId,
        studyDay,
      ) {
        const plan = yield* dailyPlans.countAnswer({ userId, pathId, studyDay })

        return Option.exists(plan, ({ completed }) => completed)
      }, toStudyWriteError),
      completeDailyPlanRound: Effect.fn('OralStudyRepository.completeDailyPlanRound')(function* (
        userId,
        pathId,
        studyDay,
      ) {
        const plan = yield* dailyPlans.completeRound({ userId, pathId, studyDay })

        return Option.exists(plan, ({ completed }) => completed)
      }, toStudyWriteError),
      resetPath: Effect.fn('OralStudyRepository.resetPath')(function* (userId, pathId) {
        const path = { userId, pathId }

        yield* reviews.deletePathStates(path)
        yield* reviews.deletePathLearningEvents(path)
        yield* sessions.deletePathSessions(path)
        yield* material.deletePathCoverage(path)
        yield* material.deletePathLearningRounds(path)
        yield* dailyPlans.deletePathPlans(path)
        yield* dailyPlans.deletePathSettings(path)
      }, toStudyWriteError),
      deleteNotesAndFavorites: Effect.fn('OralStudyRepository.deleteNotesAndFavorites')(function* (
        userId,
      ) {
        yield* notes.deleteByUser(userId)
        yield* favorites.deleteByUser(userId)
      }, toStudyWriteError),
      storeLearningRound: Effect.fn('OralStudyRepository.storeLearningRound')(
        (userId, pathId, roundNumber) =>
          material.storeLearningRound({ userId, qualificationPathId: pathId, roundNumber }),
        toStudyWriteError,
      ),
    })
  }),
)
