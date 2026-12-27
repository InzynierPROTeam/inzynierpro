import { getRouteApi } from '@tanstack/react-router'

export const processRouteApi = getRouteApi(
  '/_authenticated/_staff/chambers/process/$generalChamberId',
)
