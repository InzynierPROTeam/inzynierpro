import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { examDateChangeNotification } from '@inzpro/domain/modules/notifications/notification'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Context, DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { NotificationDelivery } from './NotificationDelivery.js'

const learnerBatchSize = 500

type AnnouncedSession = {
  readonly sessionId: ExamSessionId
  readonly name: string
  readonly writtenAt: DateTime.Utc
  readonly isConfirmed: boolean
}

type SessionLearner = {
  readonly userId: UserId
  readonly qualificationPathId: QualificationPathId
}

type LearnerPage<E> = (
  after: Option.Option<UserId>,
  limit: number,
) => Effect.Effect<ReadonlyArray<SessionLearner>, E>

export class ExamDateAnnouncements extends Context.Service<
  ExamDateAnnouncements,
  {
    readonly announce: <E>(
      session: AnnouncedSession,
      learnersAfter: LearnerPage<E>,
    ) => Effect.Effect<void, E | InfrastructureError>
  }
>()('backend/notifications/ExamDateAnnouncements') {
  static readonly layer = Layer.effect(
    ExamDateAnnouncements,
    Effect.gen(function* () {
      const notificationDelivery = yield* NotificationDelivery

      const announce = Effect.fn('Notifications.ExamDateAnnouncements.announce')(function* <E>(
        session: AnnouncedSession,
        learnersAfter: LearnerPage<E>,
      ) {
        const createdAt = yield* DateTime.now

        let after = Option.none<UserId>()
        let learnerCount = 0

        do {
          const learners = yield* learnersAfter(after, learnerBatchSize)

          yield* Effect.forEach(
            Object.entries(Arr.groupBy(learners, learner => learner.qualificationPathId)),
            ([, pathLearners]) =>
              notificationDelivery.deliver(
                pathLearners.map(learner => learner.userId),
                {
                  kind: examDateChangeNotification,
                  examSessionId: session.sessionId,
                  sessionName: session.name,
                  qualificationPathId: pathLearners[0].qualificationPathId,
                  writtenAt: session.writtenAt,
                  isConfirmed: session.isConfirmed,
                },
                createdAt,
              ),
          )

          learnerCount = learners.length
          after = Option.map(Arr.last(learners), learner => learner.userId)
        } while (learnerCount === learnerBatchSize)
      })

      return ExamDateAnnouncements.of({ announce })
    }),
  )
}
