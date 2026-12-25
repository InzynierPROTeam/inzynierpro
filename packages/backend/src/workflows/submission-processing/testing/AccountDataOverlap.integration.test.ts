import { expect } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { adminRole } from '@inzpro/domain/common/role'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import { appReportSubmission, ClientVersion } from '@inzpro/domain/modules/submissions/submission'
import { Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { lockSubmissionsOf, purgeOriginalsOf } from '~backend/testing/SubmissionCleanupSteps.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as MergeWorkCommand from '../application/MergeWorkCommand.js'
import * as MoveSourceCommand from '../application/MoveSourceCommand.js'
import * as RestoreFieldCommand from '../application/RestoreFieldCommand.js'

const scenario = Effect.gen(function* () {
  const editor = yield* staffVisitor({ role: adminRole, permissions: [] })
  const submissionRedactions = yield* SubmissionRedactions
  const secureRandom = yield* SecureRandom.SecureRandom

  const reported = Effect.gen(function* () {
    const author = yield* signedInVisitor

    const report = yield* author.client.SubmissionIntake.SubmitAppReport({
      payload: {
        submissionId: Uuid.make(yield* secureRandom.uuidV7()),
        category: 'bug',
        text: AppReportText.make('Test-only report'),
        pageUrl: AppReportPageUrl.make('https://app.inzynierpro.pl/'),
        clientVersion: ClientVersion.make('web-test'),
      },
    })

    const items = yield* editor.client.WorkItems.ListWorkItems({
      query: { sourceId: Uuid.make(report.id), limit: PageLimit.make(1) },
    })

    return { authorId: author.userId, reportId: AppReportId.make(report.id), item: items.data[0]! }
  })

  const source = yield* reported
  const target = yield* reported

  const redactionId = Option.getOrThrow(
    yield* submissionRedactions.redact(
      editor.userId,
      source.item.id,
      { type: appReportSubmission, id: source.reportId },
      { position: 0, field: 'text' },
    ),
  )

  const itemsOfSource = editor.client.WorkItems.ListWorkItems({
    query: { sourceId: Uuid.make(source.reportId), limit: PageLimit.make(10) },
  }).pipe(Effect.map(page => page.data.map(item => item.id)))

  return {
    authorId: source.authorId,
    itemsOfSource,
    redactionId,
    ids: {
      actorId: editor.userId,
      itemId: source.item.id,
      targetId: target.item.id,
      sourceId: Uuid.make(source.reportId),
    },
  }
})

const whileItsRowsAreHeld = <A, E, R>(authorId: UserId, change: Effect.Effect<A, E, R>) =>
  overlap(lockSubmissionsOf(authorId), change, {
    whileWaiting: purgeOriginalsOf(authorId).pipe(Effect.timeout('5 seconds')),
  })

integration('editorial changes and account data', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('restores a redacted field alongside account data changes', () =>
      Effect.gen(function* () {
        const { authorId, redactionId, ids } = yield* scenario

        const [, refused] = yield* whileItsRowsAreHeld(
          authorId,
          Effect.flip(RestoreFieldCommand.execute({ ...ids, redactionId })),
        )

        expect(refused).toMatchObject({ reason: 'nothing_to_restore' })
      }),
    )

    it.effect('moves a report alongside account data changes', () =>
      Effect.gen(function* () {
        const { authorId, itemsOfSource, ids } = yield* scenario

        yield* whileItsRowsAreHeld(authorId, MoveSourceCommand.execute(ids))

        expect(yield* itemsOfSource).toEqual([ids.targetId])
      }),
    )

    it.effect('merges work items alongside account data changes', () =>
      Effect.gen(function* () {
        const { authorId, itemsOfSource, ids } = yield* scenario

        yield* whileItsRowsAreHeld(authorId, MergeWorkCommand.execute(ids))

        expect(yield* itemsOfSource).toEqual([ids.targetId])
      }),
    )
  })
})
