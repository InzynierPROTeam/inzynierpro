import { SyllabusItemPayload } from '@inzpro/api-contracts/modules/syllabi/requests'
import type {
  SyllabusListedItem,
  SyllabusProposedItem,
} from '@inzpro/api-contracts/modules/syllabi/responses'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliArticleDesignation } from '@inzpro/domain/modules/learning-content/eli-build'
import { readCitation } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  actSyllabusItem,
  byDateAmendmentMode,
  documentSyllabusItem,
  listedAmendmentMode,
  type AmendmentMode,
  type KnowledgeDepth,
  type SyllabusItemKind,
  type SyllabusReadingProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Option, Schema } from 'effect'

export type InterpretationItem = {
  key: number
  title: string
  kind: SyllabusItemKind
  citation: string
  mode: AmendmentMode
  provisions: string
  documentId: string
  paths: Array<{ pathId: QualificationPathId; depth: KnowledgeDepth | '' }>
  partialScope: string
  coveredUnits: string
  problems: ReadonlyArray<SyllabusReadingProblem>
  verified: boolean
}

let issuedKeys = 0

export const emptyItem = (): InterpretationItem => ({
  key: ++issuedKeys,
  title: '',
  kind: actSyllabusItem,
  citation: '',
  mode: byDateAmendmentMode,
  provisions: '',
  documentId: '',
  paths: [],
  partialScope: '',
  coveredUnits: '',
  problems: [],
  verified: false,
})

const lines = (text: string) =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)

const provisionPattern = /^(.+?)\s+art\.\s*(\w+)$/iu

const readProvision = (line: string) => {
  const [, citation = '', article = ''] = provisionPattern.exec(line) ?? []

  return Option.flatMap(readCitation(citation), identifier =>
    Schema.is(EliArticleDesignation)(article)
      ? Option.some({ identifier, article })
      : Option.none(),
  )
}

export const readProvisions = (text: string) => {
  const provisions = lines(text).map(readProvision)

  return provisions.length > 0 && provisions.every(Option.isSome)
    ? Option.some(provisions.map(provision => provision.value))
    : Option.none()
}

export const areCoveredUnits = (text: string) =>
  lines(text).every(Schema.is(DocumentSectionAddress))

type StoredTarget = SyllabusListedItem['target']

type TargetFields = Pick<
  InterpretationItem,
  'kind' | 'citation' | 'mode' | 'provisions' | 'documentId'
>

const targetFields = (target: StoredTarget): TargetFields => {
  const act = target.kind === actSyllabusItem ? target : undefined

  return {
    kind: target.kind,
    citation: act?.identifier ?? '',
    mode: act?.amendments.mode ?? byDateAmendmentMode,
    provisions:
      act?.amendments.mode === listedAmendmentMode
        ? act.amendments.provisions
            .map(provision => `${provision.identifier} art. ${provision.article}`)
            .join('\n')
        : '',
    documentId: target.kind === documentSyllabusItem ? target.documentId : '',
  }
}

type ItemDetails = Pick<InterpretationItem, 'title' | 'paths' | 'partialScope'>

const itemDetails = (
  item: Pick<SyllabusListedItem, 'title' | 'paths' | 'partialScope'>,
): ItemDetails => ({
  title: item.title,
  paths: item.paths.map(path => ({ pathId: path.pathId, depth: path.depth ?? '' })),
  partialScope: item.partialScope ?? '',
})

export const toItem = (listed: SyllabusListedItem): InterpretationItem => ({
  ...emptyItem(),
  ...itemDetails(listed),
  ...targetFields(listed.target),
  coveredUnits: listed.coveredUnits.join('\n'),
})

export const toProposedItem = (proposed: SyllabusProposedItem): InterpretationItem => ({
  ...emptyItem(),
  ...itemDetails(proposed),
  ...(proposed.target && targetFields(proposed.target)),
  problems: proposed.problems,
})

const targetOf = (item: InterpretationItem) => {
  if (item.kind === documentSyllabusItem) {
    return { kind: item.kind, documentId: item.documentId }
  }

  return {
    kind: item.kind,
    identifier: Option.getOrUndefined(readCitation(item.citation)),
    amendments:
      item.mode === listedAmendmentMode
        ? {
            mode: item.mode,
            provisions: Option.getOrUndefined(readProvisions(item.provisions)),
          }
        : { mode: item.mode },
  }
}

export const toItemPayload = (item: InterpretationItem) =>
  Schema.decodeUnknownSync(SyllabusItemPayload)({
    title: item.title.trim(),
    target: targetOf(item),
    paths: item.paths.map(path => ({ pathId: path.pathId, depth: path.depth || null })),
    partialScope: item.partialScope.trim() || null,
    coveredUnits: lines(item.coveredUnits),
  })
