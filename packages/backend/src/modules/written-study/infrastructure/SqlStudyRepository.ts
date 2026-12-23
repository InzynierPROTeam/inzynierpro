import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { StatisticCount } from '@inzpro/domain/modules/learning/statistics'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Layer, Option, Order, Predicate } from 'effect'
import { SqlClient } from 'effect/sql'
import { StudyRepository } from '~backend/modules/written-study/application/StudyRepository.js'
import { WrittenEvidenceSource } from '~backend/modules/written-study/domain/ReviewStateModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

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
      recordLearningEvents: Effect.fn('StudyRepository.recordLearningEvents')(function* (
        learner,
        evidence,
      ) {
        const events = yield* reviews.addLearningEvent(
          Arr.map(evidence, answer => ({
            userId: learner.userId,
            qualificationPathId: learner.qualificationPathId,
            userExamGoalVersion: learner.goalVersion,
            questionId: answer.questionId,
            questionRevisionId: answer.questionRevisionId,
            mode: answer.mode,
            isCorrect: answer.isCorrect,
            assistance: answer.assistance,
            answeredAt: answer.answeredAt,
            ...WrittenEvidenceSource.$match(answer.source, {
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
            }),
          })),
        )

        return new Map(events.map(event => [event.questionId, event.id]))
      }, InfrastructureError.wrap('StudyRepository')),
      recordAnswerStatistics: Effect.fn('StudyRepository.recordAnswerStatistics')(function* (
        answers,
      ) {
        const byRevision = Arr.sortWith(answers, answer => answer.questionRevisionId, Order.String)

        yield* statistics.addQuestionAnswers(
          Arr.map(byRevision, answer => ({
            questionRevisionId: answer.questionRevisionId,
            mode: answer.mode,
            assistance: answer.assistance,
            studyDay: answer.studyDay,
            answerCount: StatisticCount.make(1),
            correctCount: StatisticCount.make(answer.isCorrect ? 1 : 0),
          })),
        )
        yield* statistics.addOptionSelections(
          Arr.map(byRevision, answer => ({
            questionRevisionId: answer.questionRevisionId,
            questionAnswerId: answer.answerId,
            mode: answer.mode,
            assistance: answer.assistance,
            studyDay: answer.studyDay,
            selectionCount: StatisticCount.make(1),
          })),
        )
      }, InfrastructureError.wrap('StudyRepository')),
      storeReviewStates: Effect.fn('StudyRepository.storeReviewStates')(function* (states) {
        yield* reviews.storeStates(Arr.map(states, ({ card, ...state }) => ({ ...card, ...state })))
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
      resetPath: Effect.fn('StudyRepository.resetPath')(function* (userId, pathId) {
        const path = { userId, pathId }

        yield* reviews.deletePathStates(path)
        yield* reviews.deletePathLearningEvents(path)
        yield* sessions.deletePathSessions(path)
        yield* material.deletePathCoverage(path)
        yield* material.deletePathLearningRounds(path)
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
