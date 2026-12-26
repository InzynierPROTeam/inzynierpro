import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { LinkedWorkItem } from '../../domain/CatalogueModel.js'
import type {
  OralCategory,
  OralChamber,
  OralQuestionDetails,
  OralQuestionSummary,
  OralRegionalLink,
  OralRevision,
  OralRevisionSummary,
  OralStructureChange,
} from '../../domain/OralCatalogueModel.js'
import type {
  CataloguePageRequest,
  NamedChoiceFilter,
  QuestionStateCatalogueFilter,
} from './CatalogueReader.js'

export type OralCatalogueFilter = OffsetPageRequest<'updatedAt' | 'position'> &
  QuestionStateCatalogueFilter & {
    readonly categoryId?: OralQuestionCategoryId | undefined
  }

export type OralCategoryFilter = NamedChoiceFilter<OralQuestionCategoryId>

export type OralChamberFilter = NamedChoiceFilter<DistrictChamberId>

export class OralCatalogueReader extends Context.Service<
  OralCatalogueReader,
  {
    readonly questions: (
      filter: OralCatalogueFilter,
    ) => Effect.Effect<OffsetPage<OralQuestionSummary>, InfrastructureError>
    readonly question: (
      id: OralQuestionId,
    ) => Effect.Effect<Option.Option<OralQuestionDetails>, InfrastructureError>
    readonly revisions: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<OralRevisionSummary>, InfrastructureError>
    readonly revision: (
      id: OralQuestionId,
      revisionId: OralRevisionId,
    ) => Effect.Effect<Option.Option<OralRevision>, InfrastructureError>
    readonly structureChanges: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<OralStructureChange>, InfrastructureError>
    readonly workItems: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<LinkedWorkItem>, InfrastructureError>
    readonly regionalLinks: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => Effect.Effect<OffsetPage<OralRegionalLink>, InfrastructureError>
    readonly chambers: (
      filter: OralChamberFilter,
    ) => Effect.Effect<OffsetPage<OralChamber>, InfrastructureError>
    readonly categories: (
      filter: OralCategoryFilter,
    ) => Effect.Effect<OffsetPage<OralCategory>, InfrastructureError>
  }
>()('backend/content-catalogue/OralCatalogueReader') {}
