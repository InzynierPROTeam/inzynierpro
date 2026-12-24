import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DateTime, Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ExamCalendarRepository } from '../../application/ports/ExamCalendarRepository.js'
import * as Qualifications from '../../layers.js'

const sessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000008')
const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000016')

integration('SqlExamCalendarRepository', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('holds a locked session and district chamber against changes', () =>
      Effect.gen(function* () {
        const examCalendarRepository = yield* ExamCalendarRepository

        yield* overlap(
          examCalendarRepository.lockSession(sessionId),
          QualificationFixtures.rolledBack(QualificationFixtures.unpublishSession(sessionId)),
        )
        yield* overlap(
          examCalendarRepository.lockDistrictChamber(districtChamberId),
          QualificationFixtures.rolledBack(
            QualificationFixtures.unpublishDistrictChamber(districtChamberId),
          ),
        )

        const [, locked] = yield* overlap(
          QualificationFixtures.closeSelection(
            sessionId,
            DateTime.makeUnsafe('2029-01-01T00:00:00.000Z'),
          ).pipe(Effect.andThen(Effect.fail('keep the seed'))),
          examCalendarRepository.lockSession(sessionId),
        ).pipe(Effect.orElseSucceed(() => [undefined, 'refused'] as const))

        expect(locked).toBe('refused')
      }),
    )
  })
})
