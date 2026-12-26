import type * as Syllabi from '@inzpro/api-client/modules/admin-syllabi'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminSyllabiKeys = {
  all: ['admin-syllabi'] as const,
  account: (userId: UserId) => [...adminSyllabiKeys.all, 'account', userId] as const,

  editionLists: (userId: UserId) => [...adminSyllabiKeys.account(userId), 'editionLists'] as const,

  getSyllabusOptions: (userId: UserId, req: Syllabi.GetSyllabusOptionsRequest) =>
    [...adminSyllabiKeys.account(userId), 'getSyllabusOptions', req] as const,
  listSyllabusEditions: (userId: UserId, req: Syllabi.ListSyllabusEditionsRequest) =>
    [...adminSyllabiKeys.editionLists(userId), 'listSyllabusEditions', req] as const,
  lookupCitation: (userId: UserId, req: Syllabi.LookupCitationRequest) =>
    [...adminSyllabiKeys.account(userId), 'lookupCitation', req] as const,
  getScopedPath: (userId: UserId, req: Syllabi.GetScopedPathRequest) =>
    [...adminSyllabiKeys.account(userId), 'getScopedPath', req] as const,
  getSyllabusEdition: (userId: UserId, req: Syllabi.GetSyllabusEditionRequest) =>
    [...adminSyllabiKeys.account(userId), 'getSyllabusEdition', req] as const,
}
