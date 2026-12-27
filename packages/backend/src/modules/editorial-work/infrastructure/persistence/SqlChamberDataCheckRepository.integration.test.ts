import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ChamberDataCheckRepository } from '../../application/ports/ChamberDataCheckRepository.js'
import { WorkItemRepository } from '../../application/ports/WorkItemRepository.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as SqlChamberDataCheckRepository from './SqlChamberDataCheckRepository.js'
import * as SqlWorkItemRepository from './SqlWorkItemRepository.js'

const chamberId = Uuid.make('50000000-0000-7000-8000-000000000001')

integration('SqlChamberDataCheckRepository', shared => {
  shared.layer(
    onTestDatabase(
      Layer.mergeAll(
        SqlChamberDataCheckRepository.layer,
        SqlWorkItemRepository.layer,
        Transaction.layer,
      ),
    ),
  )(it => {
    it.effect('lists the open checks of chambers', () =>
      Effect.gen(function* () {
        const chamberDataCheckRepository = yield* ChamberDataCheckRepository
        const workItemRepository = yield* WorkItemRepository

        const itemId = yield* workItemRepository.create({
          kind: 'chamber_data_check',
          title: Option.some('PIIB'),
          description: '',
          priority: 'normal',
          status: 'open',
          previousId: Option.none(),
          questionId: Option.none(),
        })

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId,
            target: { type: 'general_chamber', targetId: chamberId },
          }),
        ])
        yield* chamberDataCheckRepository.add({
          itemId,
          reason: 'stale_contacts',
          examSessionId: Option.none(),
        })

        const open = yield* (yield* Transaction).run(chamberDataCheckRepository.lockOpen)

        expect(open).toContainEqual({
          itemId,
          chamberType: 'general_chamber',
          chamberId,
          reason: 'stale_contacts',
          examSessionId: Option.none(),
        })
      }),
    )
  })
})
