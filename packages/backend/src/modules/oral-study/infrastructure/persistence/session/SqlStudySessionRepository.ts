import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudySessionRepository } from '../../../application/ports/StudySessionRepository.js'
import { SessionEvent } from '../../../domain/session/OralStudySessionEvent.js'
import { makeSessionReadStatements, type SheetQuestionRow } from './SessionReadStatements.js'
import { makeSessionWriteStatements } from './SessionWriteStatements.js'

const toSheetQuestion = ({ submittedSelfAssessment, ...question }: SheetQuestionRow) => ({
  ...question,
  selfAssessment: Option.fromNullOr(submittedSelfAssessment),
})

export const layer = Layer.effect(
  StudySessionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const reads = makeSessionReadStatements(sql)
    const writes = makeSessionWriteStatements(sql)

    return StudySessionRepository.of({
      findUnfinished: Effect.fn('OralStudy.SqlStudySessionRepository.findUnfinished')(function* (
        userId,
        pathId,
        kind,
        categoryId,
      ) {
        const found = yield* reads.findUnfinished({ userId, pathId, kind, categoryId })

        return Option.map(found, ({ id, currentPosition }) => ({ id, currentPosition }))
      }, InfrastructureError.wrap('StudySessionRepository')),
      create: Effect.fn('OralStudy.SqlStudySessionRepository.create')(function* (session) {
        const { id: studySessionId } = yield* writes.createSession({
          userId: session.userId,
          qualificationPathId: session.qualificationPathId,
          kind: session.kind,
          categoryId: session.categoryId,
          userExamGoalVersion: session.goalVersion,
          questionCount: QuestionCount.make(session.questions.length),
        })

        const questions = session.questions.map((question, index) => ({
          studySessionId,
          position: SessionQuestionPosition.make(index + 1),
          questionId: question.questionId,
          oralRevisionId: question.oralRevisionId,
        }))

        if (Arr.isReadonlyArrayNonEmpty(questions)) {
          yield* writes.addQuestions(questions)
        }

        return studySessionId
      }, InfrastructureError.wrap('StudySessionRepository')),
      find: Effect.fn('OralStudy.SqlStudySessionRepository.find')(function* (key) {
        const session = yield* reads.findSheetSession(key)

        if (Option.isNone(session)) {
          return Option.none()
        }

        const questions = yield* reads.findSheetQuestions(key.sessionId)

        return Option.some({ ...session.value, questions: questions.map(toSheetQuestion) })
      }, InfrastructureError.wrap('StudySessionRepository')),
      save: Effect.fn('OralStudy.SqlStudySessionRepository.save')(function* (sessionId, events) {
        for (const event of events) {
          yield* SessionEvent.$match(event, {
            QuestionAssessed: ({ position, oralRevisionId, selfAssessment, continueAt }) =>
              writes
                .addSelfAssessment({
                  studySessionId: sessionId,
                  position,
                  oralRevisionId,
                  selfAssessment,
                })
                .pipe(
                  Effect.andThen(writes.moveSession({ sessionId, currentPosition: continueAt })),
                ),
            SessionEnded: () => writes.endSession(sessionId),
          })
        }
      }, InfrastructureError.wrap('StudySessionRepository')),
      deletePath: Effect.fn('OralStudy.SqlStudySessionRepository.deletePath')(
        (userId, pathId) => writes.deletePathSessions({ userId, pathId }),
        InfrastructureError.wrap('StudySessionRepository'),
      ),
    })
  }),
)
