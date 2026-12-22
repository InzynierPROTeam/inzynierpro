import { expect } from '@effect/vitest'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Deferred, Effect, Fiber, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NotificationReader } from '../../application/ports/NotificationReader.js'
import { NotificationRepository } from '../../application/ports/NotificationRepository.js'
import * as NotificationFixtures from '../../testing/NotificationFixtures.js'
import { notificationPortContract } from '../../testing/NotificationPortContract.js'

const firstReading = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const secondReading = DateTime.makeUnsafe('2026-11-14T08:00:00.000Z')

const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))

integration('the SQL notification adapters', shared => {
  shared.layer(NotificationFixtures.onTestDatabase)(it => {
    notificationPortContract(it, newAccount)

    it.effect('keeps the first read time when two requests mark one notification at once', () =>
      Effect.gen(function* () {
        const transaction = yield* Transaction
        const notificationRepository = yield* NotificationRepository
        const notificationReader = yield* NotificationReader
        const userId = yield* newAccount

        yield* notificationRepository.add(
          [userId],
          { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
          firstReading,
        )

        const [notification] = (yield* notificationReader.findPage(userId, {})).data
        const firstMarked = yield* Deferred.make<void>()
        const secondStarted = yield* Deferred.make<void>()

        const first = yield* transaction
          .run(
            notificationRepository.markRead(userId, notification!.id, firstReading).pipe(
              Effect.tap(() => Deferred.succeed(firstMarked, undefined)),
              Effect.tap(() => Deferred.await(secondStarted)),
            ),
          )
          .pipe(Effect.forkScoped)

        yield* Deferred.await(firstMarked)

        const second = yield* Deferred.succeed(secondStarted, undefined).pipe(
          Effect.andThen(notificationRepository.markRead(userId, notification!.id, secondReading)),
          Effect.forkScoped,
        )

        yield* Fiber.join(first)
        yield* Fiber.join(second)

        const [stored] = (yield* notificationReader.findPage(userId, {})).data

        expect(stored?.readAt).toEqual(Option.some(firstReading))
      }),
    )
  })
})
