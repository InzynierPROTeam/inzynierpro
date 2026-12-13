import { PageNumber } from '@inzpro/domain/common/pagination'

import { questionRouteApi } from '../utils/routes'

type PageKey = 'revisionsPage' | 'pathChangesPage' | 'workItemsPage'

export const useQuestionPage = (key: PageKey) => {
  const page = questionRouteApi.useSearch({ select: search => search[key] })
  const navigate = questionRouteApi.useNavigate()

  const changePage = (next: number) =>
    void navigate({
      search: previous => ({ ...previous, [key]: PageNumber.make(next) }),
      replace: true,
      resetScroll: false,
    })

  return { page, changePage }
}
