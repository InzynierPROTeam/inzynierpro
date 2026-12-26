import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import {
  type EliInput,
  readEliIdentifier,
} from '@inzpro/domain/modules/learning-content/eli-identifier'
import { startEliBuildOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { normalizeAmendments } from '../../domain/eli-import/EliImportRules.js'
import type { EliAmendments } from '../../domain/EliBuildModel.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { EliBuildScheduler } from '../ports/EliBuildScheduler.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EliBuildProgressReading from './EliBuildProgressReading.js'

type Input = {
  readonly actorId: UserId
  readonly identifier: EliInput
  readonly amendments: Option.Option<EliAmendments>
}

export const execute = Effect.fn('Sources.StartEliBuildCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const eliBuildReader = yield* EliBuildReader
  const eliBuildRepository = yield* EliBuildRepository
  const eliBuildScheduler = yield* EliBuildScheduler
  const referenceDocumentRepository = yield* ReferenceDocumentRepository
  const sourceReader = yield* SourceReader
  const identifier = readEliIdentifier(input.identifier)

  if (Option.isNone(identifier)) {
    return yield* new InfrastructureError({
      service: 'StartEliBuildCommand',
      cause: 'The decoded ELI input has no identifier',
    })
  }

  const amendments = Option.map(input.amendments, normalizeAmendments)

  const reusableBuild = Effect.gen(function* () {
    const latest = yield* eliBuildReader.latest(identifier.value, amendments)

    if (Option.isNone(latest)) {
      return Option.none()
    }

    const progress = yield* EliBuildProgressReading.read(latest.value)

    if (progress.status === eliBuildQueued) {
      return Option.some(progress.id)
    }

    if (progress.status !== eliBuildSucceeded || Option.isSome(amendments)) {
      return Option.none()
    }

    const edition = yield* sourceReader.edition(progress.editionId)

    if (Option.isNone(edition)) {
      return Option.none()
    }

    const match = yield* sourceReader.matchingBaseEdition(
      edition.value.documentId,
      identifier.value,
      progress.report.stateDate,
      [],
    )

    return Option.exists(match, candidate => candidate.id === progress.editionId)
      ? Option.some(progress.id)
      : Option.none()
  })

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        yield* referenceDocumentRepository.lockEliIdentifier(identifier.value)

        const existing = yield* reusableBuild

        if (Option.isSome(existing)) {
          return { id: existing.value }
        }

        const { id } = yield* eliBuildRepository.create({
          actorId: input.actorId,
          identifier: identifier.value,
          amendments,
        })

        yield* eliBuildScheduler.offer(id)

        return { id }
      }),
      ({ id: resourceId }) => ({ operation: startEliBuildOperation, resourceId }),
    ),
  )
})
