import type {
  KnowledgeCheckFormat,
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'

export type KnowledgeCheckDraftContent = {
  readonly format: KnowledgeCheckFormat
  readonly prompt: string
  readonly options: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>
  readonly explanation: RichContent
}

export type KnowledgeCheckTarget = {
  readonly questionId: OralQuestionId
  readonly checkId: OralKnowledgeCheckId
}

export type KnowledgeCheckRevisionRef = KnowledgeCheckTarget & {
  readonly revisionId: OralKnowledgeCheckRevisionId
}

export type KnowledgeCheckDraft = {
  readonly revisionId: OralKnowledgeCheckRevisionId
  readonly version: QuestionDraftVersion
}

export type KnowledgeCheckDraftRef = KnowledgeCheckTarget & KnowledgeCheckDraft

export type KnowledgeCheck = {
  readonly id: OralKnowledgeCheckId
  readonly currentRevisionId: OralKnowledgeCheckRevisionId
  readonly published: boolean
  readonly withdrawn: boolean
  readonly outdated: boolean
  readonly draft: Option.Option<KnowledgeCheckDraft>
}

export type KnowledgeCheckBasis = {
  readonly currentRevisionId: OralRevisionId
  readonly published: boolean
  readonly withdrawn: boolean
}
