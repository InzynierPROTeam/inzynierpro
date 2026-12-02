import type { Uuid } from '@inzpro/domain/common/id'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Schema } from 'effect'

export const QuestionContentRevision = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(writtenQuestionRevision), revisionId: QuestionRevisionId }),
  Schema.Struct({ kind: Schema.Literal(oralQuestionRevision), revisionId: OralRevisionId }),
  Schema.Struct({
    kind: Schema.Literal(knowledgeCheckRevision),
    revisionId: OralKnowledgeCheckRevisionId,
  }),
])

export type QuestionContentRevision = typeof QuestionContentRevision.Type

export type QuestionContentRevisionText = {
  readonly revisionId: Uuid
  readonly text: string
}
