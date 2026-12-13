import type { WrittenRevision } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { writtenAnswerCount } from '@inzpro/domain/modules/learning-content/question-draft'
import { RichContent, richContentVersion } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'

import type { DraftValues } from '../validation'

export const emptyDraft = (): DraftValues => ({
  documentId: '',
  pathIds: undefined,
  body: '',
  answers: Array.from({ length: writtenAnswerCount }, () => ''),
  correctAnswerIndex: 0,
  explanation: Schema.decodeSync(RichContent)({
    version: richContentVersion,
    doc: { type: 'doc', content: [{ type: 'paragraph' }] },
  }),
})

export const toDraft = (revision: WrittenRevision): DraftValues => ({
  documentId: '',
  pathIds: undefined,
  body: revision.body,
  answers: revision.answers.map(answer => answer.text),
  correctAnswerIndex: revision.answers.findIndex(answer => answer.isCorrect),
  explanation: Schema.decodeUnknownSync(RichContent)(revision.explanation.content),
})

export const toDraftContent = ({
  body,
  answers,
  correctAnswerIndex,
  explanation,
}: DraftValues) => ({
  body: body.trim(),
  answers: answers.map((text, index) => ({
    text: text.trim(),
    isCorrect: index === correctAnswerIndex,
  })),
  explanation,
})
