import { contentPublishPermission } from '@inzpro/domain/common/permission'
import {
  type GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveGuidelinesOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { RichContent } from '@inzpro/rich-content/rich-content'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { GuidelinesChanged } from '../EditorialWorkApplicationErrors.js'
import { GuidelinesReader } from '../ports/GuidelinesReader.js'
import { GuidelinesRepository } from '../ports/GuidelinesRepository.js'

type Input = {
  readonly kind: GuidelinesKind
  readonly actorId: UserId
  readonly baseNumber: GuidelinesVersionNumber | null
  readonly content: RichContent
  readonly changeNote: string
}

export const execute = Effect.fn('EditorialWork.SaveGuidelinesCommand.execute')(function* ({
  actorId,
  kind,
  baseNumber,
  content,
  changeNote,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const guidelinesRepository = yield* GuidelinesRepository
  const guidelinesReader = yield* GuidelinesReader

  const save = Effect.gen(function* () {
    const latest = yield* guidelinesRepository.latestNumber(kind)

    if (Option.getOrNull(latest) !== baseNumber) {
      return yield* new GuidelinesChanged()
    }

    const number = GuidelinesVersionNumber.make((baseNumber ?? 0) + 1)

    const id = yield* guidelinesRepository.add({
      kind,
      number,
      content,
      changeNote,
      authorId: actorId,
    })

    const saved = yield* guidelinesReader.find({ kind, number })

    if (Option.isNone(saved)) {
      return yield* new InfrastructureError({ service: 'GuidelinesReader', cause: number })
    }

    return { id, version: saved.value }
  })

  const { version } = yield* transaction.run(
    staffChanges.perform(actorId, contentPublishPermission, save, ({ id }) => ({
      operation: saveGuidelinesOperation,
      resourceId: id,
    })),
  )

  return version
})
