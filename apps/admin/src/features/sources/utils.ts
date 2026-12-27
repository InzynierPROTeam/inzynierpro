import type {
  DiscardEditionError,
  RecordRelocationError,
  RemoveUnitError,
  SaveUnitError,
} from '@inzpro/api-client/modules/admin-sources'
import { SourceConflict } from '@inzpro/api-contracts/modules/learning-content/errors'
import type { EditionTree } from '@inzpro/api-contracts/modules/learning-content/responses'
import { PageNumber, PageLimit, defaultPageLimit } from '@inzpro/domain/common/pagination'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  metadataOnlyAvailability,
  type ContentAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  documentSectionLabel,
  isCitableDocumentSection,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import type { DataTablePageState } from '@inzpro/ui/components/data-table/use-data-table'
import { formatNumber } from '@inzpro/utils/number'
import { getRouteApi } from '@tanstack/react-router'
import { Match, Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { pageSearch } from '~admin/utils/table-search'

import type { SourceSearch } from './validation'

export const eliBuildRouteApi = getRouteApi('/_authenticated/_staff/sources/add-eli')
export const documentsRouteApi = getRouteApi('/_authenticated/_staff/sources/')
export const documentRouteApi = getRouteApi('/_authenticated/_staff/sources/$documentId')

export const sourcePage = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
}: SourceSearch) => ({ page, limit: PageLimit.make(pageSize) })

export const editionRouteApi = getRouteApi('/_authenticated/_staff/sources/editions/$editionId')

export const newEditionRouteApi = getRouteApi(
  '/_authenticated/_staff/sources/$documentId_/editions/add',
)

export const availabilityNames = {
  metadata_only: m['sources.metadata'],
  pdf_only: m['sources.pdfOnly'],
  full_content: m['sources.full'],
}

export const textKindNames = {
  original: m['sources.original'],
  official_consolidated: m['sources.official'],
  editorial_consolidation: m['sources.editorial'],
}

export const sourceToast = () => ({
  loading: { title: m['sources.saving']() },
  success: { title: m['sources.saved']() },
  error: { title: m['sources.error']() },
})

export const pdfUploadKey = ['uploadSourcePdf'] as const

const conflictToast = (message: () => string) => ({
  ...sourceToast(),
  error: (error: SourceConflict | Error) => ({
    title: Schema.is(SourceConflict)(error) ? message() : m['sources.error'](),
  }),
})

export const canDownload = (availability: ContentAvailability, hasPdf: boolean) =>
  hasPdf && availability !== metadataOnlyAvailability

export const sourceCount = (count: number) => formatNumber(count, getLocale())

export const sourceTableOptions = (
  query: ReturnType<typeof sourcePage>,
  changePage: (search: SourceSearch) => void,
) => ({
  onSortingChange: constVoid,
  hiddenColumns: [],
  onHiddenColumnsChange: constVoid,
  pagination: { page: query.page, pageSize: query.limit },
  onPaginationChange: (pagination: DataTablePageState) => changePage(pageSearch(pagination)),
})

const relocationRefusalMessages = {
  no_previous_edition: m['sources.relocationNoPreviousEdition'],
  source_missing: m['sources.relocationSourceMissing'],
  target_missing: m['sources.relocationTargetMissing'],
}

export const treeToast = () => ({
  ...sourceToast(),
  error: (error: SaveUnitError | RecordRelocationError) => ({
    title: Match.value(error).pipe(
      Match.tag('RelocationRefused', ({ reason }) => relocationRefusalMessages[reason]()),
      Match.tag('UnitRelocationRecorded', () => m['sources.unitRelocationRecorded']()),
      Match.tag('SourceConflict', () => m['sources.treeError']()),
      Match.orElse(() => m['sources.error']()),
    ),
  }),
})

export const removalToast = () => ({
  ...sourceToast(),
  error: (error: RemoveUnitError) => ({
    title: Match.value(error).pipe(
      Match.tag('UnitRelocationRecorded', () => m['sources.unitRelocationRecorded']()),
      Match.orElse(() => m['sources.cannotRemoveUnit']()),
    ),
  }),
})

export const discardToast = () => ({
  loading: { title: m['sources.discardingEdition']() },
  success: { title: m['sources.discardedEdition']() },
  error: (error: DiscardEditionError) => ({
    title: Match.value(error).pipe(
      Match.tag('EditionInUse', () => m['sources.discardEditionRelocations']()),
      Match.tag('SourceConflict', () => m['sources.discardEditionPublished']()),
      Match.orElse(() => m['sources.discardEditionFailed']()),
    ),
  }),
})

export const sharingToast = () => conflictToast(m['sources.sharingConflict'])

export const sectionLabel = (address: DocumentSectionAddress) =>
  isCitableDocumentSection(address) ? documentSectionLabel(address) : address

export const treeEditorAnchor = 'edition-tree-editor'

export const warningKey = (item: (typeof EditionTree.Type)['warnings'][number]) =>
  item.buildId + ':' + item.index

export const previousUnitAddress = (
  address: DocumentSectionAddress,
  moves: (typeof EditionTree.Type)['relocations'],
) => {
  let target: string = address

  while (target) {
    const move = moves.find(row => row.toAddress === target)

    if (move) {
      const previous = move.fromAddress + address.slice(target.length)

      return Schema.is(DocumentSectionAddress)(previous) ? previous : undefined
    }

    const separator = target.lastIndexOf('/')

    if (separator === -1) {
      break
    }

    target = target.slice(0, separator)
  }

  return address
}

export const removalKey = (editionId: string) => ['removeUnit', editionId] as const

export const newUnitRouteApi = getRouteApi(
  '/_authenticated/_staff/sources/editions/$editionId/units/add',
)

export const editionIndexRouteApi = getRouteApi(
  '/_authenticated/_staff/sources/editions/$editionId/',
)

export const publishManualEditionKey = (id: DocumentEditionId) => ['publishEdition', id] as const
