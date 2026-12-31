import { Uuid } from '@inzpro/domain/common/id'
import { CandidateKind } from '@inzpro/domain/modules/candidates/candidate'
import {
  adminVerification,
  mcpVerification,
  QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { Schema } from 'effect'

export const PublicationDraft = Schema.Struct({
  questionId: Uuid,
  revisionId: Uuid,
  version: QuestionDraftVersion,
  origin: Schema.Literals([adminVerification, mcpVerification]),
  suggestion: RecordedChangeKind,
  withdrawn: Schema.Boolean,
  previousId: Schema.OptionFromNullOr(Uuid),
  title: Schema.String,
})

export const BatchSummary = Schema.Struct({
  kind: CandidateKind,
  groupId: Uuid,
  name: Schema.String,
  fresh: QuestionCount,
  fixes: QuestionCount,
  converted: QuestionCount,
  rejected: QuestionCount,
  duplicates: QuestionCount,
})

export const PublicationBatch = Schema.Struct({
  ...BatchSummary.fields,
  drafts: Schema.Array(PublicationDraft),
})

export type PublicationBatch = typeof PublicationBatch.Type
