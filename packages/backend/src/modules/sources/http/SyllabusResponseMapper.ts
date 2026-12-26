import type {
  ScopedPath,
  SyllabusBuildStatus,
  SyllabusEdition as SyllabusEditionResponse,
  SyllabusEditionDetails as SyllabusEditionDetailsResponse,
  SyllabusListedItem,
  SyllabusOptions,
  SyllabusProposedItem,
  SyllabusReading,
} from '@inzpro/api-contracts/modules/syllabi/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { actSyllabusItem } from '@inzpro/domain/modules/learning-content/syllabus'
import { type Effect, Option } from 'effect'

import type { BuildOutcome } from '../application/ports/SyllabusReader.js'
import type * as GetScopedPathQuery from '../application/syllabi/GetScopedPathQuery.js'
import type * as GetSyllabusEditionQuery from '../application/syllabi/GetSyllabusEditionQuery.js'
import type * as GetSyllabusOptionsQuery from '../application/syllabi/GetSyllabusOptionsQuery.js'
import type * as LookupCitationQuery from '../application/syllabi/LookupCitationQuery.js'
import type * as ReadSyllabusEditionCommand from '../application/syllabi/ReadSyllabusEditionCommand.js'
import type { SourceDocument } from '../domain/SourceModel.js'
import type { SyllabusEdition } from '../domain/syllabi/SyllabusModel.js'

export const toEditionResponse = (edition: SyllabusEdition): SyllabusEditionResponse => ({
  id: edition.id,
  seriesId: edition.seriesId,
  number: edition.number,
  publishedOn: dateTimeUtcToUtcIsoDateTime(edition.publishedOn),
  stateDate: dateTimeUtcToUtcIsoDateTime(edition.stateDate),
  previousEditionId: Option.getOrNull(edition.previousEditionId),
  sessionIds: edition.sessionIds,
})

export const toOptionsResponse = (
  options: Effect.Success<ReturnType<typeof GetSyllabusOptionsQuery.execute>>,
): SyllabusOptions => ({
  ...options,
  sessions: options.sessions.map(session => ({
    ...session,
    writtenAt: dateTimeUtcToUtcIsoDateTime(session.writtenAt),
  })),
})

export const toScopedPathResponse = (
  scoped: Effect.Success<ReturnType<typeof GetScopedPathQuery.execute>>,
): ScopedPath => ({
  documents: scoped.documents,
  versions: scoped.versions.map(version => ({
    ...version,
    documents: version.documents.map(document => ({
      documentId: document.documentId,
      depth: Option.getOrNull(document.depth),
      partialScope: Option.getOrNull(document.partialScope),
    })),
  })),
})

const toDocumentResponse = (document: SourceDocument) => ({
  id: document.id,
  abbreviation: document.abbreviation,
  title: document.title,
})

const toBuildStatus = (build: BuildOutcome): SyllabusBuildStatus => {
  if (build.failed) {
    return 'failed'
  }

  return Option.isSome(build.editionId) ? 'built' : 'queued'
}

type Details = Effect.Success<ReturnType<typeof GetSyllabusEditionQuery.execute>>

const toItemResponse = ({
  item,
  document,
  build,
}: Details['items'][number]): SyllabusListedItem => {
  const { target } = item

  return {
    title: item.title,
    target:
      target.kind === actSyllabusItem
        ? { kind: target.kind, identifier: target.identifier, amendments: target.amendments }
        : target,
    paths: item.paths.map(path => ({ pathId: path.pathId, depth: Option.getOrNull(path.depth) })),
    partialScope: Option.getOrNull(item.partialScope),
    coveredUnits: item.coveredUnits,
    document: Option.getOrNull(Option.map(document, toDocumentResponse)),
    build: Option.getOrNull(
      Option.map(build, outcome => ({
        status: toBuildStatus(outcome),
        editionId: Option.getOrNull(outcome.editionId),
      })),
    ),
  }
}

export const toDetailsResponse = (details: Details): SyllabusEditionDetailsResponse => ({
  edition: toEditionResponse(details.edition),
  series: details.series,
  pdf: details.pdf,
  interpretation: Option.getOrNull(
    Option.map(details.interpretation, interpretation => ({
      id: interpretation.id,
      version: interpretation.version,
      items: details.items.map(toItemResponse),
    })),
  ),
})

export const toCitationResponse = (
  citation: Effect.Success<ReturnType<typeof LookupCitationQuery.execute>>,
) => ({
  identifier: citation.identifier,
  title: citation.title,
  document: Option.getOrNull(Option.map(citation.document, toDocumentResponse)),
})

type Reading = Effect.Success<ReturnType<typeof ReadSyllabusEditionCommand.execute>>

const toProposedResponse = (item: Reading['items'][number]): SyllabusProposedItem => ({
  title: item.title,
  target: Option.getOrNull(item.target),
  document: Option.getOrNull(Option.map(item.document, toDocumentResponse)),
  paths: item.paths.map(path => ({ pathId: path.pathId, depth: Option.getOrNull(path.depth) })),
  partialScope: Option.getOrNull(item.partialScope),
  problems: item.problems,
})

export const toReadingResponse = (reading: Reading): SyllabusReading => ({
  stateDate: Option.getOrNull(Option.map(reading.stateDate, dateTimeUtcToUtcIsoDateTime)),
  items: reading.items.map(toProposedResponse),
})
