import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, DateTime } from 'effect'
import { CandidateSourcesService } from '~backend/modules/editorial-work/public.js'
import {
  ContentProposalLookup,
  type EditorialFilters,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

type Input = { readonly actorId: UserId; readonly payload: typeof EditorialFilters.Type }

export const execute = Effect.fn('ContentProposals.GetEditorialQueuesQuery.execute')(function* ({
  actorId,
  payload,
}: Input) {
  yield* (yield* StaffAccess).requireContentAccess(actorId)
  const now = yield* DateTime.now

  const [candidates, drafts] = yield* Effect.all(
    [
      (yield* CandidateSourcesService).progress(payload),
      (yield* ContentProposalLookup).progress({ ...payload, now }),
    ],
    { concurrency: 'unbounded' },
  )

  return { ...candidates, ...drafts }
})
