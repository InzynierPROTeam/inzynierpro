import { type WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  QuestionDraftVersion,
  writtenAnswerCount,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import {
  blankRichContent,
  toReferencePayload,
  toReferenceValues,
} from '~admin/features/content/utils/draft'

import { type DraftValues } from '../validation'

export const emptyDraft = (): DraftValues => ({
  version: QuestionDraftVersion.make(1),
  documentId: '',
  pathIds: undefined,
  body: '',
  answers: Array.from({ length: writtenAnswerCount }, () => ''),
  correctAnswerIndex: 0,
  explanation: blankRichContent(),
  references: [],
})

export const toDraft = (revision: WrittenRevision, documentId: string): DraftValues => ({
  version: revision.version,
  documentId,
  pathIds: undefined,
  body: revision.body,
  answers: revision.answers.map(answer => answer.text),
  correctAnswerIndex: revision.answers.findIndex(answer => answer.isCorrect),
  explanation: Schema.decodeUnknownSync(RichContent)(revision.explanation.content),
  references: toReferenceValues(revision.references),
})

export const toDraftContent = ({
  body,
  answers,
  correctAnswerIndex,
  explanation,
  references,
}: DraftValues) => ({
  body: body.trim(),
  answers: answers.map((text, index) => ({
    text: text.trim(),
    isCorrect: index === correctAnswerIndex,
  })),
  explanation,
  references: toReferencePayload(references),
})
