import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Layer, Option, Ref } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as Ports from '../../testing/WorkItemPorts.js'
import { idOf, itemIdOf, itemOf } from '../../testing/WorkItemSamples.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { EditionReviewWork } from './EditionReviewWork.js'

const editionId = DocumentEditionId.make(idOf(30))
const buildId = EliBuildId.make(idOf(31))

const reviews = [1, 2].map(number => itemOf({ id: itemIdOf(number), kind: 'edition_review' }))

const scenario = (hasReview = false) => {
  const journal = makeJournal()
  const stored = Ports.makeStoredItems(journal, reviews)
  const builds = Ref.makeUnsafe<ReadonlyArray<string>>([])

  const repository = Layer.mock(WorkItemRepository)({
    ...stored.methods,
    hasBuildReview: () => Effect.succeed(hasReview),
    addBuildSource: (id, build) => Ref.update(builds, seen => [...seen, `${id} ${build}`]),
    lockEditionReviews: () => Effect.succeed(reviews.map(review => review.id)),
  })

  return {
    journal,
    stored,
    builds: Ref.get(builds),
    layer: EditionReviewWork.layer.pipe(
      Layer.provide(Ports.workItemsOver(repository)),
      Layer.provide(repository),
    ),
  }
}

const register = (isPublished: boolean) =>
  EditionReviewWork.use(work => work.register(editionId, buildId, isPublished))

describe('EditionReviewWork', () => {
  it.effect('opens a review of a build, already done for a published edition', () => {
    const pending = scenario()
    const published = scenario()

    return Effect.gen(function* () {
      yield* register(false).pipe(Effect.provide(pending.layer))
      yield* register(true).pipe(Effect.provide(published.layer))

      expect(yield* pending.stored.created).toMatchObject([
        { kind: 'edition_review', status: 'open' },
      ])
      expect(yield* published.stored.created).toMatchObject([{ status: 'done' }])
      expect(yield* pending.stored.saved).toEqual([
        WorkItemEvent.TargetAdded({
          itemId: Ports.createdId,
          target: { type: 'document_edition', targetId: editionId },
        }),
      ])
      expect(yield* pending.builds).toEqual([`${Ports.createdId} ${buildId}`])
      expect(pending.journal.entries).toEqual(['history attached by system'])
    })
  })

  it.effect('opens nothing for a build that has its review', () => {
    const { stored, layer } = scenario(true)

    return Effect.gen(function* () {
      yield* register(false)

      expect(yield* stored.created).toEqual([])
    }).pipe(Effect.provide(layer))
  })

  it.effect('dismisses every open review of a discarded edition', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      yield* EditionReviewWork.use(work => work.dismiss(Ports.editor, editionId))

      expect(yield* stored.saved).toEqual(
        reviews.map(review =>
          WorkItemEvent.StatusChanged({
            itemId: review.id,
            status: 'dismissed',
            reason: Option.none(),
          }),
        ),
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('closes every open review of the edition', () => {
    const { stored, layer } = scenario()

    return Effect.gen(function* () {
      yield* EditionReviewWork.use(work => work.finish(Ports.editor, editionId))

      expect(yield* stored.saved).toEqual(
        reviews.map(review =>
          WorkItemEvent.StatusChanged({ itemId: review.id, status: 'done', reason: Option.none() }),
        ),
      )
    }).pipe(Effect.provide(layer))
  })
})
