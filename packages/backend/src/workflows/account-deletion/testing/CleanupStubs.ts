import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { GamificationAccountData } from '~backend/modules/gamification/public.js'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { NotificationAccountData } from '~backend/modules/notifications/public.js'
import { OralStudyAccountData } from '~backend/modules/oral-study/public.js'
import { PathLearningStateService } from '~backend/modules/path-reset/public.js'
import { PreparationAccountData } from '~backend/modules/preparation/public.js'
import { StaffAccountData } from '~backend/modules/staff/public.js'
import { SubmissionsDataService } from '~backend/modules/submissions/public.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const assignedPaths = [
  QualificationPathId.make('0190a000-0000-7000-8000-000000000001'),
  QualificationPathId.make('0190a000-0000-7000-8000-000000000002'),
]

export const cleanupStubs = () => {
  const journal = makeJournal()
  let isPending = true

  const forgetting = (owner: string) => () => journal.note(`forget ${owner}`)

  const layer = Layer.mergeAll(
    journal.transaction,
    Layer.mock(AccountDeletion)({
      lockPending: () => journal.note('lock account').pipe(Effect.map(() => isPending)),
      deleteUser: () =>
        journal.note('delete user').pipe(
          Effect.map(() => {
            isPending = false
          }),
        ),
    }),
    Layer.mock(PreparationAccountData)({
      lockAssignedPaths: () => journal.note('lock paths').pipe(Effect.as(assignedPaths)),
      forgetAccount: forgetting('preparation'),
    }),
    Layer.mock(PathLearningStateService)({
      deletePathLearningState: (_userId, pathId) => journal.note(`delete path state of ${pathId}`),
    }),
    Layer.mock(WrittenStudyAccountData)({ forgetAccount: forgetting('written study') }),
    Layer.mock(OralStudyAccountData)({ forgetAccount: forgetting('oral study') }),
    Layer.mock(GamificationAccountData)({ forgetAccount: forgetting('gamification') }),
    Layer.mock(SubmissionsDataService)({ forgetAccount: forgetting('submissions') }),
    Layer.mock(NotificationAccountData)({ forgetAccount: forgetting('notifications') }),
    Layer.mock(StaffAccountData)({ forgetAccount: forgetting('staff') }),
  )

  return { journal, layer }
}
