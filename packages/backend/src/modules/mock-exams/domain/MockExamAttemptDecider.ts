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

export type TransitionEvent = Exclude<AttemptEvent, { readonly _tag: 'AttemptFinished' }>

type Transition = {
  readonly event: TransitionEvent
  readonly refusal: MockExamAttemptNotInProgress | AttemptExpired
}

type Outcomes = {
  readonly Pause: Transition
  readonly Resume: Transition
  readonly Submit: { readonly event: AttemptEvent; readonly refusal: MockExamAttemptNotInProgress }
  readonly Expire: { readonly event: AttemptEvent; readonly refusal: never }
  readonly Abandon: Transition
}

type Decision<Tag extends keyof Outcomes> = Effect.Effect<
  ReadonlyArray<Outcomes[Tag]['event']>,
  Outcomes[Tag]['refusal']
>

type Deciders = {
  readonly [Tag in keyof Outcomes]: (attempt: MockExamAttempt, at: DateTime.Utc) => Decision<Tag>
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
  Pause: (attempt, at) =>
    MockExamAttempt.match(attempt, {
      InProgress: running => unlessDue(running, at, paused(at)),
      Paused: () => unchanged,
      Finished: refuse,
      Abandoned: refuse,
    }),
  Resume: (attempt, at) =>
    MockExamAttempt.match(attempt, {
      InProgress: running => unlessDue(running, at, unchanged),
      Paused: stopped => resumed(notBeforePause(stopped, at)),
      Finished: refuse,
      Abandoned: refuse,
    }),
  Submit: (attempt, at) =>
    MockExamAttempt.match(attempt, {
      InProgress: running =>
        AttemptClockPolicy.isDue(running, at)
          ? timedOut(running, at)
          : finished(at, submittedAttempt),
      Paused: stopped => finished(notBeforePause(stopped, at), submittedAttempt),
      Finished: () => unchanged,
      Abandoned: refuse,
    }),
  Expire: (attempt, at) =>
    MockExamAttempt.guards.InProgress(attempt) && AttemptClockPolicy.isDue(attempt, at)
      ? timedOut(attempt, at)
      : unchanged,
  Abandon: (attempt, at) =>
    MockExamAttempt.match(attempt, {
      InProgress: running => unlessDue(running, at, abandoned(at)),
      Paused: stopped => abandoned(notBeforePause(stopped, at)),
      Finished: refuse,
      Abandoned: () => unchanged,
    }),
}

export const decide = <Tag extends keyof Outcomes>(
  attempt: MockExamAttempt,
  command: { readonly _tag: Tag; readonly at: DateTime.Utc },
): Decision<Tag> =>
  deciders[command._tag](attempt, command.at).pipe(Effect.withSpan('MockExamAttemptDecider.decide'))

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
