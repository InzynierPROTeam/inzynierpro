export { ImageProposal, ImageRequest, ImageReview } from './domain/ImageRequest.js'

export { WrittenClassification, OralClassification } from './domain/QuestionDraft.js'

export { ContentProposals } from './application/ContentProposals.js'

export { ContentProposalLookup } from './application/ContentProposalLookup.js'

export { KnowledgeCheckDrafts } from './application/knowledge-check/KnowledgeCheckDrafts.js'

export type {
  ContentProposal,
  NewContentProposal,
  ProposalBasis,
  ProposalSource,
} from './domain/ContentProposal.js'

export type { KnowledgeCheckDraftContent } from './domain/knowledge-check/KnowledgeCheck.js'

export type { OralDraftContent, WrittenDraftContent } from './domain/QuestionDraft.js'

export {
  CompatibilityCheckPending,
  DraftAlreadyOpen,
  UnavailableKnowledgeCheckBasis,
} from './domain/LearningContentErrors.js'

export {
  ContentImageNotFound,
  OralCategoryNotFound,
  OralQuestionNotFound,
  QuestionDocumentNotFound,
  ReferencedDocumentNotFound,
  WrittenQuestionNotFound,
} from './application/LearningContentApplicationErrors.js'

export { UnavailableQuestionPath } from './domain/LearningContentErrors.js'

export { DocumentQuestionPaths } from './application/DocumentQuestionPaths.js'

export { EditorialQuestions } from './application/EditorialQuestions.js'

export { OralQuestionDrafts } from './application/oral/OralQuestionDrafts.js'

export { PublishedQuestionRevisions } from './application/PublishedQuestionRevisions.js'

export type { EditorialPreview, EditorialSearch } from './domain/EditorialQuestion.js'

export {
  withOralQuestionReferences,
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from './application/QuestionReferencesProjection.js'

export { QuestionReferencesService } from './application/QuestionReferencesService.js'

export { WrittenQuestionDrafts } from './application/written/WrittenQuestionDrafts.js'

export { QuestionContentRevision } from './domain/QuestionContentRevision.js'

export type { NewOralQuestionDraft, NewWrittenQuestionDraft } from './domain/QuestionDraft.js'

export type { OralDraftRef, WrittenDraftRef } from './domain/QuestionDraft.js'

export type { QuestionReference } from './domain/QuestionReference.js'

export { questionReferenceContents } from './domain/ReferenceExcerptPolicy.js'

export { OralCategoryTree } from './application/oral/OralCategoryTree.js'

export { DraftReviewService, ReviewRefused } from './application/DraftReviewService.js'

export {
  ClaimedDraft,
  DraftRouting,
  ReviewTarget,
  DraftReview,
  DraftQuote,
  ReviewGuidelines,
} from './domain/DraftReview.js'

export { RegionalLinks } from './application/oral/RegionalLinks.js'

export type { NewOralRegionalLink } from './domain/QuestionDraft.js'

export { EditorialFilters } from './domain/EditorialFilters.js'
