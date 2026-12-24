import { Uuid } from '@inzpro/domain/common/id'
import { adminRole } from '@inzpro/domain/common/role'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QuestionReportKind } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionText } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NewAppReport } from '../domain/AppReport.js'
import type { NewQuestionReport } from '../domain/QuestionReport.js'
import type { NewRecalledQuestionSet } from '../domain/RecalledQuestionSet.js'

export const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))

export const uuid = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map(id => Uuid.make(id)),
)

export const sentAt = (minute: number) =>
  DateTime.makeUnsafe(`2026-11-13T08:${String(minute).padStart(2, '0')}:00.000Z`)

export const received = (minute: number) => ({
  status: 'received' as const,
  createdAt: sentAt(minute),
})

export const reportedQuestion = Effect.gen(function* () {
  const pathId = yield* pathOf(examConfiguration)
  const documentId = yield* addExamDocument(pathId)
  const question = yield* addExamQuestion(pathId, documentId)

  return { pathId, revisionId: QuestionRevisionId.make(question.revisionId) }
})

export const questionReportOf = (
  revisionId: QuestionRevisionId,
  kind: QuestionReportKind = 'wrong_answer',
): NewQuestionReport => ({
  target: { kind: 'written_question', revisionId },
  kind,
  comment: Option.none(),
  location: 'written_session',
  locationId: Option.none(),
  clientVersion: ClientVersion.make('test'),
})

export const appReportOf = (submissionId: Uuid, text = 'Czytnik nie przewija strony.') =>
  Schema.decodeSync(NewAppReport)({
    submissionId,
    category: 'bug',
    text,
    pageUrl: 'https://app.inzynierpro.pl/zrodla',
    clientVersion: 'test',
  })

export const recalledSetOf = (submissionId: Uuid): NewRecalledQuestionSet => ({
  submissionId,
  context: {
    examSessionId: ExamSessionId.make(examConfiguration.examSessionId),
    districtChamberId: Option.none(),
    examPart: 'oral',
    examDate: Option.some(sentAt(0)),
  },
  items: [
    {
      text: RecalledQuestionText.make('Omów odbiór robót.'),
      wordingCertainty: 'unsure',
      note: Option.none(),
    },
    {
      text: RecalledQuestionText.make('Czym jest dziennik budowy?'),
      wordingCertainty: 'verbatim',
      note: Option.none(),
    },
  ],
})

export const workItem = Effect.gen(function* () {
  const staff = yield* staffVisitor({ role: adminRole, permissions: [] })

  const created = yield* staff.client.WorkItems.CreateTask({
    payload: { title: 'Zadanie', description: '', priority: 'normal', targets: [] },
  })

  return created.id
})
