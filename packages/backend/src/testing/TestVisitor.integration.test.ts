import { expect } from '@effect/vitest'
import { DateTime, Effect, Exit } from 'effect'

import { BusinessClock } from './BusinessClock.js'
import { integration } from './SharedApi.js'
import { TestMailbox } from './TestMailbox.js'
import { signedInVisitor } from './TestVisitor.js'

integration('a signed-in test visitor', it => {
  it.effect('calls endpoints that need an account', () =>
    Effect.gen(function* () {
      const visitor = yield* signedInVisitor

      const sessions = yield* visitor.client.Identity.GetLoginSessions({ query: {} })

      expect(sessions.data).toHaveLength(1)
    }),
  )

  it.effect('cannot sign in when the e-mail with the code is not sent', () =>
    Effect.gen(function* () {
      const testMailbox = yield* TestMailbox

      yield* testMailbox.failNextSend

      expect(Exit.isFailure(yield* Effect.exit(signedInVisitor))).toBe(true)
      expect(Exit.isSuccess(yield* Effect.exit(signedInVisitor))).toBe(true)
    }),
  )

  it.effect('reads what the business clock of the test says is upcoming', () =>
    Effect.gen(function* () {
      const businessClock = yield* BusinessClock
      const { client } = yield* signedInVisitor
      const specializations = yield* client.QualificationPaths.ListSpecializations({ query: {} })

      const countUpcoming = Effect.forEach(specializations.data, ({ id }) =>
        client.ExamCalendar.ListExamSessions({
          query: { specializationId: id, accessScope: 'both' },
        }),
      ).pipe(Effect.map(pages => pages.flatMap(page => page.data).length))

      const beforeTheExams = yield* countUpcoming

      yield* businessClock.set(DateTime.makeUnsafe('2100-01-01T00:00:00.000Z'))

      expect(beforeTheExams).toBeGreaterThan(0)
      expect(yield* countUpcoming).toBe(0)
    }),
  )
})
