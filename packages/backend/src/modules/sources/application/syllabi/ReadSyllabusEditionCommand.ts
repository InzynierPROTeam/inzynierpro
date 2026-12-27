import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { standardDocument } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  actSyllabusItem,
  documentSyllabusItem,
  type SyllabusEditionId,
  type SyllabusReadingProblem,
  uncheckedCitationProblem,
  unknownCitationProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { readSyllabusEditionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect, Option } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type { DocumentDetails, SourceDocument } from '../../domain/SourceModel.js'
import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import type { RequestedSyllabusTarget } from '../../domain/syllabi/SyllabusModel.js'
import * as SyllabusProposalRules from '../../domain/syllabi/SyllabusProposalRules.js'
import type { ReadRow } from '../../domain/syllabi/SyllabusReadingModel.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliClient } from '../ports/EliClient.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import { SyllabusPdfReader } from '../ports/SyllabusPdfReader.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import { SyllabusRepository } from '../ports/SyllabusRepository.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: SyllabusEditionId
  readonly openReview: (editionId: SyllabusEditionId) => Effect.Effect<void, InfrastructureError>
}

const citationChecks = 4

const listOf = Effect.fnUntraced(function* (editionId: SyllabusEditionId) {
  const syllabusReader = yield* SyllabusReader
  const qualificationDirectory = yield* QualificationDirectory
  const storedFiles = yield* StoredFiles
  const edition = yield* syllabusReader.findEdition(editionId)

  if (Option.isNone(edition)) {
    return yield* new SyllabusNotFound()
  }

  const series = yield* syllabusReader.findSeries(edition.value.seriesId)
  const asset = yield* storedFiles.pdf(edition.value.pdfAssetId)

  if (Option.isNone(series) || Option.isNone(asset)) {
    return yield* new SyllabusNotFound()
  }

  const chamber = (yield* qualificationDirectory.chambers).find(
    candidate => candidate.id === series.value.generalChamberId,
  )

  const parser = SyllabusProposalRules.listParser(chamber?.code ?? '', series.value.kind)

  if (chamber === undefined || Option.isNone(parser)) {
    return yield* new SyllabusRefused({ reason: 'unsupportedFormat' })
  }

  return {
    chamber,
    parse: parser.value,
    stateDate: edition.value.stateDate,
    storageKey: asset.value.storageKey,
  }
})

const citationProblems = Effect.fnUntraced(function* (rows: ReadonlyArray<ReadRow>) {
  const eliClient = yield* EliClient

  const identifiers = new Set(
    rows.flatMap(row => (row.reference.kind === actSyllabusItem ? [row.reference.identifier] : [])),
  )

  const checked = yield* Effect.forEach(
    [...identifiers],
    identifier =>
      eliClient.publication(identifier).pipe(
        Effect.as(Option.none<SyllabusReadingProblem>()),
        Effect.catchTags({
          EliUnavailable: () => Effect.succeedSome(uncheckedCitationProblem),
          InfrastructureError: () => Effect.succeedSome(unknownCitationProblem),
        }),
        Effect.map(problem => [identifier, problem] as const),
      ),
    { concurrency: citationChecks },
  )

  return new Map<EliIdentifier, Option.Option<SyllabusReadingProblem>>(checked)
})

const publishStandard = Effect.fnUntraced(function* (
  document: SourceDocument,
  stateDate: DateTime.Utc,
) {
  const editionRepository = yield* EditionRepository

  const { id } = yield* editionRepository.create({
    ...SyllabusProposalRules.standardEdition(document.abbreviation, stateDate),
    documentId: document.id,
  })

  yield* editionRepository.publish(id)
  yield* editionRepository.makeCurrent(document.id, id)

  return { ...document, currentEditionId: Option.some(id) }
})

const standardDocuments = Effect.fnUntraced(function* (
  chamberCode: string,
  stateDate: DateTime.Utc,
  rows: ReadonlyArray<ReadRow>,
) {
  const sourceReader = yield* SourceReader
  const referenceDocumentRepository = yield* ReferenceDocumentRepository

  return yield* Effect.forEach(rows, row =>
    Effect.gen(function* () {
      const { reference } = row

      if (reference.kind !== standardDocument) {
        return Option.none()
      }

      const code = SyllabusProposalRules.standardDocumentCode(
        chamberCode,
        reference.catalogueNumber,
      )

      const existing = yield* sourceReader.byCode(code)

      if (Option.isSome(existing)) {
        return Option.isSome(existing.value.currentEditionId)
          ? existing
          : Option.some(yield* publishStandard(existing.value, stateDate))
      }

      const details: DocumentDetails = {
        kind: standardDocument,
        code,
        abbreviation: reference.designation,
        title: row.title === '' ? reference.designation : row.title,
        description: Option.none(),
        eliIdentifier: Option.none(),
      }

      const { id } = yield* referenceDocumentRepository.create(details)

      return Option.some(
        yield* publishStandard({ ...details, id, currentEditionId: Option.none() }, stateDate),
      )
    }),
  )
})

export const execute = Effect.fn('Sources.ReadSyllabusEditionCommand.execute')(function* (
  input: Input,
) {
  const staffAccess = yield* StaffAccess
  const staffChanges = yield* StaffChanges
  const transaction = yield* Transaction
  const fileStorage = yield* FileStorage
  const syllabusPdfReader = yield* SyllabusPdfReader
  const syllabusRepository = yield* SyllabusRepository
  const qualificationDirectory = yield* QualificationDirectory

  yield* staffAccess.require(input.actorId, sourcesManagePermission)

  const list = yield* listOf(input.editionId)
  const pages = yield* syllabusPdfReader.pages(yield* fileStorage.read(list.storageKey))
  const read = list.parse(pages)
  const citations = yield* citationProblems(read.rows)

  const directory = (yield* qualificationDirectory.paths).filter(
    path => path.generalChamberId === list.chamber.id,
  )

  const items = yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      sourcesManagePermission,
      Effect.gen(function* () {
        const documents = yield* standardDocuments(list.chamber.code, list.stateDate, read.rows)

        const items = read.rows.map((row, index) => {
          const { reference } = row
          const document = documents[index] ?? Option.none()
          const paths = SyllabusProposalRules.itemPaths(row.paths, directory)

          const target = ((): Option.Option<RequestedSyllabusTarget> => {
            if (reference.kind === actSyllabusItem) {
              return Option.some({
                kind: actSyllabusItem,
                identifier: reference.identifier,
                amendments: reference.amendments,
              })
            }

            return Option.map(document, ({ id }) => ({
              kind: documentSyllabusItem,
              documentId: id,
            }))
          })()

          return {
            title: row.title,
            target,
            document,
            paths,
            partialScope: row.partialScope,
            problems: SyllabusProposalRules.itemProblems(
              row,
              paths,
              reference.kind === actSyllabusItem
                ? Option.toArray(citations.get(reference.identifier) ?? Option.none())
                : [],
            ),
          }
        })

        yield* syllabusRepository.recordReading(
          input.editionId,
          items.filter(item => item.problems.length > 0).length,
        )
        yield* input.openReview(input.editionId)

        return items
      }),
      () => ({ operation: readSyllabusEditionOperation, resourceId: input.editionId }),
    ),
  )

  return {
    stateDate: Option.flatMap(read.stateDate, DateTime.make),
    items,
  }
})
