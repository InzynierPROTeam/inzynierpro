import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  actSyllabusItem,
  documentSyllabusItem,
  type SyllabusEditionId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Effect, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { FileStorage, signedReadLifetime } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { SyllabusNotFound } from '../../domain/syllabi/SyllabusErrors.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'

type Input = { readonly actorId: UserId; readonly editionId: SyllabusEditionId }

export const execute = Effect.fn('Sources.GetSyllabusEditionQuery.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const syllabusReader = yield* SyllabusReader
  const sourceReader = yield* SourceReader
  const storedFiles = yield* StoredFiles
  const fileStorage = yield* FileStorage
  const edition = yield* syllabusReader.findEdition(input.editionId)

  if (Option.isNone(edition)) {
    return yield* new SyllabusNotFound()
  }

  const series = yield* syllabusReader.findSeries(edition.value.seriesId)
  const asset = yield* storedFiles.pdf(edition.value.pdfAssetId)

  if (Option.isNone(series) || Option.isNone(asset)) {
    return yield* new SyllabusNotFound()
  }

  const url = yield* fileStorage.signedGetUrl(asset.value.storageKey, signedReadLifetime)
  const interpretation = yield* syllabusReader.latestInterpretation(input.editionId)

  const items = Option.match(interpretation, { onNone: () => [], onSome: value => value.items })

  const outcomes = yield* syllabusReader.buildOutcomes(
    items.flatMap(item => (item.target.kind === actSyllabusItem ? [item.target.buildId] : [])),
  )

  const outcomeByBuild = new Map(outcomes.map(outcome => [outcome.buildId, outcome]))

  const listed = yield* Effect.forEach(
    items,
    item =>
      Effect.gen(function* () {
        const build =
          item.target.kind === actSyllabusItem
            ? Option.fromUndefinedOr(outcomeByBuild.get(item.target.buildId))
            : Option.none()

        const documentId =
          item.target.kind === documentSyllabusItem
            ? Option.some(item.target.documentId)
            : Option.flatMap(build, outcome => outcome.documentId)

        const document = Option.isSome(documentId)
          ? yield* sourceReader.find(documentId.value)
          : Option.none()

        return { item, build, document }
      }),
    { concurrency: 'unbounded' },
  )

  return {
    edition: edition.value,
    series: series.value,
    pdf: { url, pageCount: asset.value.pageCount },
    interpretation,
    items: listed,
  }
})
