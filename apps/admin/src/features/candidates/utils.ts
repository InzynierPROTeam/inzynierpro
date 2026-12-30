import { getRouteApi } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import type { CandidateSearch } from './validation'

export const queueRequest = ({ batchId, status, kind, page }: typeof CandidateSearch.Type) => ({
  query: { batchId, status, kind, page },
})

export const queueRoute = getRouteApi('/_authenticated/_staff/candidates/')
export const detailRoute = getRouteApi('/_authenticated/_staff/candidates/$id')

export const saving = () => ({
  loading: { title: m['candidates.saving']() },
  success: { title: m['candidates.saved']() },
  error: { title: m['candidates.failed']() },
})
