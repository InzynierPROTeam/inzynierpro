import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { ReferenceChecks } from '~backend/modules/editorial-work/public.js'
import { EditionComparisons, type EditionPair } from '~backend/modules/sources/public.js'

export const openReferenceChecks = Effect.fnUntraced(function* (
  actorId: UserId,
  editions: EditionPair,
) {
  const editionComparisons = yield* EditionComparisons
  const referenceChecks = yield* ReferenceChecks

  const { documentId, fragments, published } = yield* editionComparisons.compare(editions)

  yield* referenceChecks.register({
    actorId,
    documentId,
    editions,
    fragments,
    isPublished: published,
  })
})
