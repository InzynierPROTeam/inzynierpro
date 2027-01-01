import { documentOralCategory } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OralSubcategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ManagedOralCategory, OralCategoryDetails } from '../../domain/ManagedOralCategory.js'
import { OralCategoryNotFound } from '../LearningContentApplicationErrors.js'
import { QuestionDocumentNotFound } from '../LearningContentApplicationErrors.js'
import { OralCategoryReader } from '../ports/OralCategoryReader.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'

export class OralCategoryTree extends Context.Service<
  OralCategoryTree,
  {
    readonly categories: Effect.Effect<ReadonlyArray<ManagedOralCategory>, InfrastructureError>
    readonly topic: (
      details: OralCategoryDetails,
    ) => Effect.Effect<{ readonly id: OralQuestionCategoryId }, InfrastructureError>
    readonly assign: (
      categoryId: OralQuestionCategoryId,
      pathIds: ReadonlyArray<QualificationPathId>,
    ) => Effect.Effect<void, InfrastructureError | OralCategoryNotFound>
    readonly child: (
      categoryId: OralQuestionCategoryId,
      name: string,
    ) => Effect.Effect<
      { readonly id: OralSubcategoryId },
      InfrastructureError | OralCategoryNotFound
    >
    readonly documentRoot: (
      documentId: ReferenceDocumentId,
      name: string,
    ) => Effect.Effect<
      { readonly id: OralQuestionCategoryId },
      InfrastructureError | QuestionDocumentNotFound
    >
  }
>()('backend/learning-content/OralCategoryTree') {
  static readonly layer = Layer.effect(
    OralCategoryTree,
    Effect.gen(function* () {
      const oralCategoryRepository = yield* OralCategoryRepository
      const referenceDocuments = yield* ReferenceDocuments
      const oralCategoryReader = yield* OralCategoryReader

      return OralCategoryTree.of({
        categories: oralCategoryReader.categories.pipe(
          Effect.withSpan('LearningContent.OralCategoryTree.categories'),
        ),
        topic: Effect.fn('LearningContent.OralCategoryTree.topic')(details =>
          oralCategoryRepository.create(details),
        ),
        assign: Effect.fn('LearningContent.OralCategoryTree.assign')(
          function* (categoryId, pathIds) {
            if (!(yield* oralCategoryRepository.lock(categoryId))) {
              return yield* new OralCategoryNotFound()
            }

            for (const pathId of pathIds.toSorted()) {
              yield* oralCategoryRepository.lockPath(pathId)
              yield* oralCategoryRepository.assign(pathId, categoryId)
            }
          },
        ),
        child: Effect.fn('LearningContent.OralCategoryTree.child')(function* (categoryId, name) {
          if (!(yield* oralCategoryRepository.lock(categoryId))) {
            return yield* new OralCategoryNotFound()
          }

          return yield* oralCategoryRepository.appendChild(categoryId, name)
        }),
        documentRoot: Effect.fn('LearningContent.OralCategoryTree.documentRoot')(
          function* (documentId, name) {
            if (!(yield* referenceDocuments.exist([documentId]))) {
              return yield* new QuestionDocumentNotFound()
            }

            return yield* oralCategoryRepository.documentRoot(
              documentOralCategory,
              documentId,
              name,
            )
          },
        ),
      })
    }),
  )
}
