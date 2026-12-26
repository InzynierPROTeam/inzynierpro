import { describe, expect, it } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime, Effect, Layer, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as GetChecklistHistoryQuery from './GetChecklistHistoryQuery.js'
import { ChecklistReader } from './ports/ChecklistReader.js'

const { goal } = LearnerFixtures.learnerPath
const tickedAt = DateTime.makeUnsafe('2027-01-02T08:00:00.000Z')
const otherSession = ExamSessionId.make('0190a000-0000-7000-8000-000000000999')

const past = (sequence: number) => ({
  ...LearnerFixtures.checklistHeader(sequence),
  examSession: {
    id: goal.examSessionId,
    name: goal.sessionName,
    writtenAt: goal.writtenAt,
    isConfirmed: true,
  },
})

describe('GetChecklistHistoryQuery', () => {
  it.effect.each([
    {
      latest: 'of the session of the goal',
      session: goal.examSessionId,
      excluded: Option.some(LearnerFixtures.checklistId(3)),
    },
    { latest: 'of another session', session: otherSession, excluded: Option.none() },
  ])('lists past checklists with their own ticks when the latest is $latest', input => {
    const reader = Layer.mock(ChecklistReader)({
      latest: () => Effect.succeedSome(LearnerFixtures.checklistHeader(3, input.session)),
      archived: (_userId, _pathId, current) =>
        Effect.succeed({
          data: [past(2), past(1)],
          meta: { hasMore: Option.getOrNull(current) !== Option.getOrNull(input.excluded) },
        }),
      ticks: () =>
        Effect.succeed([
          {
            checklistId: LearnerFixtures.checklistId(1),
            itemId: LearnerFixtures.itemId(1),
            tickedAt,
          },
        ]),
    })

    const official = Layer.mock(OfficialProcess)({
      checklistItems: () => Effect.succeed([LearnerFixtures.checklistItem(1)]),
    })

    return Effect.gen(function* () {
      const page = yield* GetChecklistHistoryQuery.execute({
        userId: LearnerFixtures.userId,
        pathId: LearnerFixtures.pathId,
        page: { limit: PageLimit.make(10) },
      })

      expect(page.meta.hasMore).toBe(false)
      expect(
        page.data.map(list => list.entries.map(entry => Option.isSome(entry.tickedAt))),
      ).toEqual([[false], [true]])
    }).pipe(
      Effect.provide(Layer.mergeAll(LearnerFixtures.openPath(makeJournal()), reader, official)),
    )
  })
})
