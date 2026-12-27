import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { createSyllabusEditionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import {
  SyllabusConflict,
  SyllabusNotFound,
  SyllabusRefused,
} from '../../domain/syllabi/SyllabusErrors.js'
import type { SyllabusEditionDetails } from '../../domain/syllabi/SyllabusModel.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'

type Input = { readonly actorId: UserId; readonly edition: SyllabusEditionDetails }

export const execute = Effect.fn('Sources.CreateSyllabusEditionCommand.execute')(function* ({
  actorId,
  edition,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const qualificationDirectory = yield* QualificationDirectory
  const storedFiles = yield* StoredFiles
  const syllabusReader = yield* SyllabusReader
  const syllabusRepository = yield* SyllabusRepository

  return yield* transaction.run(
    staffChanges.perform(
      actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const series = yield* syllabusReader.findSeries(edition.seriesId)

        if (Option.isNone(series)) {
          return yield* new SyllabusNotFound()
        }

        const sessions = yield* qualificationDirectory.sessions

        const chamberSessions = new Set(
          sessions
            .filter(session => session.generalChamberId === series.value.generalChamberId)
            .map(session => session.id),
        )

        if (edition.sessionIds.some(id => !chamberSessions.has(id))) {
          return yield* new SyllabusRefused({ reason: 'unknownSession' })
        }

        if (Option.isNone(yield* storedFiles.pdf(edition.pdfAssetId))) {
          return yield* new SyllabusRefused({ reason: 'missingFile' })
        }

        const previousEditionId = yield* syllabusReader.latestEditionUntil(
          edition.seriesId,
          edition.publishedOn,
        )

        const created = yield* syllabusRepository.createEdition({ ...edition, previousEditionId })

        if (Option.isNone(created)) {
          return yield* new SyllabusConflict()
        }

        return created.value
      }),
      ({ id: resourceId }) => ({ operation: createSyllabusEditionOperation, resourceId }),
    ),
  )
})
