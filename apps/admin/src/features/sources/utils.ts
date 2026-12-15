import { SourceConflict } from '@inzpro/api-contracts/modules/learning-content/errors'
import { PageNumber, PageLimit, defaultPageLimit } from '@inzpro/domain/common/pagination'
import {
  metadataOnlyAvailability,
  type ContentAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { DataTablePageState } from '@inzpro/ui/components/data-table/use-data-table'
import { formatNumber } from '@inzpro/utils/number'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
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

export const sharingToast = () => ({
  ...sourceToast(),
  error: (error: SourceConflict | Error) => ({
    title: Schema.is(SourceConflict)(error) ? m['sources.sharingConflict']() : m['sources.error'](),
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
