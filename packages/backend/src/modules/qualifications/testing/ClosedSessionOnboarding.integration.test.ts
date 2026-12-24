import { expect } from '@effect/vitest'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { DateTime, Effect, Result } from 'effect'
import { BusinessClock } from '~backend/testing/BusinessClock.js'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import * as QualificationFixtures from '~backend/testing/QualificationFixtures.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as Qualifications from '../layers.js'

const at = (value: string) => DateTime.makeUnsafe(value)

integration('onboarding with a session whose selection closes', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('accepts it until the selection closes and refuses it afterwards', () =>
      Effect.gen(function* () {
        const businessClock = yield* BusinessClock

        const examSessionId = yield* QualificationFixtures.addExamSession({
          generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
          name: 'Closing window',
          isConfirmed: true,
          writtenAt: at('2026-06-01T08:00:00.000Z'),
          oralPlanningAt: at('2026-06-01T08:00:00.000Z'),
          selectionClosesAt: at('2026-06-01T10:00:00.000Z'),
        })

        const onboard = Effect.fnUntraced(function* (now: DateTime.Utc) {
          const learner = yield* signedInVisitor

          yield* businessClock.set(now)

          const completed = yield* Effect.result(
            learner.client.Preparation.CompleteOnboarding({
              payload: CompleteOnboardingPayload.make({ ...examConfiguration, examSessionId }),
            }),
          )

          yield* businessClock.reset

          return Result.isSuccess(completed)
        })

        const whileOpen = yield* onboard(at('2026-06-01T09:00:00.000Z'))
        const onceClosed = yield* onboard(at('2026-06-01T10:00:00.000Z'))

        expect([whileOpen, onceClosed]).toEqual([true, false])
      }),
    )
  })
})
