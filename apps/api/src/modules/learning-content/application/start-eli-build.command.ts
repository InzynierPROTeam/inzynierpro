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
import { Transaction } from '~api/lib/transaction.js'

import { EditorialChangeService } from './editorial-change.service.js'
import { EliBuildProgressService } from './eli-build-progress.service.js'
import { EliBuildQueue } from './eli-build.queue.js'
import { EliBuildReader } from './eli-build.reader.js'
import { EliBuildRepository } from './eli-build.repository.js'
import { toLearningContentWriteError } from './errors.js'
import { SourceReader } from './source.reader.js'
import { SourceRepository } from './source.repository.js'

export const startEliBuild = Effect.fn('LearningContent.startEliBuild')(function* (
  userId: UserId,
  input: EliInput,
) {
  const sourceReader = yield* SourceReader
  const sourceRepository = yield* SourceRepository
  const eliBuildQueue = yield* EliBuildQueue
  const eliBuildRepository = yield* EliBuildRepository
  const eliBuildReader = yield* EliBuildReader
  const eliBuildProgressService = yield* EliBuildProgressService

  const transaction = yield* Transaction
  const editorialChangeService = yield* EditorialChangeService

  return yield* transaction.run(
    editorialChangeService.changeSource(
      userId,
      ({ id: resourceId }) => ({ operation: startEliBuildOperation, resourceId }),
      Effect.gen(function* () {
        const identifier = Option.getOrThrow(readEliIdentifier(input))
        yield* sourceRepository.lockEliIdentifier(identifier)
        const existing = yield* eliBuildReader.latest(identifier)

        if (Option.isSome(existing)) {
          const progress = yield* eliBuildProgressService.read(existing.value)

          if (progress.status === eliBuildQueued) {
            return { id: progress.id }
          }

          if (progress.status === eliBuildSucceeded) {
            const edition = yield* sourceReader.edition(progress.editionId)

            if (Option.isSome(edition)) {
              const match = yield* sourceReader.matchingBaseEdition(
                edition.value.documentId,
                identifier,
                progress.report.stateDate,
              )

              if (Option.exists(match, candidate => candidate.id === progress.editionId)) {
                return { id: progress.id }
              }
            }
          }
        }

        const { id } = yield* eliBuildRepository.create(identifier)
        yield* eliBuildQueue.offer({ id }, { id }).pipe(toLearningContentWriteError)

        return { id }
      }),
    ),
  )
})
