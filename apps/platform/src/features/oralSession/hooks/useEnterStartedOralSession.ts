import type { OralStudySession } from '@inzpro/api-contracts/modules/oral-study/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

export const useEnterStartedOralSession = (userId: UserId) => {
  const client = useQueryClient()
  const navigate = useNavigate()

  return async (session: OralStudySession, qualificationPathId: QualificationPathId) => {
    client.setQueryData(
      oralStudyKeys.getOralSession(userId, {
        params: { qualificationPathId, sessionId: session.id },
      }),
      session,
    )
    await navigate({
      to: '/ustny/sesja/$sessionId/$questionNumber',
      params: { sessionId: session.id, questionNumber: session.progress.currentQuestion },
      replace: true,
    })
    await client.invalidateQueries({
      queryKey: oralStudyKeys.oralProgress(userId, qualificationPathId),
    })
  }
}
