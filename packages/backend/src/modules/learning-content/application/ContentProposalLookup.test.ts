import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { Effect, Layer, Option } from 'effect'

import { ContentProposalLookup } from './ContentProposalLookup.js'
import { ContentProposalReader } from './ports/ContentProposalReader.js'

describe('ContentProposalLookup', () => {
  it.effect('answers nothing for a draft no client proposed', () =>
    Effect.gen(function* () {
      const found = yield* ContentProposalLookup.use(contentProposalLookup =>
        contentProposalLookup.find(Uuid.make('40000000-0000-7000-8000-000000000001')),
      )

      expect(found).toEqual(Option.none())
    }).pipe(
      Effect.provide(
        ContentProposalLookup.layer.pipe(
          Layer.provide(Layer.mock(ContentProposalReader)({ find: () => Effect.succeedNone })),
        ),
      ),
    ),
  )
})
