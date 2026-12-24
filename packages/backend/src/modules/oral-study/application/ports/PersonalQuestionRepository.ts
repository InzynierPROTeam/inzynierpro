import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionNoteText } from '@inzpro/domain/modules/learning/question-note'
import { Context, type Effect } from 'effect'
import type { QuestionNote } from '~backend/modules/learning/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class PersonalQuestionRepository extends Context.Service<
  PersonalQuestionRepository,
  {
    readonly markFavorite: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly unmarkFavorite: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly saveNote: (
      userId: UserId,
      questionId: OralQuestionId,
      text: QuestionNoteText,
    ) => Effect.Effect<QuestionNote, InfrastructureError>
    readonly clearNote: (
      userId: UserId,
      questionId: OralQuestionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly deleteAccount: (userId: UserId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/oral-study/PersonalQuestionRepository') {}
