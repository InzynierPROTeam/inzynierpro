import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  InterpretationVersion,
  SyllabusEditionId,
  SyllabusInterpretationId,
  SyllabusSeriesId,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { Option } from 'effect'

import type {
  RequestedSyllabusItem,
  SyllabusEdition,
  SyllabusInterpretation,
  SyllabusItem,
  SyllabusSeries,
} from '../domain/syllabi/SyllabusModel.js'
import { actId } from './EliSamples.js'
import { buildId, day, documentId, pathId, pdfAssetId } from './SourceSamples.js'

export const chamberId = GeneralChamberId.make('0198a000-0000-7000-8000-000000000060')

export const sessionId = ExamSessionId.make('0198a000-0000-7000-8000-000000000061')

export const seriesId = SyllabusSeriesId.make('0198a000-0000-7000-8000-000000000062')

export const syllabusEditionId = SyllabusEditionId.make('0198a000-0000-7000-8000-000000000063')

export const interpretationId = SyllabusInterpretationId.make(
  '0198a000-0000-7000-8000-000000000064',
)

export const syllabusSeriesSample: SyllabusSeries = {
  id: seriesId,
  generalChamberId: chamberId,
  kind: 'legal_acts',
  name: 'List',
}

export const syllabusEditionSample: SyllabusEdition = {
  id: syllabusEditionId,
  seriesId,
  number: '1/2026',
  publishedOn: day('2026-01-10'),
  stateDate: day('2026-01-01'),
  pdfAssetId,
  sessionIds: [sessionId],
  previousEditionId: Option.none(),
}

const itemDetails = {
  paths: [{ pathId, depth: Option.none() }],
  partialScope: Option.none(),
  coveredUnits: [],
}

const actTarget = {
  kind: 'act',
  identifier: EliIdentifier.make(actId),
  amendments: { mode: 'by_date' },
} as const

export const requestedAct: RequestedSyllabusItem = {
  ...itemDetails,
  title: 'Act',
  target: actTarget,
}

export const requestedDocument: RequestedSyllabusItem = {
  ...itemDetails,
  title: 'Standard',
  target: { kind: 'document', documentId },
}

export const actItem: SyllabusItem = {
  ...itemDetails,
  title: 'Act',
  target: { ...actTarget, buildId },
}

export const documentItem: SyllabusItem = {
  ...itemDetails,
  title: 'Standard',
  target: { kind: 'document', documentId },
}

export const interpretationSample = (
  items: ReadonlyArray<SyllabusItem>,
): SyllabusInterpretation => ({
  id: interpretationId,
  version: InterpretationVersion.make(1),
  savedAt: day('2026-01-11'),
  items,
})
