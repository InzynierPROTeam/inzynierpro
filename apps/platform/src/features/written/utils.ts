import { getRouteApi } from '@tanstack/react-router'

export const categoryRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/kategoria/$id/',
)

export const questionDetailsRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/pytanie/$questionId',
)

export const categoryFavoritesRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/kategoria/$id/ulubione',
)

export const categoryQuestionNotesRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/kategoria/$id/notatki',
)
