import { type WrittenClassification } from '@inzpro/api-contracts/modules/learning-content/requests'
import { type WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import {
  writtenAnswerCount,
  type QuestionDraftVersion,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import {
  blankRichContent,
  toReferencePayload,
  toReferenceValues,
} from '~admin/features/content/utils/draft'
import type { DraftReferenceValue } from '~admin/features/content/validation'

type DraftValues = {
  classification: WrittenClassification
  version: QuestionDraftVersion
  body: string
  answers: Array<string>
  correctAnswerIndex: number
  explanation: RichContent
  references: Array<DraftReferenceValue>
}

type NewQuestionValues = Omit<DraftValues, 'version'> & {
  documentId: string
  pathIds: Array<QualificationPathId> | undefined
}

export const emptyQuestion = (): NewQuestionValues => ({
  documentId: '',
  pathIds: undefined,
  classification: { difficulty: null, importance: [] },
  body: '',
  answers: Array.from({ length: writtenAnswerCount }, () => ''),
  correctAnswerIndex: 0,
  explanation: blankRichContent(),
  references: [],
})

export const toDraft = (revision: WrittenRevision): DraftValues => ({
  version: revision.version,
  classification: revision.classification ?? { difficulty: null, importance: [] },
  body: revision.body,
  answers: revision.answers.map(answer => answer.text),
  correctAnswerIndex: revision.answers.findIndex(answer => answer.isCorrect),
  explanation: Schema.decodeUnknownSync(RichContent)(revision.explanation.content),
  references: toReferenceValues(revision.references),
})

export const toDraftContent = ({
  classification,
  body,
  answers,
  correctAnswerIndex,
  explanation,
  references,
}: Omit<DraftValues, 'version'>) => ({
  body: body.trim(),
  answers: answers.map((text, index) => ({
    text: text.trim(),
    isCorrect: index === correctAnswerIndex,
  })),
  explanation,
  classification,
  references: toReferencePayload(references),
})
