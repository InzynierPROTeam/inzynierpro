import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  explanationAssistanceKind,
  type SessionAssistanceKind,
  type SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { Array as Arr, Data, type DateTime, Effect, Option } from 'effect'
import {
  QuestionRevisionWithdrawn,
  SessionAlreadyEnded,
  SessionQuestionNotFound,
} from '~backend/modules/learning/public.js'

import * as WrittenReviewPolicy from '../WrittenReviewPolicy.js'
import type { SheetQuestion, WrittenStudySession } from './WrittenStudySession.js'
import { AnswerNotInQuestion, QuestionAlreadyAnswered } from './WrittenStudySessionErrors.js'
import { SessionEvent } from './WrittenStudySessionEvent.js'

export type SessionCommand = Data.TaggedEnum<{
  Answer: {
    readonly position: SessionQuestionPosition
    readonly questionRevisionId: QuestionRevisionId
    readonly answerId: QuestionAnswerId
    readonly at: DateTime.Utc
  }
  OpenAssistance: {
    readonly position: SessionQuestionPosition
    readonly kind: SessionAssistanceKind
    readonly at: DateTime.Utc
  }
  End: { readonly at: DateTime.Utc }
}>

export const SessionCommand = Data.taggedEnum<SessionCommand>()

const questionAt = (session: WrittenStudySession, position: SessionQuestionPosition) =>
  Effect.fromOption(
    Arr.findFirst(session.questions, question => question.position === position),
  ).pipe(Effect.mapError(() => new SessionQuestionNotFound()))

const continuePosition = (session: WrittenStudySession, answered: SessionQuestionPosition) => {
  const open = session.questions.filter(
    question =>
      question.position !== answered && Option.isNone(question.answer) && !question.isWithdrawn,
  )

  return Arr.findFirst(open, question => question.position > answered).pipe(
    Option.orElse(() => Arr.head(open)),
    Option.match({ onNone: () => answered, onSome: question => question.position }),
  )
}

const isAlreadyOpened = (question: SheetQuestion, kind: SessionAssistanceKind) =>
  kind === explanationAssistanceKind
    ? Option.isSome(question.explanationOpenedAt)
    : !question.hasNote || Option.isSome(question.noteOpenedAt)

const answerQuestion = Effect.fnUntraced(function* (
  session: WrittenStudySession,
  command: Extract<SessionCommand, { readonly _tag: 'Answer' }>,
) {
  const question = yield* questionAt(session, command.position)

  if (Option.isSome(question.answer)) {
    if (question.answer.value.answerId === command.answerId) {
      return []
    }

    return yield* new QuestionAlreadyAnswered()
  }

  if (Option.isSome(session.endedAt)) {
    return yield* new SessionAlreadyEnded()
  }

  const option = Arr.findFirst(question.options, ({ id }) => id === command.answerId)

  if (question.questionRevisionId !== command.questionRevisionId || Option.isNone(option)) {
    return yield* new AnswerNotInQuestion()
  }

  if (question.isWithdrawn) {
    return yield* new QuestionRevisionWithdrawn()
  }

  const assistance = WrittenReviewPolicy.answerAssistance(question)

  return [
    SessionEvent.QuestionAnswered({
      position: command.position,
      questionId: question.questionId,
      questionRevisionId: question.questionRevisionId,
      answer: {
        answerId: command.answerId,
        isCorrect: option.value.isCorrect,
        isAssisted: assistance !== WrittenReviewPolicy.noAssistance,
      },
      assistance,
      continueAt: continuePosition(session, command.position),
      answeredAt: command.at,
    }),
  ]
})

const openAssistance = Effect.fnUntraced(function* (
  session: WrittenStudySession,
  command: Extract<SessionCommand, { readonly _tag: 'OpenAssistance' }>,
) {
  const question = yield* questionAt(session, command.position)

  const canMarkAnswer =
    Option.isNone(question.answer) && Option.isNone(session.endedAt) && !question.isWithdrawn

  return canMarkAnswer && !isAlreadyOpened(question, command.kind)
    ? [
        SessionEvent.AssistanceOpened({
          position: command.position,
          kind: command.kind,
          at: command.at,
        }),
      ]
    : []
})

type CommandOf<Tag extends SessionCommand['_tag']> = Extract<SessionCommand, { readonly _tag: Tag }>

type Events = ReadonlyArray<SessionEvent>

type Decisions = {
  readonly Answer: {
    readonly events: Events
    readonly refusal:
      | SessionQuestionNotFound
      | QuestionAlreadyAnswered
      | SessionAlreadyEnded
      | AnswerNotInQuestion
      | QuestionRevisionWithdrawn
  }
  readonly OpenAssistance: {
    readonly events: Events
    readonly refusal: SessionQuestionNotFound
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
    session: WrittenStudySession,
    command: CommandOf<Tag>,
  ) => Decision<Tag>
}

const endSession = (session: WrittenStudySession, { at }: CommandOf<'End'>) =>
  Effect.succeed(Option.isSome(session.endedAt) ? [] : [SessionEvent.SessionEnded({ at })])

const deciders: Deciders = {
  Answer: answerQuestion,
  OpenAssistance: openAssistance,
  End: endSession,
}

export const decide = Effect.fn('WrittenStudy.WrittenStudySessionDecider.decide')(<
  Tag extends keyof Decisions,
>(
  session: WrittenStudySession,
  command: CommandOf<Tag> & { readonly _tag: Tag },
): Decision<Tag> => {
  const decider: Deciders[Tag] = deciders[command._tag]

  return decider(session, command)
})

const withQuestion = (
  session: WrittenStudySession,
  position: SessionQuestionPosition,
  change: (question: SheetQuestion) => SheetQuestion,
): WrittenStudySession => ({
  ...session,
  questions: session.questions.map(question =>
    question.position === position ? change(question) : question,
  ),
})

export const evolve = (session: WrittenStudySession, event: SessionEvent): WrittenStudySession =>
  SessionEvent.$match(event, {
    QuestionAnswered: ({ position, answer, continueAt }) => ({
      ...withQuestion(session, position, question => ({
        ...question,
        answer: Option.some(answer),
      })),
      currentPosition: continueAt,
    }),
    AssistanceOpened: ({ position, kind, at }) =>
      withQuestion(session, position, question =>
        kind === explanationAssistanceKind
          ? { ...question, explanationOpenedAt: Option.some(at) }
          : { ...question, noteOpenedAt: Option.some(at) },
      ),
    SessionEnded: ({ at }) => ({ ...session, endedAt: Option.some(at) }),
  })
