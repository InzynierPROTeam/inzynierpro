import { describe, expect, it } from '@effect/vitest'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { Effect, Layer } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { itemIdOf } from '../../testing/WorkItemSamples.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import * as GetWorkItemQuery from './GetWorkItemQuery.js'

const reading = (reader: Layer.Layer<WorkItemReader>) => Layer.merge(Ports.staffAccess, reader)

const request = { actorId: Ports.editor, itemId: itemIdOf(1) }

describe('GetWorkItemQuery', () => {
  it.effect('names an item that does not exist', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(GetWorkItemQuery.execute(request))).toEqual(new WorkItemNotFound())
    }).pipe(
      Effect.provide(reading(Layer.mock(WorkItemReader)({ find: () => Effect.succeedNone }))),
    ),
  )

  it.effect('refuses anyone who does not handle work without reading', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetWorkItemQuery.execute({ ...request, actorId: Ports.outsider }),
      )

      expect(failure).toEqual(new StaffPermissionMissing({ permission: workItemsHandlePermission }))
    }).pipe(Effect.provide(reading(Layer.mock(WorkItemReader)({})))),
  )
})
