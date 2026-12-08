import type { StudySession } from '@inzpro/api-contracts/modules/written-study/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

export const useEnterStartedSession = (userId: UserId) => {
  const client = useQueryClient()
  const navigate = useNavigate()

  return async (session: StudySession, qualificationPathId: QualificationPathId) => {
    client.setQueryData(
      writtenStudyKeys.getSession(userId, {
        params: { qualificationPathId, sessionId: session.id },
      }),
      session,
    )
    await navigate({
      to: '/pisemny/sesja/$sessionId/$questionNumber',
      params: { sessionId: session.id, questionNumber: session.progress.currentQuestion },
      replace: true,
    })
    await client.invalidateQueries({
      queryKey: writtenStudyKeys.progress(userId, qualificationPathId),
    })
  }
}
