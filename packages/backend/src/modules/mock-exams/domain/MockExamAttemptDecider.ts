import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  MockExamEndReason,
  submittedAttempt,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { DateTime, Effect, Schema, Struct } from 'effect'

import * as AttemptClockPolicy from './AttemptClockPolicy.js'
import { MockExamAttempt } from './MockExamAttempt.js'
import { AttemptExpired, MockExamAttemptNotInProgress } from './MockExamErrors.js'

export const AttemptCommand = Schema.TaggedUnion({
  Pause: { at: DateTimeUtc },
  Resume: { at: DateTimeUtc },
  Submit: { at: DateTimeUtc },
  Expire: { at: DateTimeUtc },
  Abandon: { at: DateTimeUtc },
})

export type AttemptCommand = typeof AttemptCommand.Type

export const AttemptEvent = Schema.TaggedUnion({
  AttemptPaused: { pausedAt: DateTimeUtc },
  AttemptResumed: { resumedAt: DateTimeUtc },
  AttemptFinished: { finishedAt: DateTimeUtc, endReason: MockExamEndReason },
  AttemptAbandoned: { abandonedAt: DateTimeUtc },
})

export type AttemptEvent = typeof AttemptEvent.Type

type Decision = Effect.Effect<
  ReadonlyArray<AttemptEvent>,
  MockExamAttemptNotInProgress | AttemptExpired
>

const endsByTime = AttemptCommand.isAnyOf(['Submit', 'Expire'])
const endsByAbandonment = AttemptCommand.isAnyOf(['Abandon', 'Expire'])

const unchanged: Decision = Effect.succeed([])
const refused: Decision = Effect.fail(new MockExamAttemptNotInProgress())

const happened = (event: AttemptEvent): Decision => Effect.succeed([event])

const finished = (finishedAt: DateTime.Utc, endReason: MockExamEndReason) =>
  happened(AttemptEvent.cases.AttemptFinished.make({ finishedAt, endReason }))

const abandoned = (abandonedAt: DateTime.Utc) =>
  happened(AttemptEvent.cases.AttemptAbandoned.make({ abandonedAt }))

const decideInProgress = (
  attempt: typeof MockExamAttempt.cases.InProgress.Type,
  command: AttemptCommand,
): Decision => {
  if (AttemptClockPolicy.isDue(attempt, command.at)) {
    return endsByTime(command)
      ? finished(AttemptClockPolicy.deadlineOf(attempt, command.at), timeExpiredAttempt)
      : Effect.fail(new AttemptExpired())
  }

  return AttemptCommand.match(command, {
    Pause: ({ at }) => happened(AttemptEvent.cases.AttemptPaused.make({ pausedAt: at })),
    Resume: () => unchanged,
    Submit: ({ at }) => finished(at, submittedAttempt),
    Expire: () => unchanged,
    Abandon: ({ at }) => abandoned(at),
  })
}

const decidePaused = (command: AttemptCommand): Decision =>
  AttemptCommand.match(command, {
    Pause: () => unchanged,
    Resume: ({ at }) => happened(AttemptEvent.cases.AttemptResumed.make({ resumedAt: at })),
    Submit: ({ at }) => finished(at, submittedAttempt),
    Expire: () => unchanged,
    Abandon: ({ at }) => abandoned(at),
  })

const decideFinished = (command: AttemptCommand): Decision =>
  endsByTime(command) ? unchanged : refused

const decideAbandoned = (command: AttemptCommand): Decision =>
  endsByAbandonment(command) ? unchanged : refused

export const decide = Effect.fn('MockExamAttemptDecider.decide')(function* (
  attempt: MockExamAttempt,
  command: AttemptCommand,
) {
  return yield* MockExamAttempt.match(attempt, {
    InProgress: inProgress => decideInProgress(inProgress, command),
    Paused: () => decidePaused(command),
    Finished: () => decideFinished(command),
    Abandoned: () => decideAbandoned(command),
  })
})

const closedAt = (attempt: MockExamAttempt, at: DateTime.Utc) => {
  if (!MockExamAttempt.guards.Paused(attempt)) {
    return { closedPauses: attempt.closedPauses, at }
  }

  const endedAt = DateTime.max(at, attempt.pausedAt)

  return {
    closedPauses: [...attempt.closedPauses, { pausedAt: attempt.pausedAt, endedAt }],
    at: endedAt,
  }
}

export const evolve = (attempt: MockExamAttempt, event: AttemptEvent): MockExamAttempt => {
  const fields = Struct.omit(attempt, ['_tag'])

  return AttemptEvent.match(event, {
    AttemptPaused: ({ pausedAt }) => MockExamAttempt.cases.Paused.make({ ...fields, pausedAt }),
    AttemptResumed: ({ resumedAt }) =>
      MockExamAttempt.cases.InProgress.make({
        ...fields,
        closedPauses: closedAt(attempt, resumedAt).closedPauses,
      }),
    AttemptFinished: ({ finishedAt, endReason }) => {
      const { closedPauses, at } = closedAt(attempt, finishedAt)

      return MockExamAttempt.cases.Finished.make({
        ...fields,
        closedPauses,
        finishedAt: at,
        endReason,
      })
    },
    AttemptAbandoned: ({ abandonedAt }) => {
      const { closedPauses, at } = closedAt(attempt, abandonedAt)

      return MockExamAttempt.cases.Abandoned.make({ ...fields, closedPauses, abandonedAt: at })
    },
  })
}
