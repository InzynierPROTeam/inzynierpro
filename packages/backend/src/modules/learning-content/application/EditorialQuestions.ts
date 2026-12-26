import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import { Context, Effect, Layer } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  EditorialPreview,
  EditorialQuestion,
  EditorialSearch,
} from '../domain/EditorialQuestion.js'
import { EditorialReader } from './ports/EditorialReader.js'

export class EditorialQuestions extends Context.Service<
  EditorialQuestions,
  {
    readonly search: (
      filter: EditorialSearch & OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<EditorialQuestion>, InfrastructureError>
    readonly previews: (
      ids: ReadonlyArray<Uuid>,
      targets: ReadonlyArray<Uuid>,
    ) => Effect.Effect<ReadonlyArray<EditorialPreview>, InfrastructureError>
  }
>()('backend/learning-content/EditorialQuestions') {
  static readonly layer = Layer.effect(
    EditorialQuestions,
    Effect.gen(function* () {
      const editorialReader = yield* EditorialReader

      return EditorialQuestions.of({
        search: Effect.fn('LearningContent.EditorialQuestions.search')(filter =>
          editorialReader.search(filter),
        ),
        previews: Effect.fn('LearningContent.EditorialQuestions.previews')((ids, targets) =>
          editorialReader.previews(ids, targets),
        ),
      })
    }),
  )
}
