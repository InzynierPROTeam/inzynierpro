import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import type { ReferenceChecks } from '~backend/modules/editorial-work/public.js'
import type { EditionComparisons, EditionPair } from '~backend/modules/sources/public.js'

export const openReferenceChecks = Effect.fnUntraced(function* (
  editionComparisons: typeof EditionComparisons.Service,
  referenceChecks: typeof ReferenceChecks.Service,
  actorId: UserId,
  editions: EditionPair,
) {
  const { documentId, fragments, published } = yield* editionComparisons.compare(editions)

  yield* referenceChecks.register({
    actorId,
    documentId,
    editions,
    fragments,
    isPublished: published,
  })
})
