import { Schema } from 'effect'

import { queueRoute } from '../utils'
import { CandidateSearch } from '../validation'

export const useQueueFilter = (name: 'status' | 'kind' | 'batchId') => {
  const search = queueRoute.useSearch()
  const navigate = queueRoute.useNavigate()

  const changeFilter = (value: string | null) =>
    void navigate({
      search: previous =>
        Schema.decodeSync(CandidateSearch)({
          ...previous,
          [name]: value || undefined,
          page: undefined,
        }),
      replace: true,
    })

  return { search, changeFilter }
}
