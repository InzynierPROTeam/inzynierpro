import { PageNumber } from '@inzpro/domain/common/pagination'

import { detailRoute } from '../utils'

type PageKey = 'sourcePage' | 'historyPage' | 'targetPage' | 'redactionPage' | 'reviewPage'

export const useWorkPage = (key: PageKey) => {
  const page = detailRoute.useSearch({ select: search => search[key] })
  const navigate = detailRoute.useNavigate()

  const changePage = (next: number) =>
    void navigate({
      search: previous => ({ ...previous, [key]: PageNumber.make(next) }),
      replace: true,
    })

  return { page, changePage }
}
