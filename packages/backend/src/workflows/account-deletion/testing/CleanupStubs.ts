import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { XpDataService } from '~backend/modules/learning-xp/public.js'
import { LearnerMockExamData } from '~backend/modules/mock-exams/public.js'
import { NotificationAccountData } from '~backend/modules/notifications/public.js'
import { OralStudyDataService } from '~backend/modules/oral-study/public.js'
import { AssignmentService } from '~backend/modules/preparation/public.js'
import { ChecklistDataService } from '~backend/modules/qualification-process/public.js'
import { StaffAccountData } from '~backend/modules/staff/public.js'
import { StreakDataService } from '~backend/modules/streak/public.js'
import { SubmissionsDataService } from '~backend/modules/submissions/public.js'
import { LearnerWrittenData } from '~backend/modules/written-study/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const assignedPaths = [
  QualificationPathId.make('0190a000-0000-7000-8000-000000000001'),
  QualificationPathId.make('0190a000-0000-7000-8000-000000000002'),
]

export const cleanupStubs = () => {
  const journal = makeJournal()
  let isPending = true

  const forgetting = (owner: string) => () => journal.note(`forget ${owner}`)

  const resetting = (owner: string) => (_userId: string, pathId: string) =>
    journal.note(`reset ${owner} of ${pathId}`)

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
    Layer.mock(AssignmentService)({
      lockAssignedPaths: () => journal.note('lock paths').pipe(Effect.as(assignedPaths)),
      forgetAccount: forgetting('preparation'),
    }),
    Layer.mock(LearnerMockExamData)({ resetPath: resetting('mock exams') }),
    Layer.mock(LearnerWrittenData)({
      resetPath: resetting('written study'),
      forgetAccount: forgetting('written study'),
    }),
    Layer.mock(OralStudyDataService)({
      resetPath: resetting('oral study'),
      forgetAccount: forgetting('oral study'),
    }),
    Layer.mock(ChecklistDataService)({ resetPath: resetting('checklists') }),
    Layer.mock(XpDataService)({ forgetAccount: forgetting('XP') }),
    Layer.mock(StreakDataService)({ forgetAccount: forgetting('streak') }),
    Layer.mock(SubmissionsDataService)({ forgetAccount: forgetting('submissions') }),
    Layer.mock(NotificationAccountData)({ forgetAccount: forgetting('notifications') }),
    Layer.mock(StaffAccountData)({ forgetAccount: forgetting('staff') }),
  )

  return { journal, layer }
}
