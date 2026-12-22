import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type {
  OralQuestionCategoryId,
  PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import type {
  PathDocumentPosition,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  ContentAsset,
  DocumentEdition,
  DocumentSectionContent,
  NewOralKnowledgeCheck,
  NewOralQuestion,
  NewOralRevision,
  NewQuestion,
  NewQuestionReference,
  NewQuestionRevision,
  OralDraftEdit,
  OralQuestionAssignment,
  OralQuestionCategory,
  OralRevisionWithdrawal,
  QuestionRevisionWithdrawal,
  ReferenceDocument,
  RegionalQuestionLink,
  SectionRelocation,
} from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class LearningContentRepository extends Context.Service<
  LearningContentRepository,
  {
    readonly createDocument: (
      document: ReferenceDocument,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createEdition: (edition: DocumentEdition) => Effect.Effect<void, InfrastructureError>
    readonly addEditionSections: (
      sections: ReadonlyArray<DocumentSectionContent>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly saveSectionContent: (
      section: DocumentSectionContent,
    ) => Effect.Effect<void, InfrastructureError>
    readonly publishEdition: (
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordSectionRelocation: (
      relocation: SectionRelocation,
    ) => Effect.Effect<void, InfrastructureError>
    readonly makeCurrentEdition: (
      documentId: ReferenceDocumentId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly nextDocumentPosition: (
      pathId: QualificationPathId,
    ) => Effect.Effect<PathDocumentPosition, InfrastructureError>
    readonly attachDocument: (
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
      position: PathDocumentPosition,
    ) => Effect.Effect<void, InfrastructureError>
    readonly attachQuestion: (
      pathId: QualificationPathId,
      documentId: ReferenceDocumentId,
      questionId: WrittenQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createAsset: (asset: ContentAsset) => Effect.Effect<void, InfrastructureError>
    readonly createQuestion: (
      question: NewQuestion,
      changeKind: typeof initialRevision,
    ) => Effect.Effect<void, InfrastructureError>
    readonly publishRevision: (
      revision: NewQuestionRevision,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addWrittenReference: (
      revisionId: QuestionRevisionId,
      reference: NewQuestionReference,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawRevision: (
      withdrawal: QuestionRevisionWithdrawal,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createOralCategory: (
      category: OralQuestionCategory,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createOralQuestion: (
      question: NewOralQuestion,
      changeKind: typeof initialRevision,
    ) => Effect.Effect<void, InfrastructureError>
    readonly hasOralCategory: (
      pathId: QualificationPathId,
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly nextOralCategoryPosition: (
      pathId: QualificationPathId,
    ) => Effect.Effect<PathOralCategoryPosition, InfrastructureError>
    readonly attachOralCategory: (
      pathId: QualificationPathId,
      categoryId: OralQuestionCategoryId,
      position: PathOralCategoryPosition,
    ) => Effect.Effect<void, InfrastructureError>
    readonly assignOralQuestion: (
      pathId: QualificationPathId,
      question: OralQuestionAssignment,
    ) => Effect.Effect<void, InfrastructureError>
    readonly linkOralQuestionToChamber: (
      link: RegionalQuestionLink,
    ) => Effect.Effect<void, InfrastructureError>
    readonly editOralDraft: (edit: OralDraftEdit) => Effect.Effect<void, InfrastructureError>
    readonly publishOralRevision: (
      revision: NewOralRevision,
    ) => Effect.Effect<void, InfrastructureError>
    readonly createKnowledgeCheck: (
      check: NewOralKnowledgeCheck,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawOralRevision: (
      withdrawal: OralRevisionWithdrawal,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/learning-content/LearningContentRepository') {}
