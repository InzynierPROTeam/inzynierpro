import { Option } from 'effect'

import type { CategoryReview } from '../domain/CategoryReview.js'

export const toCategoryReviewResponse = (review: CategoryReview) => ({
  ...review,
  roots: review.roots.map(root => ({
    ...root,
    documentId: Option.getOrNull(root.documentId),
    documentTitle: Option.getOrNull(root.documentTitle),
  })),
  mappings: Option.getOrNull(review.mappings),
})
