import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
  OralCategoryPosition,
  OralRegionalLinkId,
  OralStructureChangeKind,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type {
  QuestionDraftVersion,
  manualQuestionOrigin,
  recalledQuestionOrigin,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type {
  RecordedChangeKind,
  initialRevision,
} from '@inzpro/domain/modules/learning-content/question-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type {
  EditableOralQuestion,
  NewOralRegionalLink,
  OralDraftContent,
  OralDraftRef,
} from '~backend/modules/learning-content/domain/OralDraftModel.js'
import type { oralQuestionMove } from '~backend/modules/learning-content/domain/OralQuestionOrderRules.js'

import type { EssentialReference, ReferenceVerification } from '../domain/QuestionDraftModel.js'
import type { LearningContentWriteError } from './Errors.js'

export class OralDraftRepository extends Context.Service<
  OralDraftRepository,
  {
    readonly lockQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<Option.Option<EditableOralQuestion>, LearningContentWriteError>
    readonly lockQuestionCategory: (
      questionId: OralQuestionId,
    ) => Effect.Effect<boolean, LearningContentWriteError>
    readonly publishableContent: (revisionId: OralRevisionId) => Effect.Effect<
      Option.Option<{
        readonly body: AnyRichContent
        readonly answer: AnyRichContent
      }>,
      LearningContentWriteError
    >
    readonly isWithdrawableRevision: (
      questionId: OralQuestionId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<boolean, LearningContentWriteError>
    readonly lockCategory: (
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<boolean, LearningContentWriteError>
    readonly pathIdsWithCategory: (
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, LearningContentWriteError>
    readonly assignedPathIds: (
      questionId: OralQuestionId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, LearningContentWriteError>
    readonly createQuestion: (question: {
      readonly categoryId: OralQuestionCategoryId
      readonly authorId: UserId
      readonly content: OralDraftContent
      readonly origin: typeof manualQuestionOrigin | typeof recalledQuestionOrigin
      readonly changeKind: typeof initialRevision
    }) => Effect.Effect<OralDraftRef, LearningContentWriteError>
    readonly copyRevisionToDraft: (copy: {
      readonly questionId: OralQuestionId
      readonly sourceRevisionId: OralRevisionId
      readonly authorId: UserId
      readonly origin: typeof manualQuestionOrigin
      readonly changeKind: typeof initialRevision
    }) => Effect.Effect<OralDraftRef, LearningContentWriteError>
    readonly saveDraft: (
      revisionId: OralRevisionId,
      content: OralDraftContent,
    ) => Effect.Effect<QuestionDraftVersion, LearningContentWriteError>
    readonly essentialReferences: (
      revisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<EssentialReference>, LearningContentWriteError>
    readonly recordReferenceVerification: (
      revisionId: OralRevisionId,
      verification: ReferenceVerification,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly recordVerification: (
      revisionId: OralRevisionId,
      verification: {
        readonly verifierId: UserId
        readonly verifiedAt: DateTime.Utc
        readonly expertReasoning: Option.Option<string>
      },
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly publishDraft: (publication: {
      readonly questionId: OralQuestionId
      readonly revisionId: OralRevisionId
      readonly changeKind: RecordedChangeKind
    }) => Effect.Effect<void, LearningContentWriteError>
    readonly discardDraft: (
      revisionId: OralRevisionId,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly removeUnpublishedQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly pathNames: (
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<
      ReadonlyArray<{ readonly pathId: QualificationPathId; readonly name: string }>,
      LearningContentWriteError
    >
    readonly assignPaths: (
      questionId: OralQuestionId,
      categoryId: OralQuestionCategoryId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly unassignPaths: (
      questionId: OralQuestionId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly moveQuestion: (
      question: Pick<EditableOralQuestion, 'id' | 'categoryId'>,
      move: Option.Option.Value<ReturnType<typeof oralQuestionMove>>,
    ) => Effect.Effect<
      ReadonlyArray<{
        readonly id: OralQuestionId
        readonly previousPosition: OralCategoryPosition
        readonly position: OralCategoryPosition
      }>,
      LearningContentWriteError
    >
    readonly regionalLinkContext: (link: NewOralRegionalLink) => Effect.Effect<
      Option.Option<{
        readonly chamberName: string
        readonly validSource: boolean
        readonly alreadyLinked: boolean
      }>,
      LearningContentWriteError
    >
    readonly addRegionalLink: (
      link: NewOralRegionalLink,
      recordedAt: DateTime.Utc,
    ) => Effect.Effect<void, LearningContentWriteError>
    readonly removeRegionalLink: (
      questionId: OralQuestionId,
      linkId: OralRegionalLinkId,
    ) => Effect.Effect<Option.Option<string>, LearningContentWriteError>
    readonly recordStructureChange: (record: {
      readonly questionId: OralQuestionId
      readonly actorId: UserId
      readonly changedAt: DateTime.Utc
      readonly kind: OralStructureChangeKind
      readonly label?: string
      readonly previousPosition?: OralCategoryPosition
      readonly position?: OralCategoryPosition
    }) => Effect.Effect<void, LearningContentWriteError>
  }
>()('api/modules/learning-content/OralDraftRepository') {}
