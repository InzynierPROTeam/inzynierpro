import { PageLimit } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  OralKnowledgeCheckOptionId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import {
  OralQuizCheckPosition,
  OralSessionQuizId,
} from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { bothExamAccess, oralExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option, Schema } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import {
  LearningRoundNumber,
  type LearningRoundProgress,
} from '~backend/modules/learning/public.js'
import {
  PathPermissionDenied,
  PreparationAccess,
  UserQualificationPath,
} from '~backend/modules/preparation/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import { StudySessionReader } from '../application/ports/StudySessionReader.js'
import type { KnowledgeCheckCandidate, QuizCheck, SessionQuiz } from '../domain/quiz/SessionQuiz.js'
import type { SessionQuestion } from '../domain/session/StudySession.js'
import type { StudySession } from '../domain/session/StudySession.js'
import type { CategoryQuestionPool, SessionCandidate } from '../domain/StudyMaterial.js'
import * as StudyFixtures from './StudyFixtures.js'

export const userId = UserId.make(StudyFixtures.uuid(10))

export const pathId = QualificationPathId.make(StudyFixtures.uuid(11))

export const learnerPath = Schema.decodeSync(UserQualificationPath)({
  id: pathId,
  name: 'Path',
  specialization: {
    id: StudyFixtures.uuid(12),
    code: 'konstrukcyjno-budowlana',
    name: 'Specialization',
    description: null,
  },
  qualificationKind: { id: StudyFixtures.uuid(13), code: 'kierowanie', name: 'Kind' },
  qualificationScope: { id: StudyFixtures.uuid(14), code: 'bez-ograniczen', name: 'Scope' },
  accessScope: bothExamAccess,
  version: 1,
  archived: false,
  generalChamberId: StudyFixtures.uuid(15),
  districtChamber: null,
  goal: {
    version: 3,
    examSessionId: StudyFixtures.uuid(16),
    sessionName: 'Session',
    sessionIsConfirmed: true,
    writtenAt: '2027-05-21T08:00:00.000Z',
    oralPlanningAt: '2027-06-04T08:00:00.000Z',
    oralExamDate: null,
    accessScopeAtChange: bothExamAccess,
  },
})

export const assignedPath = Layer.mock(PreparationAccess)({
  require: (_userId, _pathId, access) =>
    access?.part === oralExamAccess
      ? Effect.succeed(learnerPath)
      : Effect.fail(new PathPermissionDenied()),
})

export const unassignedPath = Layer.mock(PreparationAccess)({
  require: () => Effect.fail(new PathPermissionDenied()),
})

export const lockingLearner = (journal: Journal) =>
  Layer.mergeAll(
    journal.transaction,
    Layer.mock(UserLocks)({ lockUser: () => journal.note('lock user') }),
  )

export const page = { limit: PageLimit.make(10) }

export const emptyPage = { data: [], meta: { hasMore: false } }

export const count = (value: number) => QuestionCount.make(value)

export const categoryPool = (available = 40, completed = 0): CategoryQuestionPool => ({
  id: StudyFixtures.categoryId,
  name: 'Prawo budowlane',
  availableQuestionCount: count(available),
  completedQuestionCount: count(completed),
})

export const storedSession = (changes: Partial<StudySession> = {}): StudySession => ({
  id: StudyFixtures.sessionId,
  kind: regularStudySession,
  categoryId: Option.some(StudyFixtures.categoryId),
  categoryName: Option.some('Prawo budowlane'),
  goalVersion: UserExamGoalVersion.make(3),
  questionCount: count(3),
  currentPosition: SessionQuestionPosition.make(1),
  answeredCount: count(0),
  skippedCount: count(0),
  createdAt: StudyFixtures.openedAt,
  endedAt: Option.none(),
  ...changes,
})

export const storedQuestion: SessionQuestion = {
  sessionId: StudyFixtures.sessionId,
  position: SessionQuestionPosition.make(1),
  questionId: StudyFixtures.questionIdOf(1),
  oralRevisionId: StudyFixtures.revisionIdOf(1),
  body: paragraphs('Question'),
  answer: paragraphs('Because'),
  expansion: Option.none(),
  isWithdrawn: false,
  isFavorite: false,
  note: Option.none(),
  selfAssessment: Option.none(),
  myChamberSourceKinds: [],
}

export const oralView = (journal: Journal) =>
  Layer.mock(StudySessionReader)({
    find: () => Effect.as(journal.note('read session'), Option.some(storedSession())),
    question: () => Effect.as(journal.note('read question'), Option.some(storedQuestion)),
  })

export const candidate = (index: number): SessionCandidate => ({
  questionId: StudyFixtures.questionIdOf(index),
  oralRevisionId: StudyFixtures.revisionIdOf(index),
})

export const roundProgress = (covered = 1, questions = 4, round = 1): LearningRoundProgress => ({
  round: LearningRoundNumber.make(round),
  questionCount: count(questions),
  coveredQuestionCount: count(covered),
})

export const revisionContent = (current = StudyFixtures.revisionIdOf(1)) => ({
  oralRevisionId: StudyFixtures.revisionIdOf(1),
  substantiveRevisionId: StudyFixtures.revisionIdOf(1),
  currentSubstantiveRevisionId: current,
})

export const optionIdOf = (index: number) =>
  OralKnowledgeCheckOptionId.make(StudyFixtures.uuid(300 + index))

export const knowledgeCheck = (question: number, index = 0): KnowledgeCheckCandidate => ({
  questionId: StudyFixtures.questionIdOf(question),
  sessionPosition: SessionQuestionPosition.make(question),
  oralRevisionId: StudyFixtures.revisionIdOf(question),
  knowledgeCheckRevisionId: OralKnowledgeCheckRevisionId.make(
    StudyFixtures.uuid(400 + question * 10 + index),
  ),
  format: 'single_choice',
  prompt: 'Which?',
  optionIds: [optionIdOf(1), optionIdOf(2)],
})

export const quizCheck = (changes: Partial<QuizCheck> = {}): QuizCheck => ({
  quizId: OralSessionQuizId.make(StudyFixtures.uuid(20)),
  position: OralQuizCheckPosition.make(1),
  questionId: StudyFixtures.questionIdOf(1),
  oralRevisionId: StudyFixtures.revisionIdOf(1),
  knowledgeCheckRevisionId: knowledgeCheck(1).knowledgeCheckRevisionId,
  format: 'single_choice',
  prompt: 'Which?',
  explanation: paragraphs('Because'),
  options: [
    { id: optionIdOf(1), text: 'Right', isCorrect: true },
    { id: optionIdOf(2), text: 'Wrong', isCorrect: false },
  ],
  isWithdrawn: false,
  answer: Option.none(),
  ...changes,
})

export const sessionQuiz = (changes: Partial<SessionQuiz> = {}): SessionQuiz => ({
  id: OralSessionQuizId.make(StudyFixtures.uuid(20)),
  sessionId: StudyFixtures.sessionId,
  checkCount: count(3),
  answerableCount: count(3),
  answeredCount: count(0),
  formats: ['single_choice'],
  ...changes,
})
