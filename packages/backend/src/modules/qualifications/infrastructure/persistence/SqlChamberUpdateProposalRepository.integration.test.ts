import { expect } from '@effect/vitest'
import { staffRole } from '@inzpro/domain/common/role'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Layer, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import { ChamberUpdateProposalReader } from '../../application/ports/ChamberUpdateProposalReader.js'
import { ChamberUpdateProposalRepository } from '../../application/ports/ChamberUpdateProposalRepository.js'
import * as samples from '../../testing/ChamberUpdateSamples.js'
import * as SqlChamberUpdateProposalReader from './SqlChamberUpdateProposalReader.js'
import * as SqlChamberUpdateProposalRepository from './SqlChamberUpdateProposalRepository.js'

const subjects = Layer.mergeAll(
  SqlChamberUpdateProposalReader.layer,
  SqlChamberUpdateProposalRepository.layer,
).pipe(Layer.provideMerge(onTestDatabase(staffModule)))

integration('SqlChamberUpdateProposalRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('keeps a change with the values it replaces and its author', () =>
      Effect.gen(function* () {
        const chamberUpdateProposalRepository = yield* ChamberUpdateProposalRepository
        const chamberUpdateProposalReader = yield* ChamberUpdateProposalReader
        const { userId } = yield* staffVisitor({ role: staffRole, permissions: [] })
        const itemId = WorkItemId.make('40000000-0000-7000-8000-000000000301')

        yield* chamberUpdateProposalRepository.add({
          itemId,
          authorId: userId,
          change: samples.officeChange,
          before: Option.some(samples.officeBefore),
        })

        const found = Option.getOrThrow(yield* chamberUpdateProposalReader.find(itemId))

        expect(found.change).toEqual(samples.officeChange)
        expect(found.before).toEqual(Option.some(samples.officeBefore))
        expect(Option.isSome(found.authorName)).toBe(true)
      }),
    )
  })
})
