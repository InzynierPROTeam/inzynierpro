import type { GuidelinesVersionSummary } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { maximumPageLimit, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { formatDateTime } from '@inzpro/utils/date'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { pageQuery, PageSearch } from '~admin/utils/table-search'

export const GuidelinesSearch = Schema.Struct({
  ...PageSearch.fields,
  left: Schema.optional(GuidelinesVersionNumber),
  right: Schema.optional(GuidelinesVersionNumber),
})

export type GuidelinesSearch = typeof GuidelinesSearch.Type

export const guidelinesRouteApi = getRouteApi('/_authenticated/_staff/editorial-guidelines')

export const historyRequest = (search: PageSearch) => ({ query: pageQuery(search) })

export const comparableVersionsRequest = () => ({
  query: { page: PageNumber.make(1), limit: PageLimit.make(maximumPageLimit) },
})

export const versionMeta = ({ authorName, createdAt }: GuidelinesVersionSummary) =>
  m['guidelines.versionMeta']({
    author: authorName ?? m['guidelines.system'](),
    date: formatDateTime(createdAt, { dateStyle: 'medium', timeStyle: 'short' }, getLocale()),
  })
