import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  eliBuildQueued,
  listedEliAmendments,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import {
  type EliInput,
  readEliIdentifier,
} from '@inzpro/domain/modules/learning-content/eli-identifier'
import { startEliBuildOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~api/lib/transaction.js'

import type { EliAmendments } from '../domain/eli-build.model.js'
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
  request: EliAmendments | undefined,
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

        const amendments = Option.fromUndefinedOr(request).pipe(
          Option.map((value): EliAmendments => {
            if (value.mode !== listedEliAmendments) {
              return value
            }

            const unique = new Map(
              value.provisions.map(
                provision => [`${provision.identifier}:${provision.article}`, provision] as const,
              ),
            )

            const [first, ...rest] = [...unique].sort(([left], [right]) =>
              left.localeCompare(right, 'en', { numeric: true }),
            )

            return { ...value, provisions: [first![1], ...rest.map(([, provision]) => provision)] }
          }),
        )

        const existing = yield* eliBuildReader.latest(identifier, amendments)

        if (Option.isSome(existing)) {
          const progress = yield* eliBuildProgressService.read(existing.value)

          if (progress.status === eliBuildQueued) {
            return { id: progress.id }
          }

          if (progress.status === eliBuildSucceeded && Option.isNone(amendments)) {
            const edition = yield* sourceReader.edition(progress.editionId)

            if (Option.isSome(edition)) {
              const match = yield* sourceReader.matchingBaseEdition(
                edition.value.documentId,
                identifier,
                progress.report.stateDate,
                [],
              )

              if (Option.exists(match, candidate => candidate.id === progress.editionId)) {
                return { id: progress.id }
              }
            }
          }
        }

        const { id } = yield* eliBuildRepository.create(identifier, amendments)
        yield* eliBuildQueue.offer({ id }, { id }).pipe(toLearningContentWriteError)

        return { id }
      }),
    ),
  )
})
