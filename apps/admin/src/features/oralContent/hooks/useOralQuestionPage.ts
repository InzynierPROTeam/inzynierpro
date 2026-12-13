import { PageNumber } from '@inzpro/domain/common/pagination'

import { oralQuestionRoute } from '../utils/routes'

type PageKey = 'revisionsPage' | 'structurePage' | 'regionalPage' | 'workItemsPage'

export const useOralQuestionPage = (key: PageKey) => {
  const page = oralQuestionRoute.useSearch({ select: search => search[key] })
  const navigate = oralQuestionRoute.useNavigate()

  const changePage = (next: number) =>
    void navigate({
      search: previous => ({ ...previous, [key]: PageNumber.make(next) }),
      replace: true,
      resetScroll: false,
    })

  return { page, changePage }
}
