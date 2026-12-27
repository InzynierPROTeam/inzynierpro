import { Option } from 'effect'
import type { SyllabusReview } from '~backend/modules/sources/public.js'
import {
  documentId,
  pathId,
  sourceDocument,
} from '~backend/modules/sources/testing/SourceSamples.js'
import {
  documentItem,
  interpretationSample,
  syllabusEditionSample,
  syllabusSeriesSample,
} from '~backend/modules/sources/testing/SyllabusSamples.js'

export const scopedDocument = {
  documentId,
  editionId: Option.none(),
  depth: Option.none(),
  partialScope: Option.none(),
  coveredUnits: [],
}

export const plannedPath = {
  pathId,
  versions: [{ base: Option.none(), sessionIds: [], documents: [scopedDocument] }],
  documents: [scopedDocument],
  addedDocumentIds: [documentId],
  droppedDocumentIds: [],
  editionChanges: [],
}

export const reviewSample: SyllabusReview = {
  edition: syllabusEditionSample,
  series: syllabusSeriesSample,
  interpretation: Option.some(interpretationSample([documentItem])),
  confirmedAt: Option.none(),
  differences: [{ change: 'added', title: documentItem.title, aspects: [] }],
  blockers: [{ blocker: 'unpublishedEdition', title: Option.some(documentItem.title) }],
  paths: [plannedPath],
  pathNames: [{ pathId, chamberName: 'IARP', name: 'Path' }],
  documents: [sourceDocument()],
}
