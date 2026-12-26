import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { RecallAssessment, WorkItemSource } from '../../domain/WorkItem.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'

export class WorkItemSources extends Context.Service<
  WorkItemSources,
  {
    readonly list: (
      id: WorkItemId,
      page: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<WorkItemSource>, InfrastructureError>
    readonly assessments: (
      sourceIds: ReadonlyArray<Uuid>,
    ) => Effect.Effect<ReadonlyArray<RecallAssessment>, InfrastructureError>
  }
>()('backend/editorial-work/WorkItemSources') {
  static readonly layer = Layer.effect(
    WorkItemSources,
    Effect.gen(function* () {
      const workItemReader = yield* WorkItemReader

      return WorkItemSources.of({
        list: Effect.fn('EditorialWork.WorkItemSources.list')((id, page) =>
          workItemReader.sources(id, page),
        ),
        assessments: Effect.fn('EditorialWork.WorkItemSources.assessments')(sourceIds =>
          workItemReader.assessments(sourceIds),
        ),
      })
    }),
  )
}
