import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'

export const emptyPage = {
  data: [],
  meta: { total: 0, page: PageNumber.make(1), limit: PageLimit.make(1), offset: 0 },
}
