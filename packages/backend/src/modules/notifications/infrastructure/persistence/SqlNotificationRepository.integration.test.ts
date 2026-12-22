import { expect } from '@effect/vitest'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { badgeEarnedNotification } from '@inzpro/domain/modules/notifications/notification'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { NotificationReader } from '../../application/ports/NotificationReader.js'
import { NotificationRepository } from '../../application/ports/NotificationRepository.js'
import * as Notifications from '../../layers.js'
import { notificationPortContract } from '../../testing/NotificationPortContract.js'

const firstReading = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const secondReading = DateTime.makeUnsafe('2026-11-14T08:00:00.000Z')

const newAccount = signedInVisitor.pipe(Effect.map(visitor => visitor.userId))

integration('the SQL notification adapters', shared => {
  shared.layer(onTestDatabase(Notifications.adapters))(it => {
    notificationPortContract(it, newAccount)

    it.effect('keeps the first read time when a second mark waits for the first', () =>
      Effect.gen(function* () {
        const notificationRepository = yield* NotificationRepository
        const notificationReader = yield* NotificationReader
        const userId = yield* newAccount

        yield* notificationRepository.add(
          [userId],
          { kind: badgeEarnedNotification, badgeCode: BadgeCode.make('streak_7') },
          firstReading,
        )

        const [notification] = (yield* notificationReader.findPage(userId, {})).data

        const marks = yield* overlap(
          notificationRepository.markRead(userId, notification!.id, firstReading),
          notificationRepository.markRead(userId, notification!.id, secondReading),
        )

        const [stored] = (yield* notificationReader.findPage(userId, {})).data

        expect(marks).toEqual([Option.some(0), Option.some(0)])
        expect(stored?.readAt).toEqual(Option.some(firstReading))
      }),
    )
  })
})
