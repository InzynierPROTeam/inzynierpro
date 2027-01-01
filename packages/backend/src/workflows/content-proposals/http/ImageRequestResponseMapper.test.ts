import { expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { Option } from 'effect'

import * as ImageRequestResponseMapper from './ImageRequestResponseMapper.js'

const id = Uuid.make('0190a000-0000-7000-8000-000000000001')

it('sends the decision, asset and draft as values or null', () => {
  const response = ImageRequestResponseMapper.toImageRequestResponse({
    id,
    proposal: {
      questionId: id,
      field: 'explanation',
      placement: 'end',
      reason: 'spatial',
      description: 'Układ schodów.',
      kind: 'illustration',
      prompt: 'Przekrój biegu schodów.',
    },
    status: 'confirmed',
    decisionReason: Option.some('Potrzebna.'),
    assetId: Option.none(),
    draftId: Option.none(),
  })

  expect(response).toMatchObject({ decisionReason: 'Potrzebna.', assetId: null, draftId: null })
})
