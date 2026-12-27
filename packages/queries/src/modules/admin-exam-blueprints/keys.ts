import type * as Actions from '@inzpro/api-client/modules/admin-exam-blueprints'
import type { UserId } from '@inzpro/domain/modules/identity/user'

export const adminExamBlueprintsKeys = {
  all: ['admin-exam-blueprints'] as const,
  account: (userId: UserId) => [...adminExamBlueprintsKeys.all, 'account', userId] as const,

  getManagedExamBlueprints: (userId: UserId, req: Actions.GetManagedExamBlueprintsRequest) =>
    [...adminExamBlueprintsKeys.account(userId), 'getManagedExamBlueprints', req] as const,
  getExamBlueprintOptions: (userId: UserId, req: Actions.GetExamBlueprintOptionsRequest) =>
    [...adminExamBlueprintsKeys.account(userId), 'getExamBlueprintOptions', req] as const,
  getManagedExamBlueprint: (userId: UserId, req: Actions.GetManagedExamBlueprintRequest) =>
    [...adminExamBlueprintsKeys.account(userId), 'getManagedExamBlueprint', req] as const,
  getExamBlueprintPathPreview: (userId: UserId, req: Actions.GetExamBlueprintPathPreviewRequest) =>
    [...adminExamBlueprintsKeys.account(userId), 'getExamBlueprintPathPreview', req] as const,
}
