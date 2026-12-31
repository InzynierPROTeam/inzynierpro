import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { chamberAddedStructureChange } from '@inzpro/domain/modules/learning-content/oral-question'
import { recollectionRegionalSource } from '@inzpro/domain/modules/learning-content/regional-question-link'
import { addOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { Context, Layer } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import type { StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { InvalidOralStructure } from '../../domain/LearningContentErrors.js'
import type { NewOralRegionalLink } from '../../domain/QuestionDraft.js'
import { OralQuestionNotFound } from '../LearningContentApplicationErrors.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'

type Input = {
  readonly actorId: UserId
  readonly link: NewOralRegionalLink
}

export class RegionalLinks extends Context.Service<
  RegionalLinks,
  {
    readonly add: (
      input: Input,
    ) => Effect.Effect<
      void,
      InfrastructureError | StaffPermissionMissing | OralQuestionNotFound | InvalidOralStructure
    >
  }
>()('backend/learning-content/RegionalLinks') {
  static readonly layer = Layer.effect(
    RegionalLinks,
    Effect.gen(function* () {
      const oralQuestionRepository = yield* OralQuestionRepository
      const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
      const staffChanges = yield* StaffChanges

      return RegionalLinks.of({
        add: Effect.fn('LearningContent.RegionalLinks.add')(function* (input: Input) {
          return yield* staffChanges.perform(
            input.actorId,
            contentEditPermission,
            Effect.gen(function* () {
              if (
                Option.isNone(yield* oralQuestionRepository.lockQuestion(input.link.questionId))
              ) {
                return yield* new OralQuestionNotFound()
              }

              if (
                Option.isSome(input.link.recalledSetId) &&
                Option.getOrNull(input.link.sourceKind) !== recollectionRegionalSource
              ) {
                return yield* new InvalidOralStructure()
              }

              const context = yield* oralQuestionStructureRepository.regionalLinkContext(input.link)

              if (
                Option.isNone(context) ||
                !context.value.validSource ||
                context.value.alreadyLinked
              ) {
                return yield* new InvalidOralStructure()
              }

              yield* oralQuestionStructureRepository.addRegionalLink(input.link)
              yield* oralQuestionStructureRepository.addStructureChange({
                questionId: input.link.questionId,
                actorId: input.actorId,
                changedAt: yield* DateTime.now,
                kind: chamberAddedStructureChange,
                label: context.value.chamberName,
              })
            }),
            () => ({ operation: addOralRegionalLinkOperation, resourceId: input.link.questionId }),
          )
        }),
      })
    }),
  )
}
