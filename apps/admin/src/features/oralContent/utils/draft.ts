import { type OralClassification } from '@inzpro/api-contracts/modules/learning-content/requests'
import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { RichContent, hasRichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import {
  blankRichContent,
  toReferencePayload,
  toReferenceValues,
} from '~admin/features/content/utils/draft'
import type { DraftReferenceValue } from '~admin/features/content/validation'

type OralDraftValues = {
  classification: OralClassification
  expansion: RichContent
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
  classification: {
    difficulty: null,
    importance: [],
    drawing: null,
    calculation: null,
    experience: null,
  },
  expansion: blankRichContent(),
  body: blankRichContent(),
  answer: blankRichContent(),
  references: [],
})

export const toOralDraft = (revision: OralRevision): OralDraftValues => ({
  version: revision.version,
  classification: revision.classification ?? {
    difficulty: null,
    importance: [],
    drawing: null,
    calculation: null,
    experience: null,
  },
  expansion: revision.expansion
    ? Schema.decodeUnknownSync(RichContent)(revision.expansion.content)
    : blankRichContent(),
  body: Schema.decodeUnknownSync(RichContent)(revision.body.content),
  answer: Schema.decodeUnknownSync(RichContent)(revision.answer.content),
  references: toReferenceValues(revision.references),
})

export const toOralDraftContent = ({
  classification,
  expansion,
  body,
  answer,
  references,
}: Omit<OralDraftValues, 'version'>) => ({
  body,
  answer,
  classification,
  expansion: hasRichContent(expansion) ? expansion : null,
  references: toReferencePayload(references),
})
