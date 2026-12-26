import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  regularStudySession,
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Option } from 'effect'

import type { SheetQuestion, WrittenStudySession } from '../domain/session/WrittenStudySession.js'

export const uuid = (index: number) =>
  `019a0000-0000-7000-8000-${index.toString().padStart(12, '0')}`

export const documentId = ReferenceDocumentId.make(uuid(1))

export const sessionId = StudySessionId.make(uuid(2))

export const questionIdOf = (position: number) => WrittenQuestionId.make(uuid(100 + position))

export const revisionIdOf = (position: number) => QuestionRevisionId.make(uuid(200 + position))

export const correctAnswerIdOf = (position: number) => QuestionAnswerId.make(uuid(300 + position))

export const wrongAnswerIdOf = (position: number) => QuestionAnswerId.make(uuid(400 + position))

export const openedAt = DateTime.makeUnsafe('2027-01-10T10:00:00.000Z')

export const sheetQuestion = (
  position: number,
  changes: Partial<SheetQuestion> = {},
): SheetQuestion => ({
  position: SessionQuestionPosition.make(position),
  questionId: questionIdOf(position),
  questionRevisionId: revisionIdOf(position),
  isWithdrawn: false,
  explanationOpenedAt: Option.none(),
  noteOpenedAt: Option.none(),
  hasNote: false,
  answer: Option.none(),
  options: [
    { id: correctAnswerIdOf(position), isCorrect: true },
    { id: wrongAnswerIdOf(position), isCorrect: false },
  ],
  ...changes,
})

export const answered = (
  position: number,
  { isCorrect = true, isAssisted = false } = {},
): SheetQuestion =>
  sheetQuestion(position, {
    answer: Option.some({
      answerId: isCorrect ? correctAnswerIdOf(position) : wrongAnswerIdOf(position),
      isCorrect,
      isAssisted,
    }),
  })

export const studySession = (
  questions: ReadonlyArray<SheetQuestion> = [sheetQuestion(1), sheetQuestion(2), sheetQuestion(3)],
  changes: Partial<WrittenStudySession> = {},
): WrittenStudySession => ({
  id: sessionId,
  kind: regularStudySession,
  documentId: Option.some(documentId),
  goalVersion: UserExamGoalVersion.make(1),
  currentPosition: SessionQuestionPosition.make(1),
  endedAt: Option.none(),
  questions,
  ...changes,
})
