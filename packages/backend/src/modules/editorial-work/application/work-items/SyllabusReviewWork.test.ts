import { describe, expect, it } from '@effect/vitest'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as Ports from '../../testing/WorkItemPorts.js'
import { idOf, itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { SyllabusReviewWork } from './SyllabusReviewWork.js'

const editionId = SyllabusEditionId.make(idOf(32))
const review = itemOf({ id: itemIdOf(1), kind: 'syllabus_review' })

const scenario = (open: boolean) => {
  const journal = makeJournal()
  const stored = Ports.makeStoredItems(journal, [review])

  const repository = Layer.mock(WorkItemRepository)({
    ...stored.methods,
    lockTarget: () => Effect.void,
    lockSyllabusReviews: () => Effect.succeed(open ? [review.id] : []),
  })

  return {
    stored,
    layer: SyllabusReviewWork.layer.pipe(
      Layer.provide(Ports.workItemsOver(repository)),
      Layer.provide(repository),
    ),
  }
}

const register = SyllabusReviewWork.use(work => work.register(editionId))

describe('SyllabusReviewWork', () => {
  it.effect('opens one review of a list edition', () => {
    const missing = scenario(false)
    const open = scenario(true)

    return Effect.gen(function* () {
      yield* register.pipe(Effect.provide(missing.layer))
      yield* register.pipe(Effect.provide(open.layer))

      expect(yield* missing.stored.created).toMatchObject([
        { kind: 'syllabus_review', status: 'open' },
      ])
      expect(yield* open.stored.created).toEqual([])
    })
  })
})
