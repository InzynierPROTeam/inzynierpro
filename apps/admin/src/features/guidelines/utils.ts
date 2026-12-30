import type { GuidelinesVersionSummary } from '@inzpro/api-contracts/modules/editorial-guidelines/responses'
import { maximumPageLimit, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import {
  generalGuidelines,
  GuidelinesKind,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { formatDateTime } from '@inzpro/utils/date'
import { getRouteApi } from '@tanstack/react-router'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'
import { pageQuery, PageSearch } from '~admin/utils/table-search'

export const GuidelinesSearch = Schema.Struct({
  ...PageSearch.fields,
  kind: Schema.optional(GuidelinesKind),
  left: Schema.optional(GuidelinesVersionNumber),
  right: Schema.optional(GuidelinesVersionNumber),
})

export type GuidelinesSearch = typeof GuidelinesSearch.Type

export const guidelinesRouteApi = getRouteApi('/_authenticated/_staff/editorial-guidelines')

export const historyRequest = (search: GuidelinesSearch) => ({
  params: { kind: search.kind ?? generalGuidelines },
  query: pageQuery(search),
})

export const comparableVersionsRequest = (kind: GuidelinesKind = generalGuidelines) => ({
  params: { kind },
  query: { page: PageNumber.make(1), limit: PageLimit.make(maximumPageLimit) },
})

export const versionMeta = ({ authorName, createdAt }: GuidelinesVersionSummary) =>
  m['guidelines.versionMeta']({
    author: authorName ?? m['guidelines.system'](),
    date: formatDateTime(createdAt, { dateStyle: 'medium', timeStyle: 'short' }, getLocale()),
  })

export const guidelinesKindLabel = {
  general: m['guidelines.kindGeneralGuidelines'],
  written_question: m['guidelines.kindWrittenQuestionGuidelines'],
  oral_question: m['guidelines.kindOralQuestionGuidelines'],
  knowledge_check: m['guidelines.kindKnowledgeCheckGuidelines'],
  verification: m['guidelines.kindVerificationGuidelines'],
  images: m['guidelines.kindImagesGuidelines'],
  site_article: m['guidelines.kindSiteArticleGuidelines'],
  faq: m['guidelines.kindFaqGuidelines'],
} satisfies Record<GuidelinesKind, () => string>
