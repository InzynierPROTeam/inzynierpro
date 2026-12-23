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

type CommandByTag = {
  readonly Pause: typeof AttemptCommand.cases.Pause.Type
  readonly Resume: typeof AttemptCommand.cases.Resume.Type
  readonly Submit: typeof AttemptCommand.cases.Submit.Type
  readonly Expire: typeof AttemptCommand.cases.Expire.Type
  readonly Abandon: typeof AttemptCommand.cases.Abandon.Type
}

type EventByTag = {
  readonly Pause: typeof AttemptEvent.cases.AttemptPaused.Type
  readonly Resume: typeof AttemptEvent.cases.AttemptResumed.Type
  readonly Submit: typeof AttemptEvent.cases.AttemptFinished.Type
  readonly Expire: typeof AttemptEvent.cases.AttemptFinished.Type
  readonly Abandon: typeof AttemptEvent.cases.AttemptAbandoned.Type
}

type RefusalByTag = {
  readonly Pause: MockExamAttemptNotInProgress | AttemptExpired
  readonly Resume: MockExamAttemptNotInProgress | AttemptExpired
  readonly Submit: MockExamAttemptNotInProgress
  readonly Expire: never
  readonly Abandon: MockExamAttemptNotInProgress | AttemptExpired
}

type CommandTag = keyof CommandByTag

export type CommandOf<Tag extends CommandTag> = CommandByTag[Tag] & { readonly _tag: Tag }

export type TransitionEvent = EventByTag['Pause' | 'Resume' | 'Abandon']

type Decision<Tag extends CommandTag> = Effect.Effect<
  ReadonlyArray<EventByTag[Tag]>,
  RefusalByTag[Tag]
>

type Deciders = {
  readonly [Tag in CommandTag]: (attempt: MockExamAttempt, command: CommandOf<Tag>) => Decision<Tag>
}

type RunningAttempt = typeof MockExamAttempt.cases.InProgress.Type

type PausedAttempt = typeof MockExamAttempt.cases.Paused.Type

const unchanged = Effect.succeed([])

const refuse = () => Effect.fail(new MockExamAttemptNotInProgress())

const happen = <Event extends AttemptEvent>(event: Event) => Effect.succeed([event])

const paused = (pausedAt: DateTime.Utc) =>
  happen(AttemptEvent.cases.AttemptPaused.make({ pausedAt }))

const resumed = (resumedAt: DateTime.Utc) =>
  happen(AttemptEvent.cases.AttemptResumed.make({ resumedAt }))

const finished = (finishedAt: DateTime.Utc, endReason: MockExamEndReason) =>
  happen(AttemptEvent.cases.AttemptFinished.make({ finishedAt, endReason }))

const abandoned = (abandonedAt: DateTime.Utc) =>
  happen(AttemptEvent.cases.AttemptAbandoned.make({ abandonedAt }))

const timedOut = (attempt: RunningAttempt, at: DateTime.Utc) =>
  finished(AttemptClockPolicy.deadlineOf(attempt, at), timeExpiredAttempt)

const unlessDue = <A>(attempt: RunningAttempt, at: DateTime.Utc, decision: Effect.Effect<A>) =>
  AttemptClockPolicy.isDue(attempt, at) ? Effect.fail(new AttemptExpired()) : decision

const notBeforePause = (attempt: PausedAttempt, at: DateTime.Utc) =>
  DateTime.max(at, attempt.pausedAt)

const deciders: Deciders = {
  Pause: (attempt, { at }) =>
    MockExamAttempt.match(attempt, {
      InProgress: running => unlessDue(running, at, paused(at)),
      Paused: () => unchanged,
      Finished: refuse,
      Abandoned: refuse,
    }),
  Resume: (attempt, { at }) =>
    MockExamAttempt.match(attempt, {
      InProgress: running => unlessDue(running, at, unchanged),
      Paused: stopped => resumed(notBeforePause(stopped, at)),
      Finished: refuse,
      Abandoned: refuse,
    }),
  Submit: (attempt, { at }) =>
    MockExamAttempt.match(attempt, {
      InProgress: running =>
        AttemptClockPolicy.isDue(running, at)
          ? timedOut(running, at)
          : finished(at, submittedAttempt),
      Paused: stopped => finished(notBeforePause(stopped, at), submittedAttempt),
      Finished: () => unchanged,
      Abandoned: refuse,
    }),
  Expire: (attempt, { at }) =>
    MockExamAttempt.guards.InProgress(attempt) && AttemptClockPolicy.isDue(attempt, at)
      ? timedOut(attempt, at)
      : unchanged,
  Abandon: (attempt, { at }) =>
    MockExamAttempt.match(attempt, {
      InProgress: running => unlessDue(running, at, abandoned(at)),
      Paused: stopped => abandoned(notBeforePause(stopped, at)),
      Finished: refuse,
      Abandoned: () => unchanged,
    }),
}

export const decide = <Tag extends CommandTag>(
  attempt: MockExamAttempt,
  command: CommandOf<Tag>,
): Decision<Tag> =>
  deciders[command._tag](attempt, command).pipe(Effect.withSpan('MockExamAttemptDecider.decide'))

const closedPausesAt = (attempt: MockExamAttempt, endedAt: DateTime.Utc) =>
  MockExamAttempt.guards.Paused(attempt)
    ? [...attempt.closedPauses, { pausedAt: attempt.pausedAt, endedAt }]
    : attempt.closedPauses

export const evolve = (attempt: MockExamAttempt, event: AttemptEvent): MockExamAttempt => {
  const fields = Struct.omit(attempt, ['_tag'])

  return AttemptEvent.match(event, {
    AttemptPaused: ({ pausedAt }) => MockExamAttempt.cases.Paused.make({ ...fields, pausedAt }),
    AttemptResumed: ({ resumedAt }) =>
      MockExamAttempt.cases.InProgress.make({
        ...fields,
        closedPauses: closedPausesAt(attempt, resumedAt),
      }),
    AttemptFinished: ({ finishedAt, endReason }) =>
      MockExamAttempt.cases.Finished.make({
        ...fields,
        closedPauses: closedPausesAt(attempt, finishedAt),
        finishedAt,
        endReason,
      }),
    AttemptAbandoned: ({ abandonedAt }) =>
      MockExamAttempt.cases.Abandoned.make({
        ...fields,
        closedPauses: closedPausesAt(attempt, abandonedAt),
        abandonedAt,
      }),
  })
}
