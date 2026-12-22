import {
  dailyCountPlanPreference,
  targetDatePlanPreference,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Layer, Option, Predicate } from 'effect'
import { SqlClient } from 'effect/sql'
import { OralStudyRepository } from '~backend/modules/oral-study/application/OralStudyRepository.js'
import { OralReviewEvidence } from '~backend/modules/oral-study/domain/OralReviewStateModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeDailyPlanStatements } from './DailyPlanStatements.js'
import { makeFavoriteStatements } from './FavoritesStatements.js'
import { makeMaterialStatements } from './MaterialStatements.js'
import { makeNoteStatements } from './NotesStatements.js'
import { makeReviewStatements } from './ReviewStatements.js'
import { makeSessionStatements } from './SessionStatements.js'
import { makeStatisticsStatements } from './StatisticsStatements.js'

export const layer = Layer.effect(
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
            new InfrastructureError({
              service: 'OralStudyRepository',
              cause: Predicate.isTagged(error, 'SqlError') ? error.reason._tag : error._tag,
            }),
        ),
      ),
      clearNote: Effect.fn('OralStudyRepository.clearNote')(
        (userId, questionId) => notes.clear({ userId, questionId }),
        InfrastructureError.wrap('OralStudyRepository'),
      ),
      markFavorite: Effect.fn('OralStudyRepository.markFavorite')(
        (userId, questionId) => favorites.mark({ userId, questionId }),
        InfrastructureError.wrap('OralStudyRepository'),
      ),
      unmarkFavorite: Effect.fn('OralStudyRepository.unmarkFavorite')(
        (userId, questionId) => favorites.unmark({ userId, questionId }),
        InfrastructureError.wrap('OralStudyRepository'),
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
      }, InfrastructureError.wrap('OralStudyRepository')),
      recordSelfAssessmentStatistic: Effect.fn('OralStudyRepository.recordSelfAssessmentStatistic')(
        statistic => statistics.addSelfAssessment(statistic),
        InfrastructureError.wrap('OralStudyRepository'),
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
      }, InfrastructureError.wrap('OralStudyRepository')),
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
      }, InfrastructureError.wrap('OralStudyRepository')),
      recordSelfAssessment: Effect.fn('OralStudyRepository.recordSelfAssessment')(
        (sessionId, position, oralRevisionId, selfAssessment, earnedXp) =>
          sessions.addSelfAssessment({
            studySessionId: sessionId,
            position,
            oralRevisionId,
            selfAssessment,
            earnedXp,
          }),
        InfrastructureError.wrap('OralStudyRepository'),
      ),
      moveSession: Effect.fn('OralStudyRepository.moveSession')(
        (sessionId, currentPosition) => sessions.moveSession({ sessionId, currentPosition }),
        InfrastructureError.wrap('OralStudyRepository'),
      ),
      endSession: Effect.fn('OralStudyRepository.endSession')(
        sessionId => sessions.endSession(sessionId),
        InfrastructureError.wrap('OralStudyRepository'),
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
        InfrastructureError.wrap('OralStudyRepository'),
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
        InfrastructureError.wrap('OralStudyRepository'),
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
        InfrastructureError.wrap('OralStudyRepository'),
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
        InfrastructureError.wrap('OralStudyRepository'),
      ),
      countDailyPlanAnswer: Effect.fn('OralStudyRepository.countDailyPlanAnswer')(function* (
        userId,
        pathId,
        studyDay,
      ) {
        const plan = yield* dailyPlans.countAnswer({ userId, pathId, studyDay })

        return Option.exists(plan, ({ completed }) => completed)
      }, InfrastructureError.wrap('OralStudyRepository')),
      completeDailyPlanRound: Effect.fn('OralStudyRepository.completeDailyPlanRound')(function* (
        userId,
        pathId,
        studyDay,
      ) {
        const plan = yield* dailyPlans.completeRound({ userId, pathId, studyDay })

        return Option.exists(plan, ({ completed }) => completed)
      }, InfrastructureError.wrap('OralStudyRepository')),
      resetPath: Effect.fn('OralStudyRepository.resetPath')(function* (userId, pathId) {
        const path = { userId, pathId }

        yield* reviews.deletePathStates(path)
        yield* reviews.deletePathLearningEvents(path)
        yield* sessions.deletePathSessions(path)
        yield* material.deletePathCoverage(path)
        yield* material.deletePathLearningRounds(path)
        yield* dailyPlans.deletePathPlans(path)
        yield* dailyPlans.deletePathSettings(path)
      }, InfrastructureError.wrap('OralStudyRepository')),
      deleteNotesAndFavorites: Effect.fn('OralStudyRepository.deleteNotesAndFavorites')(function* (
        userId,
      ) {
        yield* notes.deleteByUser(userId)
        yield* favorites.deleteByUser(userId)
      }, InfrastructureError.wrap('OralStudyRepository')),
      storeLearningRound: Effect.fn('OralStudyRepository.storeLearningRound')(
        (userId, pathId, roundNumber) =>
          material.storeLearningRound({ userId, qualificationPathId: pathId, roundNumber }),
        InfrastructureError.wrap('OralStudyRepository'),
      ),
    })
  }),
)
