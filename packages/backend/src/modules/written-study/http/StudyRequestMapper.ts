import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'

export type PathParams = { readonly qualificationPathId: QualificationPathId }

export const pathKey = ({ qualificationPathId }: PathParams) =>
  Effect.map(CurrentUser, user => ({ userId: user.id, pathId: qualificationPathId }))
