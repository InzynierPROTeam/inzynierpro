import { describe, expect, it } from '@effect/vitest'
import { Uuid } from '@inzpro/domain/common/id'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { appReportSubmission } from '@inzpro/domain/modules/submissions/submission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Effect, Layer, Option, Ref } from 'effect'
import { TestClock } from 'effect/testing'

import { createdAt, userId, uuid } from '../testing/SubmissionSamples.js'
import { RedactionRepository } from './ports/RedactionRepository.js'
import { SubmissionRedactions } from './SubmissionRedactions.js'

const itemId = WorkItemId.make(uuid(1))
const toItemId = WorkItemId.make(uuid(2))
const redactionId = Uuid.make(uuid(3))
const submission = { type: appReportSubmission, id: AppReportId.make(uuid(4)) } as const

const provided = (repository: Partial<typeof RedactionRepository.Service>) =>
  Effect.provide(
    SubmissionRedactions.layer.pipe(Layer.provide(Layer.mock(RedactionRepository)(repository))),
  )

describe('SubmissionRedactions', () => {
  it.effect('redacts a redactable field and keeps the original until it expires', () =>
    Effect.gen(function* () {
      const redacted = yield* Ref.make<ReadonlyArray<unknown>>([])

      yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

      const results = yield* SubmissionRedactions.use(submissionRedactions =>
        Effect.all([
          submissionRedactions.redact(userId, itemId, submission, { position: 0, field: 'text' }),
          submissionRedactions.redact(userId, itemId, submission, { position: 0, field: 'note' }),
        ]),
      ).pipe(
        provided({
          redact: redaction =>
            Ref.update(redacted, seen => [...seen, redaction]).pipe(
              Effect.as(Option.some(redactionId)),
            ),
        }),
      )

      expect(results).toEqual([Option.some(redactionId), Option.none()])
      expect(yield* Ref.get(redacted)).toEqual([
        {
          position: 0,
          field: 'text',
          itemId,
          submission,
          actorId: userId,
          expiresAt: DateTime.makeUnsafe('2026-12-13T08:00:00.000Z'),
          replacement: '[redacted]',
        },
      ])
    }),
  )

  it.effect('restores as of now and moves one source or all of them', () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<ReadonlyArray<unknown>>([])
      const note = (...call: ReadonlyArray<unknown>) => Ref.update(calls, seen => [...seen, call])

      yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

      yield* SubmissionRedactions.use(submissionRedactions =>
        Effect.all([
          submissionRedactions.restore(itemId, redactionId),
          submissionRedactions.move(itemId, toItemId, Option.some(submission)),
          submissionRedactions.move(itemId, toItemId, Option.none()),
        ]),
      ).pipe(
        provided({
          restore: (...call) => note('restore', ...call).pipe(Effect.as(Option.none())),
          move: (...call) => note('move', ...call),
          moveAll: (...call) => note('moveAll', ...call),
        }),
      )

      expect(yield* Ref.get(calls)).toEqual([
        ['restore', itemId, redactionId, createdAt],
        ['move', itemId, toItemId, submission],
        ['moveAll', itemId, toItemId],
      ])
    }),
  )
})
