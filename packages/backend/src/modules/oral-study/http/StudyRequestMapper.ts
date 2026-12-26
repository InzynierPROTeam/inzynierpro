import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'

export type PathParams = { readonly qualificationPathId: QualificationPathId }

export type SessionParams = PathParams & { readonly sessionId: OralStudySessionId }

export const pathKey = ({ qualificationPathId }: PathParams) =>
  Effect.map(CurrentUser, user => ({ userId: user.id, pathId: qualificationPathId }))

export const sessionKey = (params: SessionParams) =>
  Effect.map(pathKey(params), key => ({ ...key, sessionId: params.sessionId }))
