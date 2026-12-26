import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  explanationAssistanceKind,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudySessionRepository } from '../../../application/ports/StudySessionRepository.js'
import { SessionEvent } from '../../../domain/session/WrittenStudySessionEvent.js'
import { makeSessionReadStatements, type SheetQuestionRow } from './SessionReadStatements.js'
import { makeSessionWriteStatements } from './SessionWriteStatements.js'

const toSheetQuestion = ({
  submittedAnswerId,
  submittedIsCorrect,
  submittedIsAssisted,
  ...question
}: SheetQuestionRow) => ({
  ...question,
  answer: Option.all({
    answerId: Option.fromNullOr(submittedAnswerId),
    isCorrect: Option.fromNullOr(submittedIsCorrect),
    isAssisted: Option.fromNullOr(submittedIsAssisted),
  }),
})

export const layer = Layer.effect(
  StudySessionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const reads = makeSessionReadStatements(sql)
    const writes = makeSessionWriteStatements(sql)

    return StudySessionRepository.of({
      findUnfinished: Effect.fn('WrittenStudy.SqlStudySessionRepository.findUnfinished')(function* (
        userId,
        pathId,
        kind,
        documentId,
      ) {
        const found = yield* reads.findUnfinished({ userId, pathId, kind, documentId })

        return Option.map(found, ({ id, currentPosition }) => ({ id, currentPosition }))
      }, InfrastructureError.wrap('StudySessionRepository')),
      create: Effect.fn('WrittenStudy.SqlStudySessionRepository.create')(function* (session) {
        const { id: studySessionId } = yield* writes.createSession({
          userId: session.userId,
          qualificationPathId: session.qualificationPathId,
          kind: session.kind,
          documentId: session.documentId,
          userExamGoalVersion: session.goalVersion,
          questionCount: QuestionCount.make(session.questions.length),
        })

        const questions = session.questions.map((question, index) => ({
          studySessionId,
          position: SessionQuestionPosition.make(index + 1),
          questionId: question.questionId,
          questionRevisionId: question.questionRevisionId,
        }))

        const options = session.questions.flatMap((question, index) =>
          question.answerIds.map((questionAnswerId, optionIndex) => ({
            studySessionId,
            position: index + 1,
            questionRevisionId: question.questionRevisionId,
            optionPosition: optionIndex + 1,
            questionAnswerId,
          })),
        )

        if (Arr.isReadonlyArrayNonEmpty(questions)) {
          yield* writes.addQuestions(questions)
        }

        if (Arr.isReadonlyArrayNonEmpty(options)) {
          yield* writes.addAnswerOptions(options)
        }

        return studySessionId
      }, InfrastructureError.wrap('StudySessionRepository')),
      find: Effect.fn('WrittenStudy.SqlStudySessionRepository.find')(function* (key, optionsAt) {
        const session = yield* reads.findSheetSession(key)

        if (Option.isNone(session)) {
          return Option.none()
        }

        const questions = yield* reads.findSheetQuestions(key)

        const options = Option.isSome(optionsAt)
          ? yield* reads.findSheetOptions({
              sessionId: key.sessionId,
              position: optionsAt.value,
            })
          : []

        return Option.some({
          ...session.value,
          questions: questions.map(row => ({
            ...toSheetQuestion(row),
            options: Option.contains(optionsAt, row.position) ? options : [],
          })),
        })
      }, InfrastructureError.wrap('StudySessionRepository')),
      save: Effect.fn('WrittenStudy.SqlStudySessionRepository.save')(function* (sessionId, events) {
        for (const event of events) {
          yield* SessionEvent.$match(event, {
            QuestionAnswered: ({
              position,
              questionRevisionId,
              answer: { answerId, isCorrect, isAssisted },
              continueAt,
            }) =>
              writes
                .addAnswer({
                  studySessionId: sessionId,
                  position,
                  questionRevisionId,
                  questionAnswerId: answerId,
                  isCorrect,
                  isAssisted,
                })
                .pipe(
                  Effect.andThen(writes.moveSession({ sessionId, currentPosition: continueAt })),
                ),
            AssistanceOpened: ({ position, kind }) =>
              kind === explanationAssistanceKind
                ? writes.openExplanation({ sessionId, position })
                : writes.openNote({ sessionId, position }),
            SessionEnded: () => writes.endSession(sessionId),
          })
        }
      }, InfrastructureError.wrap('StudySessionRepository')),
      deletePath: Effect.fn('WrittenStudy.SqlStudySessionRepository.deletePath')(
        (userId, pathId) => writes.deletePathSessions({ userId, pathId }),
        InfrastructureError.wrap('StudySessionRepository'),
      ),
    })
  }),
)
