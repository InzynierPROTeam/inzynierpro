import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { CandidateSourcesService } from '~backend/modules/editorial-work/public.js'
import {
  ContentProposalLookup,
  EditorialQuestions,
} from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as GetContentProposalQuery from './GetContentProposalQuery.js'

describe('reading a content proposal', () => {
  it.effect('has nothing to say about a draft no AI client proposed', () =>
    Effect.gen(function* () {
      const found = yield* GetContentProposalQuery.execute({
        actorId: fix.actorId,
        revisionId: fix.writtenDraftId,
      })

      expect(found).toEqual(Option.none())
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(CandidateSourcesService)({}),
          Layer.mock(StaffAccess)({ requireContentAccess: () => Effect.void }),
          Layer.mock(ContentProposalLookup)({ find: () => Effect.succeedNone }),
          Layer.mock(EditorialQuestions)({}),
          Layer.mock(ReferenceDocuments)({}),
        ),
      ),
    ),
  )
})
