import {
  architectsGeneralChamberCode,
  engineersGeneralChamberCode,
} from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  metadataOnlyAvailability,
  originalText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  legalActsSyllabus,
  noApplicabilityProblem,
  type SyllabusKind,
  type SyllabusReadingProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { type DateTime, Option } from 'effect'
import type { DirectoryPath } from '~backend/modules/qualifications/public.js'

import type { EditionDetails } from '../SourceModel.js'
import * as IarpSyllabusParsing from './IarpSyllabusParsing.js'
import * as PiibSyllabusParsing from './PiibSyllabusParsing.js'
import type { SyllabusItemPath } from './SyllabusModel.js'
import type { PdfPage, ReadPath, ReadRow, ReadSyllabus } from './SyllabusReadingModel.js'

export const listParser = (
  chamberCode: string,
  kind: SyllabusKind,
): Option.Option<(pages: ReadonlyArray<PdfPage>) => ReadSyllabus> => {
  if (chamberCode === engineersGeneralChamberCode) {
    return Option.some(pages => PiibSyllabusParsing.parse(pages, kind))
  }

  return chamberCode === architectsGeneralChamberCode && kind === legalActsSyllabus
    ? Option.some(IarpSyllabusParsing.parse)
    : Option.none()
}

export const standardDocumentCode = (chamberCode: string, catalogueNumber: number) =>
  ReferenceDocumentCode.make(`${chamberCode}-norm-${catalogueNumber}`)

export const itemPaths = (
  paths: ReadonlyArray<ReadPath>,
  directory: ReadonlyArray<DirectoryPath>,
): ReadonlyArray<SyllabusItemPath> =>
  paths.flatMap(({ codes, depth }) =>
    directory.flatMap(path =>
      path.specialization.code === codes.specialization &&
      path.kind.code === codes.kind &&
      path.scope.code === codes.scope
        ? [{ pathId: path.id, depth }]
        : [],
    ),
  )

export const itemProblems = (
  row: ReadRow,
  paths: ReadonlyArray<SyllabusItemPath>,
  extra: ReadonlyArray<SyllabusReadingProblem>,
): ReadonlyArray<SyllabusReadingProblem> => [
  ...new Set([...row.problems, ...extra, ...(paths.length === 0 ? [noApplicabilityProblem] : [])]),
]

const standardsPublisherUrl = 'https://www.pkn.pl/'

export const standardEdition = (designation: string, stateDate: DateTime.Utc): EditionDetails => ({
  label: designation,
  textKind: originalText,
  effectiveFrom: stateDate,
  externalUrl: standardsPublisherUrl,
  pdfAssetId: Option.none(),
  availability: metadataOnlyAvailability,
  downloadable: false,
  baseText: Option.none(),
  amendingProvisions: [],
  stateDate: Option.none(),
})
