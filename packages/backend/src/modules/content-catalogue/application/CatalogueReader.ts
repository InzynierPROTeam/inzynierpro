import type {
  OpenWorkItemFilter,
  QuestionStateFilter,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { Effect } from 'effect'
import type { OffsetPageRequest } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type QuestionStateCatalogueFilter = {
  readonly search?: string | undefined
  readonly pathId?: QualificationPathId | undefined
  readonly state?: QuestionStateFilter | undefined
  readonly openWorkItems?: OpenWorkItemFilter | undefined
}

export type NamedChoiceFilter<Id> = OffsetPageRequest<never> & {
  readonly search?: string | undefined
  readonly id?: Id | undefined
}

export type CataloguePageRequest = OffsetPageRequest<never>

export type CatalogueRead<A> = Effect.Effect<A, InfrastructureError>
