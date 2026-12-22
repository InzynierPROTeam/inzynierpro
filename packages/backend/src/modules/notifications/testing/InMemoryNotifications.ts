import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { defaultPageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  NotificationId,
  UnreadNotificationCount,
  unreadNotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, Context, DateTime, Effect, Layer, Option, Order, Ref, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { decodeCursor, encodeCursor, makeCursorPage } from '~backend/database/CursorPagination.js'

import { NotificationReader } from '../application/ports/NotificationReader.js'
import { NotificationRepository } from '../application/ports/NotificationRepository.js'
import type { Notification } from '../domain/Notification.js'

type Stored = Notification & { readonly userId: UserId }

const NewestFirstKey = Schema.Struct({ createdAt: DateTimeUtc, id: NotificationId })

const UnreadFirstKey = Schema.Struct({ isRead: Schema.Boolean, ...NewestFirstKey.fields })

const keyOf = ({ id, createdAt, readAt }: Stored) => ({
  isRead: Option.isSome(readAt),
  createdAt,
  id,
})

const newestFirst: Order.Order<typeof NewestFirstKey.Type> = Order.flip(
  Order.combine(
    Order.mapInput(DateTime.Order, key => key.createdAt),
    Order.mapInput(Order.String, key => key.id),
  ),
)

const unreadFirst = Order.combine(
  Order.mapInput(Order.Boolean, (key: typeof UnreadFirstKey.Type) => key.isRead),
  newestFirst,
)

const countUnreadOf = (stored: ReadonlyArray<Stored>, userId: UserId) =>
  UnreadNotificationCount.make(
    stored.filter(item => item.userId === userId && Option.isNone(item.readAt)).length,
  )

const markedRead = (item: Stored, readAt: DateTime.Utc): Stored =>
  Option.isSome(item.readAt) ? item : { ...item, readAt: Option.some(readAt) }

export const layer = Layer.effectContext(
  Effect.gen(function* () {
    const secureRandom = yield* SecureRandom.SecureRandom
    const store = yield* Ref.make<ReadonlyArray<Stored>>([])

    const reader = NotificationReader.of({
      findPage: Effect.fnUntraced(function* (userId, request) {
        const unreadAhead = request.priority === unreadNotificationPriority
        const pageKey = unreadAhead ? UnreadFirstKey : NewestFirstKey
        const order = unreadAhead ? unreadFirst : newestFirst
        const cursor = yield* decodeCursor(pageKey, request.cursor)
        const limit = request.limit ?? defaultPageLimit

        const following = Arr.sort(yield* Ref.get(store), Order.mapInput(order, keyOf)).filter(
          item =>
            item.userId === userId &&
            (cursor === undefined || order(keyOf(item), { isRead: false, ...cursor }) > 0),
        )

        const writeCursor = encodeCursor(pageKey)

        return makeCursorPage(
          following.slice(0, limit + 1).map(({ userId: _userId, ...notification }) => notification),
          limit,
          last => writeCursor(keyOf({ ...last, userId })),
        )
      }),
      countUnread: userId => Ref.get(store).pipe(Effect.map(items => countUnreadOf(items, userId))),
    })

    const repository = NotificationRepository.of({
      add: Effect.fnUntraced(function* (recipientIds, content, createdAt) {
        const added = yield* Effect.forEach(recipientIds, userId =>
          secureRandom.uuidV7().pipe(
            Effect.orDie,
            Effect.map(id => ({
              userId,
              id: NotificationId.make(id),
              content,
              createdAt,
              readAt: Option.none(),
            })),
          ),
        )

        yield* Ref.update(store, items => [...items, ...added])
      }),
      markRead: (userId, notificationId, readAt) =>
        Ref.modify(store, items => {
          const owned = items.some(item => item.id === notificationId && item.userId === userId)

          if (!owned) {
            return [Option.none(), items]
          }

          const marked = items.map(item =>
            item.id === notificationId ? markedRead(item, readAt) : item,
          )

          return [Option.some(countUnreadOf(marked, userId)), marked]
        }),
      markAllRead: (userId, readAt) =>
        Ref.update(store, items =>
          items.map(item => (item.userId === userId ? markedRead(item, readAt) : item)),
        ),
      deleteByRecipient: userId =>
        Ref.update(store, items => items.filter(item => item.userId !== userId)),
    })

    return Context.make(NotificationReader, reader).pipe(
      Context.add(NotificationRepository, repository),
    )
  }),
).pipe(Layer.provide(SecureRandom.layerWebCrypto))
