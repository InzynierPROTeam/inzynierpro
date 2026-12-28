import { chambersManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { applyChamberUpdateOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { type WorkItemId, workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { ChamberProposalWork, WorkItemNotFound } from '~backend/modules/editorial-work/public.js'
import { ExamDateAnnouncements } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import {
  type AnnouncedSession,
  ChamberUpdateProposalLookup,
  ChamberUpdates,
} from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

const notifyLearners = Effect.fnUntraced(function* (session: AnnouncedSession) {
  const learnerPaths = yield* LearnerPaths
  const examDateAnnouncements = yield* ExamDateAnnouncements

  yield* examDateAnnouncements.announce(session, (after, limit) =>
    learnerPaths.sessionLearners(session.sessionId, after, limit),
  )
})

export const execute = Effect.fn('ChamberUpdateProposals.ApplyChamberUpdateCommand.execute')(
  function* ({ actorId, itemId }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const chamberProposalWork = yield* ChamberProposalWork
    const chamberUpdateProposalLookup = yield* ChamberUpdateProposalLookup
    const chamberUpdates = yield* ChamberUpdates

    return yield* transaction.run(
      staffChanges.perform(
        actorId,
        chambersManagePermission,
        Effect.gen(function* () {
          yield* chamberProposalWork.settle(actorId, itemId, workStatusDone)

          const proposal = yield* chamberUpdateProposalLookup.find(itemId)

          if (Option.isNone(proposal)) {
            return yield* new WorkItemNotFound()
          }

          const { change, before } = proposal.value
          const { announcement } = yield* chamberUpdates.apply(change, before)

          if (Option.isSome(announcement)) {
            yield* notifyLearners(announcement.value)
          }
        }),
        () => ({ operation: applyChamberUpdateOperation, resourceId: itemId }),
      ),
    )
  },
)
