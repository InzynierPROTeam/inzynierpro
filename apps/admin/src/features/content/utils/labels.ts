import type { RevisionReference } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import type { GuidelinesKind } from '@inzpro/domain/modules/guidelines/guidelines'
import { documentSectionLabel } from '@inzpro/domain/modules/learning-content/document-section-address'
import {
  manualQuestionOrigin,
  mcpQuestionOrigin,
  publishedQuestionState,
  type QuestionOrigin,
  type QuestionState,
  recalledQuestionOrigin,
  unpublishedQuestionState,
  withdrawnQuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  aidReference,
  directBasisReference,
  type QuestionReferenceKind,
  topicReference,
} from '@inzpro/domain/modules/learning-content/question-reference'
import {
  cosmeticChange,
  initialRevision,
  type RecordedChangeKind,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

export const questionStateNames = {
  [unpublishedQuestionState]: m['content.stateUnpublished'],
  [publishedQuestionState]: m['content.statePublished'],
  [withdrawnQuestionState]: m['content.stateWithdrawn'],
} satisfies Record<QuestionState, () => string>

export const originNames = {
  [manualQuestionOrigin]: m['content.originManual'],
  [recalledQuestionOrigin]: m['content.originRecalled'],
  [mcpQuestionOrigin]: m['content.originMcp'],
} satisfies Record<QuestionOrigin, () => string>

const changeKindNames = {
  [initialRevision]: m['content.changeInitial'],
  [cosmeticChange]: m['content.changeCosmetic'],
  [substantiveChange]: m['content.changeSubstantive'],
} satisfies Record<RecordedChangeKind, () => string>

export const changeKindName = (changeKind: RecordedChangeKind | null) =>
  changeKind === null ? m['content.changeDraft']() : changeKindNames[changeKind]()

export const referenceKindNames = {
  [directBasisReference]: m['content.kindDirectBasis'],
  [aidReference]: m['content.kindAid'],
  [topicReference]: m['content.kindTopic'],
} satisfies Record<QuestionReferenceKind, () => string>

export const referenceLocation = ({
  address,
  page,
}: Pick<RevisionReference, 'address' | 'page'>) => {
  if (address !== null) {
    return documentSectionLabel(address)
  }

  return page === null ? m['content.wholeDocument']() : m['content.pageLabel']({ page })
}

export const referenceTitle = (reference: RevisionReference) =>
  joinWithDivider([reference.document.abbreviation, referenceLocation(reference)], ' · ')

export const authorName = (name: string | null) => name ?? m['content.unknownAuthor']()

type LabelledRevision = {
  createdAt: UtcIsoDateTime
  publishedAt: UtcIsoDateTime | null
  changeKind: RecordedChangeKind | null
  authorName: string | null
}

export const revisionLabel = (revision: LabelledRevision) =>
  joinWithDivider(
    [
      formatTime(revision.createdAt),
      revision.publishedAt === null ? m['content.draft']() : changeKindName(revision.changeKind),
      authorName(revision.authorName),
    ],
    ' · ',
  )

export const guidelinesKindLabel = {
  general: m['guidelines.kindGeneralGuidelines'],
  written_question: m['guidelines.kindWrittenQuestionGuidelines'],
  oral_question: m['guidelines.kindOralQuestionGuidelines'],
  knowledge_check: m['guidelines.kindKnowledgeCheckGuidelines'],
  verification: m['guidelines.kindVerificationGuidelines'],
  images: m['guidelines.kindImagesGuidelines'],
  site_article: m['guidelines.kindSiteArticleGuidelines'],
  faq: m['guidelines.kindFaqGuidelines'],
} satisfies Record<GuidelinesKind, () => string>
