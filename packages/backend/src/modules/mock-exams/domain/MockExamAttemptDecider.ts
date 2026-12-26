import {
  type MockExamEndReason,
  submittedAttempt,
  timeExpiredAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Data, DateTime, Effect, Struct } from 'effect'

import * as AttemptClockPolicy from './AttemptClockPolicy.js'
import { MockExamAttempt } from './MockExamAttempt.js'
import { AttemptEvent, type TransitionEvent } from './MockExamAttemptEvent.js'
import { AttemptExpired, MockExamAttemptNotInProgress } from './MockExamErrors.js'

export type AttemptCommand = Data.TaggedEnum<{
  Pause: { readonly at: DateTime.Utc }
  Resume: { readonly at: DateTime.Utc }
  Submit: { readonly at: DateTime.Utc }
  Expire: { readonly at: DateTime.Utc }
  Abandon: { readonly at: DateTime.Utc }
}>

export const AttemptCommand = Data.taggedEnum<AttemptCommand>()

type CommandOf<Tag extends AttemptCommand['_tag']> = Extract<AttemptCommand, { readonly _tag: Tag }>

type Transition = {
  readonly events: ReadonlyArray<TransitionEvent>
  readonly refusal: MockExamAttemptNotInProgress | AttemptExpired
}

type Decisions = {
  readonly Pause: Transition
  readonly Resume: Transition
  readonly Submit: {
    readonly events: ReadonlyArray<AttemptEvent>
    readonly refusal: MockExamAttemptNotInProgress
  }
  readonly Expire: {
    readonly events: ReadonlyArray<AttemptEvent>
    readonly refusal: never
  }
  readonly Abandon: Transition
}

type Decision<Tag extends keyof Decisions> = Effect.Effect<
  Decisions[Tag]['events'],
  Decisions[Tag]['refusal']
>

type Deciders = {
  readonly [Tag in keyof Decisions]: (
    attempt: MockExamAttempt,
    command: CommandOf<Tag>,
  ) => Decision<Tag>
}

type RunningAttempt = typeof MockExamAttempt.cases.InProgress.Type

type PausedAttempt = typeof MockExamAttempt.cases.Paused.Type

const unchanged = Effect.succeed([])

const refuse = () => Effect.fail(new MockExamAttemptNotInProgress())

const happen = <Event extends AttemptEvent>(event: Event) => Effect.succeed([event])

const paused = (pausedAt: DateTime.Utc) => happen(AttemptEvent.AttemptPaused({ pausedAt }))

const resumed = (resumedAt: DateTime.Utc) => happen(AttemptEvent.AttemptResumed({ resumedAt }))

const finished = (finishedAt: DateTime.Utc, endReason: MockExamEndReason) =>
  happen(AttemptEvent.AttemptFinished({ finishedAt, endReason }))

const abandoned = (abandonedAt: DateTime.Utc) =>
  happen(AttemptEvent.AttemptAbandoned({ abandonedAt }))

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

export const decide = Effect.fn('MockExams.MockExamAttemptDecider.decide')(<
  Tag extends keyof Decisions,
>(
  attempt: MockExamAttempt,
  command: CommandOf<Tag> & { readonly _tag: Tag },
): Decision<Tag> => {
  const decider: Deciders[Tag] = deciders[command._tag]

  return decider(attempt, command)
})

const closedPausesAt = (attempt: MockExamAttempt, endedAt: DateTime.Utc) =>
  MockExamAttempt.guards.Paused(attempt)
    ? [...attempt.closedPauses, { pausedAt: attempt.pausedAt, endedAt }]
    : attempt.closedPauses

export const evolve = (attempt: MockExamAttempt, event: AttemptEvent): MockExamAttempt => {
  const fields = Struct.omit(attempt, ['_tag'])

  return AttemptEvent.$match(event, {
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
