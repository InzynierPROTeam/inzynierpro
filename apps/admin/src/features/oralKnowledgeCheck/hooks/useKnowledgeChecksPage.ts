import { PageNumber } from '@inzpro/domain/common/pagination'

import { oralQuestionRoute } from '../utils/routes'

export const useKnowledgeChecksPage = () => {
  const page = oralQuestionRoute.useSearch({ select: search => search.checksPage })
  const navigate = oralQuestionRoute.useNavigate()

  const changePage = (next: number) =>
    void navigate({
      search: previous => ({ ...previous, checksPage: PageNumber.make(next) }),
      replace: true,
      resetScroll: false,
    })

  return { page, changePage }
}
