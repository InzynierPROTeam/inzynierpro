import { getRouteApi } from '@tanstack/react-router'

export const oralQuestionDetailsRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/pytanie/$questionId',
)

export const oralCategoryRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/',
)

export const oralCategoryFavoritesRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/ulubione',
)

export const oralCategoryQuestionNotesRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/kategoria/$id/notatki',
)
