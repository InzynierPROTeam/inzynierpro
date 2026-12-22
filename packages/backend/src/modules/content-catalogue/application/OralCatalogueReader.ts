import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Context, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~backend/database/OffsetPagination.js'

import type { LinkedWorkItem } from '../domain/CatalogueModel.js'
import type {
  OralCategory,
  OralChamber,
  OralQuestionDetails,
  OralQuestionSummary,
  OralRegionalLink,
  OralRevision,
  OralRevisionSummary,
  OralStructureChange,
} from '../domain/OralCatalogueModel.js'
import type {
  CataloguePageRequest,
  CatalogueRead,
  NamedChoiceFilter,
  QuestionStateCatalogueFilter,
} from './CatalogueReader.js'

export type OralCatalogueFilter = OffsetPageRequest<never> &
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
    ) => CatalogueRead<OffsetPage<OralQuestionSummary>>
    readonly question: (id: OralQuestionId) => CatalogueRead<Option.Option<OralQuestionDetails>>
    readonly revisions: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<OralRevisionSummary>>
    readonly revision: (
      id: OralQuestionId,
      revisionId: OralRevisionId,
    ) => CatalogueRead<Option.Option<OralRevision>>
    readonly structureChanges: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<OralStructureChange>>
    readonly workItems: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<LinkedWorkItem>>
    readonly regionalLinks: (
      id: OralQuestionId,
      page: CataloguePageRequest,
    ) => CatalogueRead<OffsetPage<OralRegionalLink>>
    readonly chambers: (filter: OralChamberFilter) => CatalogueRead<OffsetPage<OralChamber>>
    readonly categories: (filter: OralCategoryFilter) => CatalogueRead<OffsetPage<OralCategory>>
  }
>()('api/modules/content-catalogue/OralCatalogueReader') {}
