import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { WorkItemDescriptions, WorkItemSources } from '~backend/modules/editorial-work/public.js'
import { editor } from '~backend/modules/editorial-work/testing/WorkItemPorts.js'
import { itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'

import * as GetWorkItemContextQuery from './GetWorkItemContextQuery.js'

const layer = Layer.mergeAll(
  Layer.mock(StaffAccess)({ requireContentAccess: () => Effect.void }),
  Layer.mock(WorkItemDescriptions)({ describe: () => Effect.succeedNone }),
  Layer.mock(WorkItemSources)({}),
  Layer.mock(SubmissionsForEditors)({}),
  Layer.mock(EditorialQuestions)({}),
)

describe('GetWorkItemContextQuery', () => {
  it.effect('reports an item that does not exist without reading its sources', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetWorkItemContextQuery.execute({
          actorId: editor,
          itemId: itemIdOf(1),
          page: {},
        }),
      )

      expect(failure._tag).toBe('WorkItemNotFound')
    }).pipe(Effect.provide(layer)),
  )
})
