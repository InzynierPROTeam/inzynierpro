import { expect } from '@effect/vitest'
import type { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { adminRole, staffRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import { appReportSubmission, ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { workStatusInProgress } from '@inzpro/domain/modules/work-items/work-item'
import { formatWarsawIsoDate } from '@inzpro/utils/date'
import { DateTime, Effect, Layer, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { commands } from '~backend/layers.js'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { StaffAccountData } from '~backend/modules/staff/public.js'
import { SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { lockSubmission } from '~backend/modules/submissions/testing/SubmissionCleanupSteps.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer, jobQueueTable } from '~backend/runtime/jobs/JobQueue.js'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor, signedOutDevice } from '~backend/testing/TestVisitor.js'

import * as CleanUpAccountCommand from '../application/CleanUpAccountCommand.js'
import * as RecoverAccountDeletionsCommand from '../application/RecoverAccountDeletionsCommand.js'
import { AccountCleanupQueue } from '../infrastructure/jobs/AccountCleanupQueue.js'
import * as AccountDeletionLayers from '../layers.js'
import { anonymizedColumns, removedColumns } from './AccountInventory.js'
import { accountRecordStatements } from './AccountRecordStatements.js'
import { studiedAccount } from './StudiedAccount.js'
import { workerSessions } from './WorkerSessions.js'

const services = onTestDatabase(
  Layer.mergeAll(commands, staffModule, JobBacklogReader.layer).pipe(
    Layer.provideMerge(AccountDeletionLayers.queues),
    Layer.provideMerge(jobQueueStoreLayer()),
  ),
)

const anonymousStatisticsTables = [
  'mock_exam_statistics',
  'mock_exam_score_statistics',
  'oral_knowledge_check_statistics',
  'oral_self_assessment_statistics',
  'written_answer_option_statistics',
  'written_question_statistics',
]

const tableOf = (column: string) => column.split('.')[0]!

const rowsOfUser = Effect.fnUntraced(function* (userId: UserId) {
  const statements = yield* accountRecordStatements

  return yield* Effect.forEach([...removedColumns, ...anonymizedColumns], column =>
    statements
      .countRowsOfUser({ tableName: tableOf(column), columnName: column.split('.')[1]!, userId })
      .pipe(Effect.map(({ count }) => [column, count] as const)),
  )
})

const columnsWithRows = (rows: ReadonlyArray<readonly [string, number]>) =>
  rows.flatMap(([column, count]) => (count > 0 ? [column] : []))

const rowTotals = Effect.fnUntraced(function* (columns: ReadonlyArray<string>) {
  const statements = yield* accountRecordStatements

  return yield* Effect.forEach(columns.map(tableOf), tableName =>
    statements.countRows(tableName).pipe(Effect.map(({ count }) => [tableName, count] as const)),
  )
})

const tablesMentioning = Effect.fnUntraced(function* (text: string) {
  const statements = yield* accountRecordStatements
  const tables = yield* statements.findTables()

  const mentions = yield* Effect.forEach(tables, ({ tableName }) =>
    statements
      .countMentions({ tableName, text })
      .pipe(Effect.map(({ count }) => ({ tableName, count }))),
  )

  return mentions.flatMap(({ tableName, count }) => (count > 0 ? [tableName] : []))
})

const codesOf = (email: Email) =>
  accountRecordStatements.pipe(
    Effect.flatMap(statements =>
      statements.countMentions({ tableName: 'auth_verifications', text: email }),
    ),
    Effect.map(({ count }) => count),
  )

const anonymousStatistics = Effect.gen(function* () {
  const statements = yield* accountRecordStatements

  return yield* Effect.forEach(anonymousStatisticsTables, tableName =>
    statements.findContent(tableName),
  )
})

const requestDeletion = (userId: UserId) =>
  AccountDeletion.use(accountDeletion => accountDeletion.request(userId))

const unusedCodesFor = Effect.fnUntraced(function* (email: Email) {
  const { sendSignInCode } = yield* signedOutDevice

  for (const type of ['sign-in', 'email-verification', 'forget-password'] as const) {
    yield* sendSignInCode(email, type)
  }
})

const filledAccount = Effect.gen(function* () {
  const statements = yield* accountRecordStatements
  const account = yield* studiedAccount

  yield* statements.insertRecordsNoEndpointWrites(account.userId)

  return account
})

integration('account cleanup', shared => {
  shared.layer(Layer.mergeAll(services, workerSessions, SecureRandom.layerWebCrypto))(it => {
    it.effect(
      'removes or anonymizes every record of the account and keeps anonymous statistics',
      () =>
        Effect.gen(function* () {
          const { userId, email } = yield* filledAccount
          const other = yield* signedInVisitor

          yield* unusedCodesFor(email)
          yield* unusedCodesFor(other.email)

          const before = yield* rowsOfUser(userId)
          const anonymizedBefore = yield* rowTotals(anonymizedColumns)
          const statisticsBefore = yield* anonymousStatistics

          expect(columnsWithRows(before)).toEqual([...removedColumns, ...anonymizedColumns])
          expect(statisticsBefore.filter(rows => rows.length === 0)).toEqual([])

          yield* requestDeletion(userId)

          expect(yield* CleanUpAccountCommand.execute(userId)).toBe(true)
          expect(columnsWithRows(yield* rowsOfUser(userId))).toEqual([])
          expect(yield* rowTotals(anonymizedColumns)).toEqual(
            anonymizedBefore.map(([table, count]) => [
              table,
              count +
                (table === 'work_items' ? 1 : 0) -
                (table === 'submission_redactions' ? 1 : 0),
            ]),
          )
          expect(yield* anonymousStatistics).toEqual(statisticsBefore)
          expect(yield* tablesMentioning(userId)).toEqual([jobQueueTable])
          expect(yield* tablesMentioning(email)).toEqual([])
          expect(yield* codesOf(other.email)).toBe(3)
          expect(yield* CleanUpAccountCommand.execute(userId)).toBe(false)
        }),
      60_000,
    )

    it.effect(
      'leaves an account that never asked to be deleted untouched',
      () =>
        Effect.gen(function* () {
          const { userId } = yield* filledAccount
          const before = yield* rowsOfUser(userId)

          expect(yield* CleanUpAccountCommand.execute(userId)).toBe(false)
          expect(yield* rowsOfUser(userId)).toEqual(before)
        }),
      60_000,
    )

    it.effect(
      'removes nothing when one owner fails and everything when the cleanup runs again',
      () =>
        Effect.gen(function* () {
          const { userId } = yield* filledAccount

          yield* requestDeletion(userId)

          const before = yield* rowsOfUser(userId)
          const failure = new InfrastructureError({ service: 'StaffRepository', cause: 'test' })

          const failed = yield* CleanUpAccountCommand.execute(userId).pipe(
            Effect.provideService(
              StaffAccountData,
              StaffAccountData.of({ forgetAccount: () => Effect.fail(failure) }),
            ),
            Effect.flip,
          )

          expect(failed).toBe(failure)
          expect(yield* rowsOfUser(userId)).toEqual(
            before.map(([column, count]) => [
              column,
              column === 'auth_sessions.user_id' ? 0 : count,
            ]),
          )
          expect(yield* CleanUpAccountCommand.execute(userId)).toBe(true)
          expect(columnsWithRows(yield* rowsOfUser(userId))).toEqual([])
        }),
      60_000,
    )

    it.effect(
      'removes the account once when two cleanups run at the same time',
      () =>
        Effect.gen(function* () {
          const { userId } = yield* filledAccount
          const transaction = yield* Transaction

          yield* requestDeletion(userId)

          expect(
            yield* overlap(
              CleanUpAccountCommand.execute(userId),
              transaction.run(CleanUpAccountCommand.execute(userId)),
            ),
          ).toEqual([true, false])
        }),
      60_000,
    )

    it.effect(
      'asks editors once to check the texts a deleted account leaves behind, and nobody else’s',
      () =>
        Effect.gen(function* () {
          const account = yield* studiedAccount
          const neighbour = yield* signedInVisitor
          const editor = yield* staffVisitor({ role: adminRole, permissions: [] })
          const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
          const limit = PageLimit.make(20)
          const secureRandom = yield* SecureRandom.SecureRandom

          const reportFrom = Effect.fnUntraced(function* (client: typeof neighbour.client) {
            const report = yield* client.SubmissionIntake.SubmitAppReport({
              payload: {
                submissionId: Uuid.make(yield* secureRandom.uuidV7()),
                category: 'bug',
                text: AppReportText.make('Test-only report'),
                pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
                clientVersion: ClientVersion.make('web-test'),
              },
            })

            return Uuid.make(report.id)
          })

          const kept = yield* reportFrom(neighbour.client)
          const appId = yield* reportFrom(account.client)

          const submitted = yield* account.client.Submissions.GetMySubmissions({
            query: { limit },
          })

          const idsOf = (type: string) =>
            submitted.data.flatMap(submission =>
              submission.type === type ? [Uuid.make(submission.id)] : [],
            )

          const redactedId = idsOf('app_report').find(id => id !== appId)
          const [setId] = idsOf('recalled_question_set')
          const [uncommentedId] = idsOf('question_report')

          const checksOf = (sourceId: Uuid) =>
            editor.client.WorkItems.ListWorkItems({
              query: { sourceId, kind: 'personal_data_check', limit },
            }).pipe(Effect.map(page => page.data))

          yield* requestDeletion(account.userId)

          const failure = new InfrastructureError({ service: 'StaffRepository', cause: 'test' })

          yield* CleanUpAccountCommand.execute(account.userId).pipe(
            Effect.provideService(
              StaffAccountData,
              StaffAccountData.of({ forgetAccount: () => Effect.fail(failure) }),
            ),
            Effect.flip,
          )

          expect(yield* checksOf(appId)).toEqual([])

          yield* CleanUpAccountCommand.execute(account.userId)
          yield* CleanUpAccountCommand.execute(account.userId)

          const checks = yield* checksOf(appId)
          const [check] = checks
          const params = { id: check!.id }

          expect(checks).toMatchObject([
            { status: 'open', title: null, description: '', submissionCount: 2 },
          ])
          expect(yield* checksOf(setId!)).toEqual(checks)
          expect(yield* checksOf(redactedId!)).toEqual([])
          expect(yield* checksOf(uncommentedId!)).toEqual([])
          expect(yield* checksOf(kept)).toEqual([])

          const sources = yield* editor.client.WorkSubmissions.ListWorkSources({
            params,
            query: { limit },
          })

          expect(sources.data).toHaveLength(2)
          expect(sources.data).toEqual(
            expect.arrayContaining([
              expect.objectContaining({ id: appId, attached: false }),
              expect.objectContaining({ id: setId, attached: false }),
            ]),
          )

          const field = { sourceId: appId, position: 0, field: 'text' as const }

          const refusals = yield* Effect.all(
            [
              outsider.client.WorkSubmissions.ListWorkSources({ params, query: { limit } }),
              outsider.client.WorkSubmissions.RedactField({ params, payload: field }),
              outsider.client.WorkSubmissions.ChangeWorkStatus({
                params,
                payload: { status: 'done', reply: null, overrides: [] },
              }),
            ],
            { mode: 'result' },
          )

          expect(refusals.map(refusal => refusal._tag)).toEqual(['Failure', 'Failure', 'Failure'])

          yield* editor.client.WorkSubmissions.RedactField({ params, payload: field })
          yield* editor.client.WorkSubmissions.ChangeWorkStatus({
            params,
            payload: { status: 'done', reply: null, overrides: [] },
          })

          const redactions = yield* editor.client.WorkSubmissions.ListWorkRedactions({
            params,
            query: { limit },
          })

          expect(redactions.data).toMatchObject([{ sourceId: appId, field: 'text' }])
          expect(yield* checksOf(appId)).toMatchObject([{ status: 'done' }])
          expect(
            yield* neighbour.client.Submissions.GetMySubmissions({ query: { limit } }),
          ).toMatchObject({ data: [{ status: 'received', text: 'Test-only report' }] })
        }),
      60_000,
    )

    it.effect(
      'lists every remaining text for the check alongside editorial changes',
      () =>
        Effect.gen(function* () {
          const account = yield* signedInVisitor
          const editor = yield* staffVisitor({ role: adminRole, permissions: [] })
          const transaction = yield* Transaction
          const submissionRedactions = yield* SubmissionRedactions
          const secureRandom = yield* SecureRandom.SecureRandom

          const report = yield* account.client.SubmissionIntake.SubmitAppReport({
            payload: {
              submissionId: Uuid.make(yield* secureRandom.uuidV7()),
              category: 'bug',
              text: AppReportText.make('Test-only report'),
              pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
              clientVersion: ClientVersion.make('web-test'),
            },
          })

          const reportId = Uuid.make(report.id)

          const item = yield* editor.client.WorkItems.CreateTask({
            payload: { title: 'Zadanie', description: '', priority: 'normal', targets: [] },
          })

          const redactionId = Option.getOrThrow(
            yield* submissionRedactions.redact(
              editor.userId,
              item.id,
              { type: appReportSubmission, id: AppReportId.make(reportId) },
              { position: 0, field: 'text' },
            ),
          )

          yield* requestDeletion(account.userId)

          yield* overlap(
            submissionRedactions.restore(item.id, redactionId),
            transaction.run(CleanUpAccountCommand.execute(account.userId)),
          )

          const checks = yield* editor.client.WorkItems.ListWorkItems({
            query: { sourceId: reportId, kind: 'personal_data_check', limit: PageLimit.make(20) },
          })

          expect(checks.data).toHaveLength(1)
        }),
      60_000,
    )

    it.effect(
      'removes a staff account while a work item assigned to it changes status',
      () =>
        Effect.gen(function* () {
          const assignee = yield* staffVisitor({
            role: staffRole,
            permissions: [workItemsHandlePermission],
          })

          const editor = yield* staffVisitor({ role: adminRole, permissions: [] })
          const secureRandom = yield* SecureRandom.SecureRandom

          const report = yield* assignee.client.SubmissionIntake.SubmitAppReport({
            payload: {
              submissionId: Uuid.make(yield* secureRandom.uuidV7()),
              category: 'bug',
              text: AppReportText.make('Test-only report'),
              pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
              clientVersion: ClientVersion.make('web-test'),
            },
          })

          const item = yield* editor.client.WorkItems.CreateTask({
            payload: { title: 'Zadanie', description: '', priority: 'normal', targets: [] },
          })

          const params = { id: item.id }

          yield* editor.client.WorkItems.AssignWork({
            params,
            payload: { assigneeId: assignee.userId },
          })
          yield* requestDeletion(assignee.userId)

          yield* overlapInTurn(
            lockSubmission({ type: appReportSubmission, id: AppReportId.make(report.id) }),
            CleanUpAccountCommand.execute(assignee.userId),
            editor.client.WorkSubmissions.ChangeWorkStatus({
              params,
              payload: { status: workStatusInProgress, reply: null, overrides: [] },
            }),
          )

          expect(yield* editor.client.WorkItems.GetWorkItem({ params })).toMatchObject({
            status: workStatusInProgress,
            assigneeId: null,
          })
        }),
      60_000,
    )

    it.effect('offers the cleanup again only once the first attempts have had their hour', () =>
      Effect.gen(function* () {
        const businessClock = yield* BusinessClock
        const jobBacklogReader = yield* JobBacklogReader
        const { name } = yield* AccountCleanupQueue
        const { userId } = yield* signedInVisitor

        yield* requestDeletion(userId)

        const requestedAt = yield* DateTime.now
        const id = `account-cleanup-${userId}-${formatWarsawIsoDate(requestedAt)}`
        const isOfferedAgain = jobBacklogReader.isPending({ queue: name, id })

        yield* RecoverAccountDeletionsCommand.execute()

        expect(yield* isOfferedAgain).toBe(false)

        yield* businessClock.set(DateTime.add(requestedAt, { hours: 2 }))
        yield* RecoverAccountDeletionsCommand.execute()

        expect(yield* isOfferedAgain).toBe(true)

        yield* businessClock.reset
      }),
    )
  })
})
