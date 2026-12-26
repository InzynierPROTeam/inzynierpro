import { describe, expect, it } from '@effect/vitest'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import { DateTime, Effect, Layer, Option, Ref } from 'effect'
import { TestClock } from 'effect/testing'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'

import type { SubmissionReference } from '../domain/Submission.js'
import { SubmissionNotFound, SubmissionReopenBlocked } from '../domain/SubmissionErrors.js'
import { createdAt, userId, uuid } from '../testing/SubmissionSamples.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'
import { SubmissionOutcomes } from './SubmissionOutcomes.js'

const submission = { type: appReportSubmission, id: AppReportId.make(uuid(1)) } as const
const editorReply = Option.some(EditorReply.make('Poprawione.'))
const outcome = { submission, status: 'resolved', editorReply } as const

const applied = (stored: {
  readonly locked: Option.Option<{
    readonly authorId: Option.Option<typeof userId>
    readonly status: 'received' | 'resolved'
  }>
  readonly isChanged?: boolean
}) =>
  Effect.gen(function* () {
    const delivered = yield* Ref.make<ReadonlyArray<unknown>>([])

    yield* TestClock.setTime(DateTime.toEpochMillis(createdAt))

    const exit = yield* SubmissionOutcomes.use(submissionOutcomes =>
      submissionOutcomes.apply([outcome]),
    ).pipe(
      Effect.provide(
        SubmissionOutcomes.layer.pipe(
          Layer.provide(
            Layer.merge(
              Layer.mock(SubmissionRepository)({
                lock: () => Effect.succeed(stored.locked),
                changeStatus: () => Effect.succeed(stored.isChanged ?? true),
              }),
              Layer.mock(NotificationDelivery)({
                deliver: (recipients, content, at) =>
                  Ref.update(delivered, seen => [...seen, { recipients, content, at }]),
              }),
            ),
          ),
        ),
      ),
      Effect.flip,
      Effect.option,
    )

    return { failure: exit, delivered: yield* Ref.get(delivered) }
  })

const lockedAs = (status: 'received' | 'resolved') =>
  Option.some({ authorId: Option.some(userId), status })

describe('SubmissionOutcomes', () => {
  it.effect('notifies the author of a resolution once', () =>
    Effect.gen(function* () {
      expect((yield* applied({ locked: lockedAs('received') })).delivered).toEqual([
        {
          recipients: [userId],
          content: {
            kind: 'report_resolved',
            submission: { ...submission, status: 'resolved', editorReply },
          },
          at: createdAt,
        },
      ])
      expect((yield* applied({ locked: lockedAs('resolved') })).delivered).toEqual([])
    }),
  )

  it.effect('notifies nobody about the submission of a deleted account', () =>
    Effect.gen(function* () {
      const result = yield* applied({
        locked: Option.some({ authorId: Option.none(), status: 'received' }),
      })

      expect(result).toEqual({ failure: Option.none(), delivered: [] })
    }),
  )

  it.effect('locks the submissions by kind and then by id', () =>
    Effect.gen(function* () {
      const locked = yield* Ref.make<ReadonlyArray<SubmissionReference>>([])

      const [report, set, earlierApp, laterApp] = [
        { type: questionReportSubmission, id: QuestionReportId.make(uuid(4)) },
        { type: recalledQuestionSetSubmission, id: RecalledQuestionSetId.make(uuid(3)) },
        submission,
        { type: appReportSubmission, id: AppReportId.make(uuid(2)) },
      ] as const

      yield* SubmissionOutcomes.use(submissionOutcomes =>
        submissionOutcomes.apply(
          [laterApp, set, earlierApp, report].map(reference => ({
            ...outcome,
            submission: reference,
          })),
        ),
      ).pipe(
        Effect.provide(
          SubmissionOutcomes.layer.pipe(
            Layer.provide(
              Layer.merge(
                Layer.mock(SubmissionRepository)({
                  lock: reference =>
                    Ref.update(locked, seen => [...seen, reference]).pipe(
                      Effect.as(Option.some({ authorId: Option.none(), status: 'resolved' })),
                    ),
                  changeStatus: () => Effect.succeed(true),
                }),
                Layer.mock(NotificationDelivery)({}),
              ),
            ),
          ),
        ),
      )

      expect(yield* Ref.get(locked)).toEqual([report, set, earlierApp, laterApp])
    }),
  )

  it.effect('refuses a missing submission and a blocked reopening', () =>
    Effect.gen(function* () {
      expect((yield* applied({ locked: Option.none() })).failure).toEqual(
        Option.some(new SubmissionNotFound()),
      )
      expect(yield* applied({ locked: lockedAs('received'), isChanged: false })).toEqual({
        failure: Option.some(new SubmissionReopenBlocked()),
        delivered: [],
      })
    }),
  )
})
