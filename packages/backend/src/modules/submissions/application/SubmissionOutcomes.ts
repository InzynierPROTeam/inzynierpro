import { reportResolvedNotification } from '@inzpro/domain/modules/notifications/notification'
import { Array as Arr, Context, DateTime, Effect, Layer, Option, Order } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { SubmissionOutcome } from '../domain/Submission.js'
import { SubmissionNotFound, SubmissionReopenBlocked } from '../domain/SubmissionErrors.js'
import * as SubmissionPolicy from '../domain/SubmissionPolicy.js'
import { SubmissionRepository } from './ports/SubmissionRepository.js'

export class SubmissionOutcomes extends Context.Service<
  SubmissionOutcomes,
  {
    readonly apply: (
      outcomes: ReadonlyArray<SubmissionOutcome>,
    ) => Effect.Effect<void, InfrastructureError | SubmissionNotFound | SubmissionReopenBlocked>
  }
>()('backend/submissions/SubmissionOutcomes') {
  static readonly layer = Layer.effect(
    SubmissionOutcomes,
    Effect.gen(function* () {
      const notificationDelivery = yield* NotificationDelivery
      const submissionRepository = yield* SubmissionRepository

      const applyOne = Effect.fnUntraced(function* (outcome: SubmissionOutcome) {
        const { submission, status, editorReply } = outcome
        const locked = yield* submissionRepository.lock(submission)

        if (Option.isNone(locked)) {
          return yield* new SubmissionNotFound()
        }

        if (!(yield* submissionRepository.changeStatus(submission, status, editorReply))) {
          return yield* new SubmissionReopenBlocked()
        }

        const notice = Option.all({
          authorId: locked.value.authorId,
          resolution: SubmissionPolicy.resolutionOfStatusChange(locked.value.status, status),
        })

        if (Option.isSome(notice)) {
          yield* notificationDelivery.deliver(
            [notice.value.authorId],
            {
              kind: reportResolvedNotification,
              submission: { ...submission, status: notice.value.resolution, editorReply },
            },
            yield* DateTime.now,
          )
        }
      })

      const inLockOrder = Order.mapInput(
        SubmissionPolicy.inLockOrder,
        ({ submission }: SubmissionOutcome) => submission,
      )

      return SubmissionOutcomes.of({
        apply: Effect.fn('Submissions.SubmissionOutcomes.apply')(outcomes =>
          Effect.forEach(Arr.sort(outcomes, inLockOrder), applyOne, { discard: true }),
        ),
      })
    }),
  )
}
