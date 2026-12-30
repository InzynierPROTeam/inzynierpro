import { expect } from '@effect/vitest'
import { ProfileNotFound } from '@inzpro/api-contracts/modules/profiles/errors'
import type { Email } from '@inzpro/domain/common/email'
import { Schema } from 'effect'
import { Effect, Layer, Option, Schedule } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { commands } from '~backend/layers.js'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import { accountStatements } from '~backend/modules/identity/testing/AccountStatements.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { TestMailbox } from '~backend/testing/TestMailbox.js'
import { signedInVisitor, signedOutDevice } from '~backend/testing/TestVisitor.js'

import * as CleanUpAccountCommand from '../application/CleanUpAccountCommand.js'
import { AccountCleanupQueue } from '../infrastructure/jobs/AccountCleanupQueue.js'
import * as AccountCleanupHandler from '../jobs/AccountCleanupHandler.js'
import * as AccountDeletionLayers from '../layers.js'
import { deletionCommitStatements } from './DeletionCommitStatements.js'
import { answerWrittenQuestion, configuration, type Visitor } from './StudiedAccount.js'
import { sessionsWithoutRedis, workerSessions } from './WorkerSessions.js'

const pollInterval = '50 millis'

const worker = onTestDatabase(
  Layer.mergeAll(commands, JobBacklogReader.layer).pipe(
    Layer.provideMerge(AccountDeletionLayers.queues),
    Layer.provideMerge(jobQueueStoreLayer({ pollInterval })),
  ),
)

const accountDeleted = { status: 403, code: 'ACCOUNT_DELETED' }

const sessionOf = ({ jar, baseUrl }: Pick<Visitor, 'jar' | 'baseUrl'>) =>
  Effect.promise<unknown>(async () => {
    const response = await jar.fetch(new URL('/api/v1/auth/get-session', baseUrl))

    return response.json()
  }).pipe(Effect.map(Schema.decodeUnknownSync(Schema.NullOr(Schema.JsonObject))))

const sendCode = Effect.fnUntraced(function* (email: Email) {
  const testMailbox = yield* TestMailbox
  const device = yield* signedOutDevice
  const sent = yield* device.sendSignInCode(email)

  const signIn = Effect.gen(function* () {
    const code = Option.getOrThrow(yield* testMailbox.lastSignInCode(email))

    return yield* device.signIn(email, code)
  })

  return { sent, signIn, session: sessionOf(device) }
})

const signInOnAnotherDevice = Effect.fnUntraced(function* (email: Email) {
  const device = yield* sendCode(email)

  expect((yield* device.signIn).error).toBeNull()

  return device
})

const learnerWithXp = Effect.gen(function* () {
  const visitor = yield* signedInVisitor

  yield* visitor.client.Preparation.CompleteOnboarding({ payload: configuration })
  yield* answerWrittenQuestion(visitor)

  return visitor
})

integration('account deletion', shared => {
  shared.layer(Layer.mergeAll(worker, workerSessions, SecureRandom.layerWebCrypto))(it => {
    it.effect('signs every session out at once and refuses that e-mail until cleanup', () =>
      Effect.gen(function* () {
        const phone = yield* signedInVisitor
        const laptop = yield* signInOnAnotherDevice(phone.email)
        const pendingCode = yield* sendCode(phone.email)

        expect(yield* laptop.session).not.toBeNull()

        yield* phone.client.AccountDeletion.DeleteAccount()

        expect(yield* sessionOf(phone)).toBeNull()
        expect(yield* laptop.session).toBeNull()
        expect((yield* pendingCode.signIn).error).toMatchObject(accountDeleted)
        expect((yield* sendCode(phone.email)).sent.error).toMatchObject(accountDeleted)
      }),
    )

    it.effect('ends a sign-in that finished while the deletion was being saved', () =>
      Effect.gen(function* () {
        const statements = yield* deletionCommitStatements
        const phone = yield* signedInVisitor
        const laptop = yield* sendCode(phone.email)

        yield* Effect.acquireRelease(statements.installCommitGate, () =>
          statements.removeCommitGate.pipe(Effect.orDie),
        )

        yield* overlap(
          statements.holdDeletionCommit(phone.userId),
          phone.client.AccountDeletion.DeleteAccount(),
          {
            whileWaiting: Effect.gen(function* () {
              expect((yield* laptop.signIn).error).toBeNull()
              expect(yield* laptop.session).not.toBeNull()
            }),
          },
        )

        expect(yield* laptop.session).toBeNull()
      }),
    )

    it.effect.each([{ records: 'kept' }, { records: 'removed' }])(
      'leaves no session of a cleaned up account, with its records $records',
      ({ records }) =>
        Effect.gen(function* () {
          const statements = yield* accountStatements
          const phone = yield* signedInVisitor
          const laptop = yield* signInOnAnotherDevice(phone.email)

          yield* AccountDeletion.use(accountDeletion => accountDeletion.request(phone.userId))

          if (records === 'removed') {
            yield* statements.removeSessionRecords(phone.userId)
          }

          yield* AccountCleanupHandler.handle({ userId: phone.userId })

          expect(yield* sessionOf(phone)).toBeNull()
          expect(yield* laptop.session).toBeNull()
        }),
    )

    it.effect('keeps the account for another cleanup while Redis is unreachable', () =>
      Effect.gen(function* () {
        const visitor = yield* signedInVisitor

        yield* visitor.client.AccountDeletion.DeleteAccount()

        const failure = yield* CleanUpAccountCommand.execute(visitor.userId).pipe(
          Effect.provide(sessionsWithoutRedis, { local: true }),
          Effect.flip,
        )

        expect(failure).toBeInstanceOf(InfrastructureError)
        expect(failure).toHaveProperty('service', 'LoginSessionRepository')
        expect(yield* CleanUpAccountCommand.execute(visitor.userId)).toBe(true)
      }),
    )

    it.effect('removes the account from rankings and its public profile at once', () =>
      Effect.gen(function* () {
        const leaving = yield* learnerWithXp
        const viewer = yield* learnerWithXp

        const ranking = viewer.client.Rankings.GetExamSessionRanking({
          params: { examSessionId: configuration.examSessionId },
        })

        const profile = viewer.client.Profiles.GetPublicProfile({
          params: { userId: leaving.userId },
        })

        const viewerPosition = Effect.map(ranking, ({ viewer: row }) => row!.position)
        const positionBefore = yield* viewerPosition

        expect((yield* profile).name).toEqual(expect.any(String))

        yield* leaving.client.AccountDeletion.DeleteAccount()

        const { entries } = yield* ranking

        expect(entries.map(({ userId }) => userId)).not.toContain(leaving.userId)
        expect(yield* viewerPosition).toBe(positionBefore - 1)
        expect(yield* Effect.flip(profile)).toEqual(new ProfileNotFound())
      }),
    )

    it.effect(
      'the worker cleans up the account from its queued job and frees the e-mail',
      () =>
        Effect.gen(function* () {
          const jobBacklogReader = yield* JobBacklogReader
          const accountCleanupQueue = yield* AccountCleanupQueue
          const leaving = yield* learnerWithXp

          yield* leaving.client.AccountDeletion.DeleteAccount()
          yield* Effect.forkScoped(AccountDeletionLayers.consumeAccountCleanups)
          yield* jobBacklogReader
            .isPending({
              queue: accountCleanupQueue.name,
              id: `account-cleanup-${leaving.userId}`,
            })
            .pipe(
              Effect.filterOrFail(pending => !pending),
              Effect.retry(Schedule.spaced(pollInterval)),
            )

          const returning = yield* signInOnAnotherDevice(leaving.email)
          const session = yield* returning.session

          expect(session).toMatchObject({ user: { email: leaving.email } })
          expect(session).not.toMatchObject({ user: { id: leaving.userId } })
        }),
      30_000,
    )
  })
})
