import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type {
  KnowledgeCheckDraftContent,
  KnowledgeCheckDraftRef,
} from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import type { UnavailableKnowledgeCheckBasis } from '../../domain/LearningContentErrors.js'
import { requireStoredImages } from '../DraftContent.js'
import {
  type ContentImageNotFound,
  OralQuestionNotFound,
} from '../LearningContentApplicationErrors.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'

export class KnowledgeCheckDrafts extends Context.Service<
  KnowledgeCheckDrafts,
  {
    readonly create: (
      actorId: UserId,
      questionId: OralQuestionId,
      content: KnowledgeCheckDraftContent,
      origin: QuestionOrigin,
    ) => Effect.Effect<
      KnowledgeCheckDraftRef & { readonly oralRevisionId: OralRevisionId },
      | InfrastructureError
      | OralQuestionNotFound
      | ContentImageNotFound
      | UnavailableKnowledgeCheckBasis
    >
  }
>()('backend/learning-content/KnowledgeCheckDrafts') {
  static readonly layer = Layer.effect(
    KnowledgeCheckDrafts,
    Effect.gen(function* () {
      const knowledgeCheckRepository = yield* KnowledgeCheckRepository
      const oralQuestionRepository = yield* OralQuestionRepository
      const storedFiles = yield* StoredFiles

      return KnowledgeCheckDrafts.of({
        create: Effect.fn('LearningContent.KnowledgeCheckDrafts.create')(
          function* (actorId, questionId, content, origin) {
            const found = yield* oralQuestionRepository.lockQuestion(questionId)

            if (Option.isNone(found)) {
              return yield* new OralQuestionNotFound()
            }

            const oralRevisionId = found.value.currentRevisionId

            yield* KnowledgeCheckDecider.decide(
              Option.none(),
              KnowledgeCheckCommand.Create({ basis: found.value, oralRevisionId }),
            )
            yield* requireStoredImages(storedFiles, [content.explanation])

            const draft = yield* knowledgeCheckRepository.createCheck({
              questionId,
              oralRevisionId,
              authorId: actorId,
              content,
              origin,
            })

            return { ...draft, oralRevisionId }
          },
        ),
      })
    }),
  )
}
