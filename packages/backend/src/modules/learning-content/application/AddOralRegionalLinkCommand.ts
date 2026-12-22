import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { addOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import { InvalidOralStructure } from '../domain/OralDraftErrors.js'
import type { NewOralRegionalLink } from '../domain/OralDraftModel.js'
import { EditorialChangeService } from './EditorialChangeService.js'
import { OralDraftRepository } from './OralDraftRepository.js'
import { OralEditingService } from './OralEditingService.js'

export const addOralRegionalLink = Effect.fn('LearningContent.addOralRegionalLink')(function* (
  userId: UserId,
  link: NewOralRegionalLink,
) {
  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeContent(
      userId,
      contentEditPermission,
      addOralRegionalLinkOperation,
      () => link.questionId,
      Effect.gen(function* () {
        const oralEditingService = yield* OralEditingService

        const oralDraftRepository = yield* OralDraftRepository
        yield* oralEditingService.lockOralQuestion(link.questionId)
        const context = yield* oralDraftRepository.regionalLinkContext(link)

        if (Option.isNone(context) || !context.value.validSource || context.value.alreadyLinked) {
          return yield* new InvalidOralStructure()
        }

        const changedAt = yield* DateTime.now
        yield* oralDraftRepository.addRegionalLink(link, changedAt)

        yield* oralDraftRepository.recordStructureChange({
          questionId: link.questionId,
          actorId: userId,
          changedAt,
          kind: 'chamber_added',
          label: context.value.chamberName,
        })
      }),
    ),
  )
})
