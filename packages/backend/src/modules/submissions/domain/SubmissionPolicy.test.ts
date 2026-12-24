import { Uuid } from '@inzpro/domain/common/id'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  otherReport,
  QuestionReportComment,
  questionReportKindValues,
  wrongAnswerReport,
} from '@inzpro/domain/modules/submissions/question-report'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Option, Schema } from 'effect'
import { describe, expect, test } from 'vitest'

import { AppReport, NewAppReport } from './AppReport.js'
import type { NewQuestionReport } from './QuestionReport.js'
import { NewRecalledQuestionSet, RecalledQuestionSet } from './RecalledQuestionSet.js'
import * as SubmissionPolicy from './SubmissionPolicy.js'

const revisionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5b6a'

const report = (
  kind: NewQuestionReport['kind'],
  comment: Option.Option<string>,
): NewQuestionReport => ({
  target: { kind: 'written_question', revisionId: QuestionRevisionId.make(revisionId) },
  kind,
  comment: Option.map(comment, text => QuestionReportComment.make(text)),
  location: 'written_session',
  locationId: Option.some(Uuid.make(revisionId)),
  clientVersion: ClientVersion.make('test'),
})

describe('question report rules', () => {
  test('only "other" requires a comment', () => {
    for (const kind of questionReportKindValues) {
      expect(SubmissionPolicy.lacksRequiredComment(report(kind, Option.none()))).toBe(kind === otherReport)
    }

    expect(SubmissionPolicy.lacksRequiredComment(report(otherReport, Option.some('Ambiguous wording')))).toBe(false)
    expect(SubmissionPolicy.lacksRequiredComment(report(wrongAnswerReport, Option.some('Answer B')))).toBe(false)
  })

  test('a written question belongs to the written part and oral content to the oral part', () => {
    expect(
      SubmissionPolicy.examPartOfTarget({
        kind: 'written_question',
        revisionId: QuestionRevisionId.make(revisionId),
      }),
    ).toBe('written')
    expect(
      SubmissionPolicy.examPartOfTarget({ kind: 'oral_question', revisionId: OralRevisionId.make(revisionId) }),
    ).toBe('oral')
    expect(
      SubmissionPolicy.examPartOfTarget({
        kind: 'knowledge_check',
        revisionId: OralKnowledgeCheckRevisionId.make(revisionId),
      }),
    ).toBe('oral')
  })
})

describe('resolution of a status change', () => {
  test.each([
    ['received', 'resolved', Option.some('resolved')],
    ['in_review', 'rejected', Option.some('rejected')],
    ['resolved', 'rejected', Option.some('rejected')],
    ['resolved', 'resolved', Option.none()],
    ['rejected', 'rejected', Option.none()],
    ['received', 'in_review', Option.none()],
    ['resolved', 'received', Option.none()],
  ] as const)('from %s to %s', (previous, status, resolution) => {
    expect(SubmissionPolicy.resolutionOfStatusChange(previous, status)).toEqual(resolution)
  })
})

const submissionId = '0190f6a2-9c1d-7c3e-8a4b-1f2e3d4c5c01'

const sentAppReport = Schema.decodeSync(NewAppReport)({
  submissionId,
  category: 'bug',
  text: 'Czytnik nie przewija strony.',
  pageUrl: 'https://app.inzynierpro.pl/zrodla',
  clientVersion: 'test',
})

const storedAppReport = Schema.decodeSync(Schema.toType(AppReport))({
  id: Uuid.make(revisionId),
  category: sentAppReport.category,
  text: sentAppReport.text,
  pageUrl: sentAppReport.pageUrl,
  status: 'received',
  editorReply: Option.none(),
  createdAt: DateTime.makeUnsafe('2026-12-02T10:00:00.000Z'),
})

const items = [
  { text: 'Omów zasady odbioru robót.', wordingCertainty: 'unsure', note: Option.none() },
  { text: 'Czym jest dziennik budowy?', wordingCertainty: 'unsure', note: Option.none() },
] as const

const context = {
  examSessionId: '90000000-0000-7000-8000-000000000001',
  districtChamberId: Option.none(),
  examPart: 'oral',
  examDate: Option.none(),
} as const

const sentSet = Schema.decodeSync(Schema.toType(NewRecalledQuestionSet))({
  submissionId: Uuid.make(submissionId),
  context,
  items,
})

const storedSet = Schema.decodeSync(Schema.toType(RecalledQuestionSet))({
  id: Uuid.make(revisionId),
  qualificationPathId: Uuid.make(revisionId),
  context: sentSet.context,
  items: sentSet.items,
  status: 'received',
  editorReply: Option.none(),
  createdAt: DateTime.makeUnsafe('2026-12-02T10:00:00.000Z'),
})

describe('a repeated submission', () => {
  test('is the same app report only with the same category and text', () => {
    expect(
      SubmissionPolicy.isSameAppReport(storedAppReport, {
        ...sentAppReport,
        clientVersion: ClientVersion.make('2'),
      }),
    ).toBe(true)
    expect(SubmissionPolicy.isSameAppReport(storedAppReport, { ...sentAppReport, category: 'idea' })).toBe(false)
    expect(
      SubmissionPolicy.isSameAppReport({ ...storedAppReport, text: storedAppReport.category }, sentAppReport),
    ).toBe(false)
  })

  test('is the same recalled set only with the same context and items in order', () => {
    expect(SubmissionPolicy.isSameRecalledSet(storedSet, sentSet)).toBe(true)
    expect(
      SubmissionPolicy.isSameRecalledSet(
        { ...storedSet, items: [storedSet.items[1]!, storedSet.items[0]!] },
        sentSet,
      ),
    ).toBe(false)
    expect(SubmissionPolicy.isSameRecalledSet({ ...storedSet, items: [storedSet.items[0]!] }, sentSet)).toBe(false)
    expect(
      SubmissionPolicy.isSameRecalledSet(
        { ...storedSet, context: { ...storedSet.context, examPart: 'written' } },
        sentSet,
      ),
    ).toBe(false)
  })
})
