import { PageLimit } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  regularStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { bothExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option, Schema } from 'effect'
import { UserLockService } from '~backend/modules/identity/public.js'
import {
  LearningRoundNumber,
  type LearningRoundProgress,
} from '~backend/modules/learning/public.js'
import {
  PathPermissionDenied,
  PreparationAccessService,
  UserQualificationPath,
} from '~backend/modules/preparation/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import { StudySessionReader } from '../application/ports/StudySessionReader.js'
import type { DocumentQuestionPool, SessionCandidate } from '../domain/StudyMaterial.js'
import type { SessionQuestion } from '../domain/StudySession.js'
import type { StudySession } from '../domain/StudySession.js'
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
    accessScope: bothExamAccess,
  },
})

export const assignedPath = Layer.mock(PreparationAccessService)({
  require: (_userId, _pathId, access) =>
    access?.part === writtenExamAccess
      ? Effect.succeed(learnerPath)
      : Effect.fail(new PathPermissionDenied()),
})

export const unassignedPath = Layer.mock(PreparationAccessService)({
  require: () => Effect.fail(new PathPermissionDenied()),
})

export const lockingLearner = (journal: Journal) =>
  Layer.mergeAll(
    journal.transaction,
    Layer.mock(UserLockService)({ lockUser: () => journal.note('lock user') }),
  )

export const page = { limit: PageLimit.make(10) }

export const emptyPage = { data: [], meta: { hasMore: false } }

export const count = (value: number) => QuestionCount.make(value)

export const documentPool = (available = 40, completed = 0): DocumentQuestionPool => ({
  id: StudyFixtures.documentId,
  abbreviation: 'PB',
  title: 'Prawo budowlane',
  availableQuestionCount: count(available),
  completedQuestionCount: count(completed),
})

export const storedSession = (changes: Partial<StudySession> = {}): StudySession => ({
  id: StudyFixtures.sessionId,
  kind: regularStudySession,
  documentId: Option.some(StudyFixtures.documentId),
  documentAbbreviation: Option.some('PB'),
  documentTitle: Option.some('Prawo budowlane'),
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
  questionRevisionId: StudyFixtures.revisionIdOf(1),
  body: 'Question',
  explanation: paragraphs('Because'),
  answers: [{ id: StudyFixtures.correctAnswerIdOf(1), text: 'A', isCorrect: true }],
  isWithdrawn: false,
  explanationOpenedAt: Option.none(),
  noteOpenedAt: Option.none(),
  answer: Option.none(),
  isFavorite: false,
  note: Option.none(),
}

export const writtenView = (journal: Journal) =>
  Layer.mock(StudySessionReader)({
    find: () => Effect.as(journal.note('read session'), Option.some(storedSession())),
    question: () => Effect.as(journal.note('read question'), Option.some(storedQuestion)),
  })

export const candidate = (index: number): SessionCandidate => ({
  questionId: StudyFixtures.questionIdOf(index),
  questionRevisionId: StudyFixtures.revisionIdOf(index),
  answerIds: [StudyFixtures.correctAnswerIdOf(index), StudyFixtures.wrongAnswerIdOf(index)],
})

export const roundProgress = (covered = 1, questions = 4, round = 1): LearningRoundProgress => ({
  round: LearningRoundNumber.make(round),
  questionCount: count(questions),
  coveredQuestionCount: count(covered),
})
