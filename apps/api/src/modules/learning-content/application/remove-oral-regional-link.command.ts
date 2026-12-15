import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type {
  OralQuestionId,
  OralRegionalLinkId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { removeOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import { EditorialChangeService } from './editorial-change.service.js'
import { OralDraftRepository } from './oral-draft.repository.js'
import { OralEditingService } from './oral-editing.service.js'

export const removeOralRegionalLink = Effect.fn('LearningContent.removeOralRegionalLink')(
  function* (userId: UserId, questionId: OralQuestionId, linkId: OralRegionalLinkId) {
    const transaction = yield* Transaction
    const editorialChangeService = yield* EditorialChangeService

    return yield* transaction.run(
      editorialChangeService.changeContent(
        userId,
        contentEditPermission,
        removeOralRegionalLinkOperation,
        () => questionId,
        Effect.gen(function* () {
          const oralEditingService = yield* OralEditingService

          const oralDraftRepository = yield* OralDraftRepository
          yield* oralEditingService.lockOralQuestion(questionId)
          const chamber = yield* oralDraftRepository.removeRegionalLink(questionId, linkId)

          if (Option.isSome(chamber)) {
            yield* oralDraftRepository.recordStructureChange({
              questionId,
              actorId: userId,
              changedAt: yield* DateTime.now,
              kind: 'chamber_removed',
              label: chamber.value,
            })
          }
        }),
      ),
    )
  },
)
