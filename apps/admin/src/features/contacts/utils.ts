import { getRouteApi } from '@tanstack/react-router'

export const contactsRouteApi = getRouteApi(
  '/_authenticated/_staff/chambers/contacts/$ownerKind/$ownerId',
)
