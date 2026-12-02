import { Uuid } from '@inzpro/domain/common/id'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  QuestionReportComment,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { Schema } from 'effect'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const QuestionReportTarget = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(writtenQuestionRevision), revisionId: QuestionRevisionId }),
  Schema.Struct({ kind: Schema.Literal(oralQuestionRevision), revisionId: OralRevisionId }),
  Schema.Struct({
    kind: Schema.Literal(knowledgeCheckRevision),
    revisionId: OralKnowledgeCheckRevisionId,
  }),
])

export type QuestionReportTarget = typeof QuestionReportTarget.Type

export const ReportQuestionPayload = Schema.Struct({
  target: QuestionReportTarget,
  kind: QuestionReportKind,
  comment: Schema.NullOr(QuestionReportComment),
  location: QuestionReportLocation,
  // CONTRACT: the study session, mock exam attempt or quiz the question was shown in; null for a read-only card.
  locationId: Schema.NullOr(Uuid),
  clientVersion: ClientVersion,
})

export type ReportQuestionPayload = typeof ReportQuestionPayload.Type

export const MySubmissionsQuery = CursorPagination
