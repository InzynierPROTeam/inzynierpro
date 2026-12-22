import { expect, type Vitest } from '@effect/vitest'
import { Cursor, PageLimit } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import {
  badgeEarnedNotification,
  materialUpdateNotification,
  NotificationId,
  reportResolvedNotification,
  unreadNotificationPriority,
} from '@inzpro/domain/modules/notifications/notification'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  rejectedSubmission,
  resolvedSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Option, type Scope } from 'effect'
import { InvalidCursor } from '~backend/database/CursorPagination.js'

import {
  NotificationReader,
  type NotificationPageRequest,
} from '../application/ports/NotificationReader.js'
import { NotificationRepository } from '../application/ports/NotificationRepository.js'
import type { NotificationContent } from '../domain/Notification.js'

const earlier = DateTime.makeUnsafe('2026-11-10T08:00:00.000Z')
const later = DateTime.makeUnsafe('2026-11-11T08:00:00.000Z')
const latest = DateTime.makeUnsafe('2026-11-12T08:00:00.000Z')
const readingTime = DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')
const rereadingTime = DateTime.makeUnsafe('2026-11-14T08:00:00.000Z')

const badge = (badgeCode: BadgeCode): NotificationContent => ({
  kind: badgeEarnedNotification,
  badgeCode,
})

const uuid = (suffix: number) => `0190a000-0000-7000-8000-00000000000${suffix}`

const everyKindOfContent: ReadonlyArray<NotificationContent> = [
  badge('streak_7'),
  {
    kind: materialUpdateNotification,
    materialUpdateId: MaterialUpdateId.make(uuid(1)),
    qualificationPathId: QualificationPathId.make(uuid(2)),
    updatedQuestionCount: QuestionCount.make(3),
    newQuestionCount: QuestionCount.make(1),
    withdrawnQuestionCount: QuestionCount.make(0),
  },
  {
    kind: reportResolvedNotification,
    submission: {
      type: questionReportSubmission,
      id: QuestionReportId.make(uuid(3)),
      status: resolvedSubmission,
      editorReply: Option.some(EditorReply.make('Poprawiliśmy treść pytania.')),
    },
  },
  {
    kind: reportResolvedNotification,
    submission: {
      type: appReportSubmission,
      id: AppReportId.make(uuid(4)),
      status: rejectedSubmission,
      editorReply: Option.none(),
    },
  },
]

const add = (userId: UserId, content: NotificationContent, createdAt: DateTime.Utc) =>
  NotificationRepository.use(notificationRepository =>
    notificationRepository.add([userId], content, createdAt),
  )

const findPage = (userId: UserId, request: NotificationPageRequest = {}) =>
  NotificationReader.use(notificationReader => notificationReader.findPage(userId, request))

const countUnread = (userId: UserId) =>
  NotificationReader.use(notificationReader => notificationReader.countUnread(userId))

const allPages = Effect.fnUntraced(function* (userId: UserId, request: NotificationPageRequest) {
  const pages = [yield* findPage(userId, request)]

  for (let page = pages[0]; page?.meta.hasMore === true; page = pages.at(-1)) {
    pages.push(yield* findPage(userId, { ...request, cursor: page.meta.nextCursor }))
  }

  return pages.map(page => page.data)
})

const markRead = (userId: UserId, notificationId: NotificationId, readAt: DateTime.Utc) =>
  NotificationRepository.use(notificationRepository =>
    notificationRepository.markRead(userId, notificationId, readAt),
  )

export const notificationPortContract = <R, E>(
  it: Vitest.MethodsNonLive<NotificationReader | NotificationRepository | R>,
  newAccount: Effect.Effect<UserId, E, R | Scope.Scope>,
) => {
  const accountWithThree = Effect.gen(function* () {
    const userId = yield* newAccount

    yield* add(userId, badge('first_written_session'), earlier)
    yield* add(userId, badge('streak_7'), latest)
    yield* add(userId, badge('xp_1000'), later)

    return userId
  })

  it.effect('lists an account newest first across cursor pages', () =>
    Effect.gen(function* () {
      const userId = yield* accountWithThree

      const pages = yield* allPages(userId, { limit: PageLimit.make(2) })

      expect(pages.map(page => page.map(({ createdAt }) => createdAt))).toEqual([
        [latest, later],
        [earlier],
      ])
    }),
  )

  it.effect('pages notifications of the same moment once each, by identifier', () =>
    Effect.gen(function* () {
      const userId = yield* newAccount

      yield* add(userId, badge('streak_7'), earlier)
      yield* add(userId, badge('xp_1000'), earlier)
      yield* add(userId, badge('first_written_session'), earlier)

      const listed = (yield* allPages(userId, { limit: PageLimit.make(1) })).flat()
      const ids = listed.map(({ id }) => id)

      expect(ids).toHaveLength(3)
      expect(ids).toEqual(ids.toSorted().toReversed())
    }),
  )

  it.effect('puts unread notifications ahead of newer read ones across pages when asked', () =>
    Effect.gen(function* () {
      const userId = yield* accountWithThree
      const [newest] = (yield* findPage(userId)).data

      yield* markRead(userId, newest!.id, readingTime)

      const pages = yield* allPages(userId, {
        priority: unreadNotificationPriority,
        limit: PageLimit.make(1),
      })

      expect(pages.flat().map(({ createdAt }) => createdAt)).toEqual([later, earlier, latest])
    }),
  )

  it.effect('returns every kind of content as it was added', () =>
    Effect.gen(function* () {
      const userId = yield* newAccount

      yield* Effect.forEach(everyKindOfContent, content => add(userId, content, earlier))

      const stored = (yield* findPage(userId)).data

      expect(stored.map(({ content }) => content)).toEqual(everyKindOfContent.toReversed())
      expect(stored.every(({ readAt }) => Option.isNone(readAt))).toBe(true)
    }),
  )

  it.effect('adds one notification for every recipient', () =>
    Effect.gen(function* () {
      const recipients = [yield* newAccount, yield* newAccount] as const
      const notificationRepository = yield* NotificationRepository

      yield* notificationRepository.add(recipients, badge('streak_7'), earlier)

      expect(yield* Effect.forEach(recipients, countUnread)).toEqual([1, 1])
    }),
  )

  it.effect('rejects a cursor it did not write', () =>
    Effect.gen(function* () {
      const userId = yield* newAccount

      const failure = yield* Effect.flip(findPage(userId, { cursor: Cursor.make('bm90LWpzb24') }))

      expect(failure).toBeInstanceOf(InvalidCursor)
    }),
  )

  it.effect('rejects a newest first cursor when unread ones come first', () =>
    Effect.gen(function* () {
      const userId = yield* accountWithThree
      const { meta } = yield* findPage(userId, { limit: PageLimit.make(1) })

      const failure = yield* Effect.flip(
        findPage(userId, { priority: unreadNotificationPriority, cursor: meta.nextCursor }),
      )

      expect(failure).toBeInstanceOf(InvalidCursor)
    }),
  )

  it.effect(
    'counts the others still unread when marking one read and keeps its first read time',
    () =>
      Effect.gen(function* () {
        const userId = yield* accountWithThree
        const [newest] = (yield* findPage(userId)).data

        const marked = yield* markRead(userId, newest!.id, readingTime)
        const repeated = yield* markRead(userId, newest!.id, rereadingTime)

        expect([marked, repeated]).toEqual([Option.some(2), Option.some(2)])
        expect((yield* findPage(userId)).data[0]?.readAt).toEqual(Option.some(readingTime))
        expect(yield* countUnread(userId)).toBe(2)
      }),
  )

  it.effect('finds nothing to mark for another account or an unknown notification', () =>
    Effect.gen(function* () {
      const userId = yield* accountWithThree
      const otherId = yield* newAccount
      const [newest] = (yield* findPage(userId)).data

      expect(yield* markRead(otherId, newest!.id, readingTime)).toEqual(Option.none())
      expect(yield* markRead(userId, NotificationId.make(uuid(9)), readingTime)).toEqual(
        Option.none(),
      )
      expect(yield* countUnread(userId)).toBe(3)
    }),
  )

  it.effect('marks every unread notification of one account and keeps earlier read times', () =>
    Effect.gen(function* () {
      const userId = yield* accountWithThree
      const otherId = yield* accountWithThree
      const notificationRepository = yield* NotificationRepository
      const [newest] = (yield* findPage(userId)).data

      yield* markRead(userId, newest!.id, readingTime)
      yield* notificationRepository.markAllRead(userId, rereadingTime)

      expect((yield* findPage(userId)).data.map(({ readAt }) => readAt)).toEqual([
        Option.some(readingTime),
        Option.some(rereadingTime),
        Option.some(rereadingTime),
      ])
      expect(yield* countUnread(otherId)).toBe(3)
    }),
  )

  it.effect('deletes the notifications of one account only', () =>
    Effect.gen(function* () {
      const userId = yield* accountWithThree
      const otherId = yield* accountWithThree
      const notificationRepository = yield* NotificationRepository

      yield* notificationRepository.deleteByRecipient(userId)

      expect((yield* findPage(userId)).data).toEqual([])
      expect((yield* findPage(otherId)).data).toHaveLength(3)
    }),
  )
}
