import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralCategoryPosition,
  OralQuestionId,
  OralRegionalLinkId,
  OralRevisionId,
  OralStructureChangeKind,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import type { RecordedChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  EditableOralQuestion,
  EssentialReference,
  NewOralRegionalLink,
  OralDraft,
  OralDraftContent,
  OralDraftRef,
  ReferenceVerification,
} from '../../domain/QuestionDraft.js'
import type { RevisionPublication } from '../../domain/QuestionLifecycle.js'

export type MovedOralQuestion = {
  readonly id: OralQuestionId
  readonly previousPosition: OralCategoryPosition
  readonly position: OralCategoryPosition
}

export type OralStructureChange = {
  readonly questionId: OralQuestionId
  readonly actorId: UserId
  readonly changedAt: DateTime.Utc
  readonly kind: OralStructureChangeKind
  readonly label?: string
  readonly previousPosition?: OralCategoryPosition
  readonly position?: OralCategoryPosition
}

export type RegionalLinkContext = {
  readonly chamberName: string
  readonly validSource: boolean
  readonly alreadyLinked: boolean
}

export class OralQuestionRepository extends Context.Service<
  OralQuestionRepository,
  {
    readonly lockCategory: (
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly lockQuestionCategory: (
      questionId: OralQuestionId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly lockQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<Option.Option<EditableOralQuestion>, InfrastructureError>
    readonly revisionPublication: (
      questionId: OralQuestionId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<Option.Option<RevisionPublication>, InfrastructureError>
    readonly createQuestion: (question: {
      readonly categoryId: OralQuestionCategoryId
      readonly authorId: UserId
      readonly content: OralDraftContent
      readonly origin: QuestionOrigin
      readonly changeKind: RecordedChangeKind
    }) => Effect.Effect<OralDraftRef, InfrastructureError>
    readonly copyRevisionToDraft: (copy: {
      readonly questionId: OralQuestionId
      readonly sourceRevisionId: OralRevisionId
      readonly authorId: UserId
      readonly origin: QuestionOrigin
    }) => Effect.Effect<OralDraftRef, InfrastructureError>
    readonly saveDraft: (
      revisionId: OralRevisionId,
      content: OralDraftContent,
    ) => Effect.Effect<OralDraft['version'], InfrastructureError>
    readonly essentialReferences: (
      revisionId: OralRevisionId,
    ) => Effect.Effect<ReadonlyArray<EssentialReference>, InfrastructureError>
    readonly recordReferenceVerification: (
      revisionId: OralRevisionId,
      verification: ReferenceVerification,
    ) => Effect.Effect<void, InfrastructureError>
    readonly recordVerification: (
      revisionId: OralRevisionId,
      verification: {
        readonly verifierId: UserId
        readonly verifiedAt: DateTime.Utc
        readonly expertReasoning: Option.Option<string>
      },
    ) => Effect.Effect<void, InfrastructureError>
    readonly publishableContent: (
      revisionId: OralRevisionId,
    ) => Effect.Effect<
      Option.Option<{ readonly body: AnyRichContent; readonly answer: AnyRichContent }>,
      InfrastructureError
    >
    readonly publishDraft: (publication: {
      readonly questionId: OralQuestionId
      readonly revisionId: OralRevisionId
      readonly changeKind: RecordedChangeKind
      readonly substantiveRevisionId: OralRevisionId
    }) => Effect.Effect<void, InfrastructureError>
    readonly discardDraft: (revisionId: OralRevisionId) => Effect.Effect<void, InfrastructureError>
    readonly removeUnpublishedQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly withdrawRevision: (withdrawal: {
      readonly revisionId: OralRevisionId
      readonly reason: string
    }) => Effect.Effect<void, InfrastructureError>
    readonly pathIdsWithCategory: (
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly assignedPathIds: (
      questionId: OralQuestionId,
    ) => Effect.Effect<ReadonlyArray<QualificationPathId>, InfrastructureError>
    readonly pathNames: (
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<
      ReadonlyArray<{ readonly pathId: QualificationPathId; readonly name: string }>,
      InfrastructureError
    >
    readonly assignPaths: (
      questionId: OralQuestionId,
      categoryId: OralQuestionCategoryId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly unassignPaths: (
      questionId: OralQuestionId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, InfrastructureError>
    readonly moveQuestion: (
      question: Pick<EditableOralQuestion, 'id' | 'categoryId'>,
      move: {
        readonly from: number
        readonly to: number
        readonly destination: number
        readonly shift: number
      },
    ) => Effect.Effect<ReadonlyArray<MovedOralQuestion>, InfrastructureError>
    readonly regionalLinkContext: (
      link: NewOralRegionalLink,
    ) => Effect.Effect<Option.Option<RegionalLinkContext>, InfrastructureError>
    readonly addRegionalLink: (
      link: NewOralRegionalLink,
    ) => Effect.Effect<void, InfrastructureError>
    readonly removeRegionalLink: (
      questionId: OralQuestionId,
      linkId: OralRegionalLinkId,
    ) => Effect.Effect<Option.Option<string>, InfrastructureError>
    readonly addStructureChange: (
      change: OralStructureChange,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning-content/OralQuestionRepository') {}
