import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { SessionQuestionPosition } from '@inzpro/domain/modules/learning/study-session'
import type { OralSelfAssessment } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Array as Arr, Data, type DateTime, Effect, Option } from 'effect'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionNotFound,
} from '~backend/modules/learning/public.js'

import { OralQuestionAlreadyAssessed, OralRevisionNotInSession } from '../OralStudySessionErrors.js'
import type { OralStudySession, SheetQuestion } from './OralStudySession.js'
import { SessionEvent } from './OralStudySessionEvent.js'

export type SessionCommand = Data.TaggedEnum<{
  Assess: {
    readonly position: SessionQuestionPosition
    readonly oralRevisionId: OralRevisionId
    readonly selfAssessment: OralSelfAssessment
    readonly at: DateTime.Utc
  }
  End: { readonly at: DateTime.Utc }
}>

export const SessionCommand = Data.taggedEnum<SessionCommand>()

const questionAt = (session: OralStudySession, position: SessionQuestionPosition) =>
  Effect.fromOption(
    Arr.findFirst(session.questions, question => question.position === position),
  ).pipe(Effect.mapError(() => new SessionQuestionNotFound()))

const continuePosition = (session: OralStudySession, answered: SessionQuestionPosition) => {
  const open = session.questions.filter(
    question =>
      question.position !== answered &&
      Option.isNone(question.selfAssessment) &&
      !question.isWithdrawn,
  )

  return Arr.findFirst(open, question => question.position > answered).pipe(
    Option.orElse(() => Arr.head(open)),
    Option.match({ onNone: () => answered, onSome: question => question.position }),
  )
}

const assessQuestion = Effect.fnUntraced(function* (
  session: OralStudySession,
  command: Extract<SessionCommand, { readonly _tag: 'Assess' }>,
) {
  const question = yield* questionAt(session, command.position)

  if (Option.isSome(question.selfAssessment)) {
    if (question.selfAssessment.value === command.selfAssessment) {
      return []
    }

    return yield* new OralQuestionAlreadyAssessed()
  }

  if (Option.isSome(session.endedAt)) {
    return yield* new SessionAlreadyEnded()
  }

  if (question.oralRevisionId !== command.oralRevisionId) {
    return yield* new OralRevisionNotInSession()
  }

  if (question.isWithdrawn) {
    return yield* new QuestionRevisionWithdrawn()
  }

  return [
    SessionEvent.QuestionAssessed({
      position: command.position,
      questionId: question.questionId,
      oralRevisionId: question.oralRevisionId,
      selfAssessment: command.selfAssessment,
      continueAt: continuePosition(session, command.position),
      assessedAt: command.at,
    }),
  ]
})

type CommandOf<Tag extends SessionCommand['_tag']> = Extract<SessionCommand, { readonly _tag: Tag }>

type Events = ReadonlyArray<SessionEvent>

type Decisions = {
  readonly Assess: {
    readonly events: Events
    readonly refusal:
      | SessionQuestionNotFound
      | OralQuestionAlreadyAssessed
      | SessionAlreadyEnded
      | OralRevisionNotInSession
      | QuestionRevisionWithdrawn
  }
  readonly End: {
    readonly events: Events
    readonly refusal: never
  }
}

type Decision<Tag extends keyof Decisions> = Effect.Effect<
  Decisions[Tag]['events'],
  Decisions[Tag]['refusal']
>

type Deciders = {
  readonly [Tag in keyof Decisions]: (
    session: OralStudySession,
    command: CommandOf<Tag>,
  ) => Decision<Tag>
}

const endSession = (session: OralStudySession, { at }: CommandOf<'End'>) =>
  Effect.succeed(Option.isSome(session.endedAt) ? [] : [SessionEvent.SessionEnded({ at })])

const deciders: Deciders = {
  Assess: assessQuestion,
  End: endSession,
}

export const decide = Effect.fn('OralStudy.OralStudySessionDecider.decide')(<
  Tag extends keyof Decisions,
>(
  session: OralStudySession,
  command: CommandOf<Tag> & { readonly _tag: Tag },
): Decision<Tag> => {
  const decider: Deciders[Tag] = deciders[command._tag]

  return decider(session, command)
})

export const evolve = (session: OralStudySession, event: SessionEvent): OralStudySession =>
  SessionEvent.$match(event, {
    QuestionAssessed: ({ position, selfAssessment, continueAt }) => ({
      ...session,
      questions: session.questions.map((question): SheetQuestion =>
        question.position === position
          ? { ...question, selfAssessment: Option.some(selfAssessment) }
          : question,
      ),
      currentPosition: continueAt,
    }),
    SessionEnded: ({ at }) => ({ ...session, endedAt: Option.some(at) }),
  })
