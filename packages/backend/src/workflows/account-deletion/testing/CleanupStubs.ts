import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { Effect, Layer, Option } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { GamificationAccountData } from '~backend/modules/gamification/public.js'
import { AccountDeletion, AccountSessions } from '~backend/modules/identity/public.js'
import { MockExamAccountData } from '~backend/modules/mock-exams/public.js'
import { NotificationAccountData } from '~backend/modules/notifications/public.js'
import { OralStudyAccountData } from '~backend/modules/oral-study/public.js'
import { PreparationAccountData } from '~backend/modules/preparation/public.js'
import { StaffAccountData, StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionsAccountData } from '~backend/modules/submissions/public.js'
import { WrittenStudyAccountData } from '~backend/modules/written-study/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

export const assignedPaths = [
  QualificationPathId.make('0190a000-0000-7000-8000-000000000001'),
  QualificationPathId.make('0190a000-0000-7000-8000-000000000002'),
]

const writtenSubmissions = [
  {
    type: 'app_report' as const,
    id: AppReportId.make('0190a000-0000-7000-8000-000000000003'),
    pathId: Option.none(),
  },
]

export const cleanupStubs = () => {
  const journal = makeJournal()
  let isPending = true

  const forgetting = (owner: string) => () => journal.note(`forget ${owner}`)

  const resetting = (owner: string) => (_userId: UserId, pathId: QualificationPathId) =>
    journal.note(`reset ${owner} of ${pathId}`)

  const layer = Layer.mergeAll(
    journal.transaction,
    Layer.mock(AccountSessions)({ revokeAll: () => journal.note('end sessions') }),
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
      resetPath: resetting('preparation'),
    }),
    Layer.mock(MockExamAccountData)({ resetPath: resetting('mock exams') }),
    Layer.mock(WrittenStudyAccountData)({
      forgetAccount: forgetting('written study'),
      resetPath: resetting('written study'),
    }),
    Layer.mock(OralStudyAccountData)({
      forgetAccount: forgetting('oral study'),
      resetPath: resetting('oral study'),
    }),
    Layer.mock(GamificationAccountData)({ forgetAccount: forgetting('gamification') }),
    Layer.mock(SubmissionsAccountData)({
      forgetAccount: () => journal.note('forget submissions').pipe(Effect.as(writtenSubmissions)),
    }),
    Layer.mock(WorkIntake)({
      openPersonalDataCheck: sources =>
        journal.note(`check ${sources.map(source => source.id).join(' ')}`),
    }),
    Layer.mock(NotificationAccountData)({ forgetAccount: forgetting('notifications') }),
    Layer.mock(StaffAccountData)({ forgetAccount: forgetting('staff') }),
    Layer.mock(StaffChanges)({ lockAccess: journal.note('lock staff access') }),
  )

  return { journal, layer }
}
