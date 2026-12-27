import { getRouteApi } from '@tanstack/react-router'

export const processRouteApi = getRouteApi(
  '/_authenticated/_staff/chamber-process/$generalChamberId',
)
