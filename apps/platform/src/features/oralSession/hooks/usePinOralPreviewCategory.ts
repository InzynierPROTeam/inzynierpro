import type { OralSessionPreview } from '@inzpro/api-contracts/modules/oral-study/responses'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useQueryClient } from '@tanstack/react-query'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { oralSessionPreviewRouteApi } from '../utils'

export const usePinOralPreviewCategory = (preview: OralSessionPreview) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const search = oralSessionPreviewRouteApi.useSearch()
  const navigate = oralSessionPreviewRouteApi.useNavigate()
  const client = useQueryClient()

  return async () => {
    if (search.kategoria !== undefined) {
      return
    }

    client.setQueryData(
      oralStudyKeys.getOralSessionPreview(user.id, {
        params: { qualificationPathId: selectedPath.id },
        query: {
          categoryId: preview.category.id,
          fromCategoryId: search['obecna-kategoria'],
          questionScope: preview.questionScope,
        },
      }),
      preview,
    )
    await navigate({
      search: previous => ({ ...previous, kategoria: preview.category.id }),
      replace: true,
    })
  }
}
