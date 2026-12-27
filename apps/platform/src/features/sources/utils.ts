import type {
  PathScopeResponse,
  QuestionReference,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  type DocumentPageCount,
  DocumentPageNumber,
  type EditionTextKind,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { documentSectionLabel } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentKind } from '@inzpro/domain/modules/learning-content/reference-document'
import type { KnowledgeDepth } from '@inzpro/domain/modules/learning-content/syllabus'
import { getRouteApi } from '@tanstack/react-router'

export const referenceDocumentRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/zrodla/$code',
)

const documentKindLabels = {
  statute: { singular: 'Ustawa', plural: 'Ustawy' },
  regulation: { singular: 'Rozporządzenie', plural: 'Rozporządzenia' },
  standard: { singular: 'Norma', plural: 'Normy' },
  code: { singular: 'Kodeks', plural: 'Kodeksy' },
  manual: { singular: 'Podręcznik', plural: 'Podręczniki' },
  guideline: { singular: 'Wytyczne', plural: 'Wytyczne' },
} satisfies Record<ReferenceDocumentKind, { singular: string; plural: string }>

export const documentKindLabel = (kind: ReferenceDocumentKind) => documentKindLabels[kind].singular

export const documentKindGroupLabel = (kind: ReferenceDocumentKind) =>
  documentKindLabels[kind].plural

const textKindLabels = {
  official_consolidated: 'Tekst jednolity (urzędowy)',
  editorial_consolidation: 'Tekst ujednolicony redakcyjnie (nieurzędowy)',
  original: 'Tekst pierwotny',
} satisfies Record<EditionTextKind, string>

export const textKindLabel = (textKind: EditionTextKind) => textKindLabels[textKind]

type ListStatus = NonNullable<PathScopeResponse['acts']>

export const actsStatusMessage = ({ listLabel, isCurrent }: ListStatus) =>
  isCurrent
    ? {
        title: 'Wykaz aktów prawnych jest aktualny na Twoją sesję',
        description: `Materiał według wykazu „${listLabel}”.`,
      }
    : {
        title: 'Wykaz aktów prawnych na Twoją sesję nie został jeszcze opublikowany',
        description: `Na razie uczysz się z wykazu „${listLabel}”.`,
      }

export const standardsStatusMessage = ({ listLabel, isCurrent }: ListStatus) =>
  isCurrent
    ? `Normy: aktualne na Twoją sesję („${listLabel}”).`
    : `Normy: wykaz na Twoją sesję nie został jeszcze opublikowany – według „${listLabel}”.`

const knowledgeDepthLabels = {
  detailed: 'Znajomość szczegółowa',
  general: 'Znajomość ogólna',
} satisfies Record<KnowledgeDepth, string>

export const knowledgeDepthLabel = (depth: KnowledgeDepth) => knowledgeDepthLabels[depth]

export const viewerPageNumber = (
  requested: DocumentPageNumber | undefined,
  pageCount: DocumentPageCount | null,
): DocumentPageNumber =>
  DocumentPageNumber.make(
    pageCount === null ? (requested ?? 1) : Math.min(requested ?? 1, pageCount),
  )

export const questionReferenceLabel = ({ document, address, page }: QuestionReference) => {
  if (address !== null) {
    return `${document.abbreviation} ${documentSectionLabel(address)}`
  }

  return page === null ? document.abbreviation : `${document.abbreviation} s. ${page}`
}

export const questionReferenceSearch = ({
  address,
  page,
  historicalEditionId,
}: QuestionReference) => {
  const edition = historicalEditionId ? { wydanie: historicalEditionId } : {}

  if (address !== null) {
    return { ...edition, jednostka: address }
  }

  return page === null ? edition : { ...edition, strona: page }
}

export const linkedQuestionsTitle = (questionCount: number) =>
  `Pytania na Twojej ścieżce (${questionCount})`
