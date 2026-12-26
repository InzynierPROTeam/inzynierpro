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
