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
import { Option } from 'effect'
import { describe, expect, test } from 'vitest'

import type { NewQuestionReport } from './question-report.model.js'
import { examPartOfTarget, lacksRequiredComment } from './question-report.rules.js'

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
      expect(lacksRequiredComment(report(kind, Option.none()))).toBe(kind === otherReport)
    }

    expect(lacksRequiredComment(report(otherReport, Option.some('Ambiguous wording')))).toBe(false)
    expect(lacksRequiredComment(report(wrongAnswerReport, Option.some('Answer B')))).toBe(false)
  })

  test('a written question belongs to the written part and oral content to the oral part', () => {
    expect(
      examPartOfTarget({
        kind: 'written_question',
        revisionId: QuestionRevisionId.make(revisionId),
      }),
    ).toBe('written')
    expect(
      examPartOfTarget({ kind: 'oral_question', revisionId: OralRevisionId.make(revisionId) }),
    ).toBe('oral')
    expect(
      examPartOfTarget({
        kind: 'knowledge_check',
        revisionId: OralKnowledgeCheckRevisionId.make(revisionId),
      }),
    ).toBe('oral')
  })
})
