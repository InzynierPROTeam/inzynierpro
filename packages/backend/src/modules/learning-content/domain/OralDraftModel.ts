import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type {
  OralCategoryPosition,
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import type { RegionalSourceKind } from '@inzpro/domain/modules/learning-content/regional-question-link'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import type { Option } from 'effect'

import type { DraftReference } from './question-draft.model.js'

export type OralDraftContent = {
  readonly body: RichContent
  readonly answer: RichContent
  readonly references: ReadonlyArray<DraftReference>
}

export type NewOralQuestionDraft = OralDraftContent & {
  readonly categoryId: OralQuestionCategoryId
  readonly pathIds?: ReadonlyArray<QualificationPathId>
}

export type OralDraft = {
  readonly revisionId: OralRevisionId
  readonly version: QuestionDraftVersion
}

export type OralDraftRef = OralDraft & {
  readonly questionId: OralQuestionId
}

export type EditableOralQuestion = {
  readonly id: OralQuestionId
  readonly categoryId: OralQuestionCategoryId
  readonly position: OralCategoryPosition
  readonly currentRevisionId: OralRevisionId
  readonly published: boolean
  readonly withdrawn: boolean
  readonly draft: Option.Option<OralDraft & { readonly verified: boolean }>
}

export type NewOralRegionalLink = {
  readonly questionId: OralQuestionId
  readonly districtChamberId: DistrictChamberId
  readonly recalledSetId: Option.Option<RecalledQuestionSetId>
  readonly sourceKind: Option.Option<RegionalSourceKind>
}
