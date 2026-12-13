import { Schema } from 'effect'

import { workRoute, QueueSearch } from '../utils'

export const useQueueFilter = (name: 'status' | 'kind' | 'priority' | 'assignee' | 'pathId') => {
  const search = workRoute.useSearch()
  const navigate = workRoute.useNavigate()

  const changeFilter = (value: string | null) =>
    void navigate({
      search: previous =>
        Schema.decodeSync(QueueSearch)({
          ...previous,
          [name]: value || undefined,
          page: undefined,
        }),
      replace: true,
    })

  return { search, changeFilter }
}
