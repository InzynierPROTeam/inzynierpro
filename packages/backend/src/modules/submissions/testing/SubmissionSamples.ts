import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { DateTime, Option, Schema } from 'effect'
import { UserQualificationPath } from '~backend/modules/preparation/public.js'
import { ExamSessionSummary } from '~backend/modules/qualifications/public.js'

import { AppReport, NewAppReport } from '../domain/AppReport.js'
import { QuestionReport } from '../domain/QuestionReport.js'
import { NewRecalledQuestionSet, type RecalledQuestionSet } from '../domain/RecalledQuestionSet.js'

export const uuid = (suffix: number) =>
  `0190a000-0000-7000-8000-${String(suffix).padStart(12, '0')}`

export const userId = UserId.make(uuid(1))
export const pathId = QualificationPathId.make(uuid(2))
export const createdAt = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')

export const sentAppReport = Schema.decodeSync(NewAppReport)({
  submissionId: uuid(10),
  category: 'bug',
  text: 'Czytnik nie przewija strony.',
  pageUrl: 'https://app.inzynierpro.pl/zrodla',
  clientVersion: 'test',
})

export const appReport = Schema.decodeSync(AppReport)({
  id: uuid(11),
  category: sentAppReport.category,
  text: sentAppReport.text,
  pageUrl: sentAppReport.pageUrl,
  status: 'received',
  editorReply: Option.none(),
  createdAt: '2026-11-13T08:00:00.000Z',
})

export const questionReport = Schema.decodeSync(QuestionReport)({
  id: uuid(12),
  qualificationPathId: pathId,
  target: { kind: 'written_question', revisionId: uuid(13) },
  kind: 'wrong_answer',
  comment: Option.none(),
  location: 'written_session',
  status: 'received',
  editorReply: Option.none(),
  createdAt: '2026-11-13T08:00:00.000Z',
})

export const examSession = Schema.decodeSync(ExamSessionSummary)({
  id: uuid(20),
  name: 'Sesja Wiosenna',
})

export const sentSet = Schema.decodeSync(NewRecalledQuestionSet)({
  submissionId: uuid(14),
  context: {
    examSessionId: examSession.id,
    districtChamberId: Option.none(),
    examPart: 'oral',
    examDate: Option.none(),
  },
  items: [{ text: 'Omów odbiór robót.', wordingCertainty: 'unsure', note: Option.none() }],
})

export const recalledSet: RecalledQuestionSet = {
  id: RecalledQuestionSetId.make(uuid(15)),
  qualificationPathId: pathId,
  context: sentSet.context,
  items: sentSet.items,
  status: 'received',
  editorReply: Option.none(),
  createdAt,
}

export const learnerPath = Schema.decodeSync(UserQualificationPath)({
  id: pathId,
  name: 'Path',
  specialization: {
    id: uuid(3),
    code: 'konstrukcyjno-budowlana',
    name: 'Specialization',
    description: null,
  },
  qualificationKind: { id: uuid(4), code: 'kierowanie', name: 'Kind' },
  qualificationScope: { id: uuid(5), code: 'bez-ograniczen', name: 'Scope' },
  accessScope: 'written',
  version: 2,
  archived: false,
  generalChamberId: uuid(6),
  districtChamber: null,
  goal: {
    version: 3,
    examSessionId: examSession.id,
    sessionName: examSession.name,
    sessionIsConfirmed: true,
    writtenAt: '2026-11-06T08:00:00.000Z',
    oralPlanningAt: '2026-12-04T08:00:00.000Z',
    oralExamDate: null,
    accessScopeAtChange: 'written',
  },
})
