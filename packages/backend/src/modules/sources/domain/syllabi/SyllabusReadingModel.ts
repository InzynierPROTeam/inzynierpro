import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import type {
  KnowledgeDepth,
  SyllabusReadingProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { Option } from 'effect'

import type { SyllabusPathCodes } from './SyllabusMappingPolicy.js'
import type { SyllabusAmendments } from './SyllabusModel.js'

export type PdfText = {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly text: string
}

export type PdfPage = { readonly width: number; readonly texts: ReadonlyArray<PdfText> }

export type ReadReference =
  | {
      readonly kind: 'act'
      readonly identifier: EliIdentifier
      readonly amendments: SyllabusAmendments
    }
  | {
      readonly kind: 'standard'
      readonly catalogueNumber: number
      readonly designation: string
    }
  | { readonly kind: 'unread' }

export type ReadPath = {
  readonly codes: SyllabusPathCodes
  readonly depth: Option.Option<KnowledgeDepth>
}

export type ReadRow = {
  readonly title: string
  readonly reference: ReadReference
  readonly paths: ReadonlyArray<ReadPath>
  readonly partialScope: Option.Option<string>
  readonly problems: ReadonlyArray<SyllabusReadingProblem>
}

export type ReadSyllabus = {
  readonly stateDate: Option.Option<string>
  readonly rows: ReadonlyArray<ReadRow>
}
