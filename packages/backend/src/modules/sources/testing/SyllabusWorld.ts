import { InterpretationVersion } from '@inzpro/domain/modules/learning-content/syllabus'
import { Effect, Option } from 'effect'

import { SyllabusRepository } from '../application/ports/SyllabusRepository.js'
import type {
  SyllabusEdition,
  SyllabusItem,
  SyllabusSeries,
} from '../domain/syllabi/SyllabusModel.js'
import { day } from './SourceSamples.js'
import * as SourceWorld from './SourceWorld.js'
import * as Statements from './SyllabusFixtureStatements.js'
import { actItem, documentItem } from './SyllabusSamples.js'

export const storedEdition = Effect.fnUntraced(function* (last: number) {
  const syllabusRepository = yield* SyllabusRepository
  const generalChamberId = yield* Statements.insertChamber(last)
  const details = { generalChamberId, kind: 'legal_acts', name: 'List' } as const
  const { id: seriesId } = Option.getOrThrow(yield* syllabusRepository.createSeries(details))
  const series: SyllabusSeries = { ...details, id: seriesId }

  const draft = {
    seriesId,
    number: `${last}`,
    publishedOn: day('2026-01-10'),
    stateDate: day('2026-01-01'),
    pdfAssetId: yield* SourceWorld.storedPdf(last),
    sessionIds: [yield* Statements.insertSession(generalChamberId)],
    previousEditionId: Option.none(),
  }

  const { id } = Option.getOrThrow(yield* syllabusRepository.createEdition(draft))
  const edition: SyllabusEdition = { ...draft, id }

  return { series, edition }
})

export const storedAuthor = Statements.insertAuthor

export const storedItems = Effect.gen(function* () {
  const pathId = yield* Statements.findAnyPath

  const paths = [{ pathId, depth: Option.some('general' as const) }]

  const items: ReadonlyArray<SyllabusItem> = [
    { ...actItem, paths, coveredUnits: [] },
    { ...documentItem, paths: [], partialScope: Option.some('Chapter I') },
  ]

  return items
})

export const version = (value: number) => InterpretationVersion.make(value)

export const storedBuild = Statements.insertBuild
