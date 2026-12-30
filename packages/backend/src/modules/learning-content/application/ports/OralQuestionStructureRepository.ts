import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralCategoryPosition,
  OralQuestionId,
  OralRegionalLinkId,
  OralStructureChangeKind,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type {
  OralQuestionCategoryId,
  OralSubcategoryId,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { EditableOralQuestion, NewOralRegionalLink } from '../../domain/QuestionDraft.js'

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

export class OralQuestionStructureRepository extends Context.Service<
  OralQuestionStructureRepository,
  {
    readonly hasChild: (
      categoryId: OralQuestionCategoryId,
      subcategoryId: OralSubcategoryId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly lockCategory: (
      categoryId: OralQuestionCategoryId,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly lockQuestionCategory: (
      questionId: OralQuestionId,
    ) => Effect.Effect<boolean, InfrastructureError>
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
>()('backend/learning-content/OralQuestionStructureRepository') {}
