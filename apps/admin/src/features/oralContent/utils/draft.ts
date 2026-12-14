import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import {
  blankRichContent,
  toReferencePayload,
  toReferenceValues,
} from '~admin/features/content/utils/draft'
import type { DraftReferenceValue } from '~admin/features/content/validation'

type OralDraftValues = {
  version: QuestionDraftVersion
  body: RichContent
  answer: RichContent
  references: Array<DraftReferenceValue>
}

type NewOralQuestionValues = Omit<OralDraftValues, 'version'> & {
  categoryId: string
  pathIds: Array<QualificationPathId> | undefined
}

export const emptyOralQuestion = (): NewOralQuestionValues => ({
  categoryId: '',
  pathIds: undefined,
  body: blankRichContent(),
  answer: blankRichContent(),
  references: [],
})

export const toOralDraft = (revision: OralRevision): OralDraftValues => ({
  version: revision.version,
  body: Schema.decodeUnknownSync(RichContent)(revision.body.content),
  answer: Schema.decodeUnknownSync(RichContent)(revision.answer.content),
  references: toReferenceValues(revision.references),
})

export const toOralDraftContent = ({
  body,
  answer,
  references,
}: Pick<OralDraftValues, 'body' | 'answer' | 'references'>) => ({
  body,
  answer,
  references: toReferencePayload(references),
})
