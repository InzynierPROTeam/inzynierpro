import type { WrittenRevisionSummary } from '@inzpro/api-contracts/modules/content-catalogue/responses'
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
  cosmeticChange,
  initialRevision,
  type RecordedChangeKind,
  substantiveChange,
} from '@inzpro/domain/modules/learning-content/question-revision'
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

export const authorName = (name: string | null) => name ?? m['content.unknownAuthor']()

export const revisionLabel = (revision: WrittenRevisionSummary) =>
  [
    formatTime(revision.createdAt),
    revision.publishedAt === null ? m['content.draft']() : changeKindName(revision.changeKind),
    authorName(revision.authorName),
  ].join(' · ')
