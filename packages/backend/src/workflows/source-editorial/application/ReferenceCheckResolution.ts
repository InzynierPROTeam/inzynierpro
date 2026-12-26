import { Effect } from 'effect'
import {
  citedFragments,
  coversCitedFragments,
  type ReferenceCheck,
  ReferenceCheckRecords,
} from '~backend/modules/editorial-work/public.js'
import type { EditionComparisons } from '~backend/modules/sources/public.js'

export type EditionComparison = Effect.Success<
  ReturnType<typeof EditionComparisons.Service.compare>
>

export const canResolveReferenceCheck = Effect.fn(
  'SourceEditorial.ReferenceCheckResolution.canResolveReferenceCheck',
)(function* (check: ReferenceCheck, comparison: EditionComparison) {
  const referenceCheckRecords = yield* ReferenceCheckRecords

  if (!(yield* referenceCheckRecords.isRevisionCurrent(check)) || !comparison.published) {
    return false
  }

  const cited = yield* referenceCheckRecords.essentialAddresses(
    comparison.documentId,
    check.revisionId,
  )

  return coversCitedFragments(check.fragments, citedFragments(comparison.fragments, cited))
})
