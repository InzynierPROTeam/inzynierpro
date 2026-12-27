import { getRouteApi } from '@tanstack/react-router'

export const contactsRouteApi = getRouteApi(
  '/_authenticated/_staff/chamber-contacts/$ownerKind/$ownerId',
)
