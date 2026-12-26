import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { WorkIntake } from '~backend/modules/editorial-work/public.js'
import { SubmissionIntake } from '~backend/modules/submissions/public.js'
import {
  appReport,
  sentAppReport,
  userId,
} from '~backend/modules/submissions/testing/SubmissionSamples.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SubmitAppReportCommand from './SubmitAppReportCommand.js'

const submit = (isNew: boolean) => {
  const { entries, note, transaction } = makeJournal()

  const effect = SubmitAppReportCommand.execute({ userId, report: sentAppReport }).pipe(
    Effect.provide(
      Layer.mergeAll(
        transaction,
        Layer.mock(SubmissionIntake)({
          receiveAppReport: () => note('receive').pipe(Effect.as({ report: appReport, isNew })),
        }),
        Layer.mock(WorkIntake)({ openAppIssue: () => note('open issue') }),
      ),
    ),
  )

  return { entries, effect }
}

describe('SubmitAppReportCommand', () => {
  it.effect('opens the work item with the report it stores', () =>
    Effect.gen(function* () {
      const { entries, effect } = submit(true)

      expect(yield* effect).toEqual(appReport)
      expect(entries).toEqual(['begin', 'receive', 'open issue', 'commit'])
    }),
  )

  it.effect('opens nothing for a report sent again', () =>
    Effect.gen(function* () {
      const { entries, effect } = submit(false)

      expect(yield* effect).toEqual(appReport)
      expect(entries).toEqual(['begin', 'receive', 'commit'])
    }),
  )
})
