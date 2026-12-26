import {
  OralRevisionId,
  OralQuestionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import {
  type OralSelfAssessment,
  OralStudySessionId,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Option } from 'effect'

import type { SheetQuestion, OralStudySession } from '../domain/session/OralStudySession.js'

export const uuid = (index: number) =>
  `019a0000-0000-7000-8000-${index.toString().padStart(12, '0')}`

export const categoryId = OralQuestionCategoryId.make(uuid(1))

export const sessionId = OralStudySessionId.make(uuid(2))

export const questionIdOf = (position: number) => OralQuestionId.make(uuid(100 + position))

export const revisionIdOf = (position: number) => OralRevisionId.make(uuid(200 + position))

export const openedAt = DateTime.makeUnsafe('2027-01-10T10:00:00.000Z')

export const sheetQuestion = (
  position: number,
  changes: Partial<SheetQuestion> = {},
): SheetQuestion => ({
  position: SessionQuestionPosition.make(position),
  questionId: questionIdOf(position),
  oralRevisionId: revisionIdOf(position),
  isWithdrawn: false,
  selfAssessment: Option.none(),
  ...changes,
})

export const assessed = (
  position: number,
  selfAssessment: OralSelfAssessment = 'easy',
): SheetQuestion => sheetQuestion(position, { selfAssessment: Option.some(selfAssessment) })

export const studySession = (
  questions: ReadonlyArray<SheetQuestion> = [sheetQuestion(1), sheetQuestion(2), sheetQuestion(3)],
  changes: Partial<OralStudySession> = {},
): OralStudySession => ({
  id: sessionId,
  kind: regularStudySession,
  categoryId: Option.some(categoryId),
  goalVersion: UserExamGoalVersion.make(1),
  currentPosition: SessionQuestionPosition.make(1),
  endedAt: Option.none(),
  questions,
  ...changes,
})
