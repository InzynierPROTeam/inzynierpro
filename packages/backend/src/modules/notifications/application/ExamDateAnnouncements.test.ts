import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { ExamDateAnnouncements } from './ExamDateAnnouncements.js'
import { NotificationDelivery } from './NotificationDelivery.js'

const learnerId = UserId.make('0198a000-0000-7000-8000-00000000000b')
const pathId = QualificationPathId.make('80000000-0000-7000-8000-000000000001')

const session = {
  sessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  name: 'Sesja Wiosenna',
  writtenAt: DateTime.makeUnsafe('2027-05-28T09:00:00.000Z'),
  isConfirmed: true,
}

const fullPageSize = 500

const world = () => {
  const journal = makeJournal()

  const layer = ExamDateAnnouncements.layer.pipe(
    Layer.provide(
      Layer.mock(NotificationDelivery, {
        deliver: recipientIds => journal.note(`notify ${recipientIds.length}`),
      }),
    ),
  )

  return { journal, layer }
}

describe('announcing an exam date', () => {
  it.effect('notifies every page of the learners with that goal', () => {
    const { journal, layer } = world()
    const learner = { userId: learnerId, qualificationPathId: pathId }
    const fullPage = Array.from({ length: fullPageSize }, () => learner)

    return Effect.gen(function* () {
      const examDateAnnouncements = yield* ExamDateAnnouncements

      yield* examDateAnnouncements.announce(session, after =>
        Effect.succeed(Option.isNone(after) ? fullPage : [learner]),
      )

      expect(journal.entries).toEqual([`notify ${fullPageSize}`, 'notify 1'])
    }).pipe(Effect.provide(layer))
  })
})
