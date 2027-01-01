import { expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { Option } from 'effect'

import * as CategoryReviewResponseMapper from './CategoryReviewResponseMapper.js'

it('sends absent documents and mappings as null', () => {
  const response = CategoryReviewResponseMapper.toCategoryReviewResponse({
    roots: [
      {
        id: Uuid.make('0190a000-0000-7000-8000-000000000001'),
        kind: 'topic',
        name: 'Schody',
        documentId: Option.none(),
        documentTitle: Option.none(),
        pathIds: [],
      },
    ],
    children: [],
    mappings: Option.none(),
  })

  expect(response).toMatchObject({
    roots: [{ documentId: null, documentTitle: null }],
    mappings: null,
  })
})
