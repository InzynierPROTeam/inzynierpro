import type { Uuid } from '@inzpro/domain/common/id'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { AnyRichContent } from '@inzpro/rich-content/rich-content'
import { Context, type Effect, type Option } from 'effect'
import type { OffsetPage, OffsetPageRequest } from '~backend/database/OffsetPagination.js'

import type { LearningContentReadError } from './Errors.js'

export type CatalogueFilter = OffsetPageRequest<never> & { search: string }

type Question = { id: Uuid; type: QuestionContentRevisionKind; name: string }

export type EditorialPreview = {
  revisionId: Uuid
  questionId: Uuid
  questionText: string
  current: boolean
  oralBody: Option.Option<AnyRichContent>
  solution: AnyRichContent
  answers: ReadonlyArray<{ text: string; correct: boolean }>
}

export class EditorialReader extends Context.Service<
  EditorialReader,
  {
    search: (
      filter: CatalogueFilter,
    ) => Effect.Effect<OffsetPage<Question>, LearningContentReadError>
    previews: (
      ids: ReadonlyArray<Uuid>,
      targets: ReadonlyArray<Uuid>,
    ) => Effect.Effect<ReadonlyArray<EditorialPreview>, LearningContentReadError>
  }
>()('api/modules/learning-content/EditorialReader') {}
