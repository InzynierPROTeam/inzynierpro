import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Context, Layer, Effect, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  EditableKnowledgeCheck,
  KnowledgeCheckDraft,
  KnowledgeCheckTarget,
} from '../domain/KnowledgeCheckDraftModel.js'
import {
  StaleKnowledgeCheckDraft,
  UnavailableKnowledgeCheckBasis,
  UnknownKnowledgeCheck,
} from '../domain/KnowledgeCheckErrors.js'
import type { EditableOralQuestion } from '../domain/OralDraftModel.js'
import { KnowledgeCheckDraftRepository } from './KnowledgeCheckDraftRepository.js'

export class KnowledgeCheckEditingService extends Context.Service<
  KnowledgeCheckEditingService,
  {
    readonly lockKnowledgeCheck: (
      input: KnowledgeCheckTarget,
    ) => Effect.Effect<EditableKnowledgeCheck, UnknownKnowledgeCheck | InfrastructureError>
    readonly requireOpenKnowledgeCheckDraft: (
      check: EditableKnowledgeCheck,
      expected: KnowledgeCheckDraft,
    ) => Effect.Effect<void, StaleKnowledgeCheckDraft>
    readonly requireOfferableBasis: (
      question: EditableOralQuestion,
      oralRevisionId: OralRevisionId,
    ) => Effect.Effect<void, UnavailableKnowledgeCheckBasis>
  }
>()('api/modules/learning-content/KnowledgeCheckEditingService') {
  static readonly layer = Layer.effect(
    KnowledgeCheckEditingService,
    Effect.gen(function* () {
      const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository

      const lockKnowledgeCheck = Effect.fn('KnowledgeCheckEditingService.lockKnowledgeCheck')(
        function* ({ questionId, checkId }: KnowledgeCheckTarget) {
          const check = yield* knowledgeCheckDraftRepository.lockCheck(questionId, checkId)

          if (Option.isNone(check)) {
            return yield* new UnknownKnowledgeCheck()
          }

          return check.value
        },
      )

      const requireOpenKnowledgeCheckDraft = Effect.fn(
        'KnowledgeCheckEditingService.requireOpenKnowledgeCheckDraft',
      )(function* (check: EditableKnowledgeCheck, expected: KnowledgeCheckDraft) {
        if (
          !Option.exists(
            check.draft,
            draft => draft.revisionId === expected.revisionId && draft.version === expected.version,
          )
        ) {
          return yield* new StaleKnowledgeCheckDraft()
        }
      })

      const requireOfferableBasis = Effect.fn('KnowledgeCheckEditingService.requireOfferableBasis')(
        function* (question: EditableOralQuestion, oralRevisionId: OralRevisionId) {
          if (
            !question.published ||
            question.withdrawn ||
            question.currentRevisionId !== oralRevisionId
          ) {
            return yield* new UnavailableKnowledgeCheckBasis()
          }
        },
      )

      return KnowledgeCheckEditingService.of({
        lockKnowledgeCheck,
        requireOpenKnowledgeCheckDraft,
        requireOfferableBasis,
      })
    }),
  )
}
