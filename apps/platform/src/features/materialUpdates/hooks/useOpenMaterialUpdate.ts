import type { MaterialUpdateNotification } from '@inzpro/api-contracts/modules/notifications/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { useNavigate } from '@tanstack/react-router'
import { useSelectPath } from '~platform/features/examPaths/hooks/useSelectPath'

export const useOpenMaterialUpdate = (userId: UserId) => {
  const selectPath = useSelectPath(userId)
  const navigate = useNavigate()

  return async ({ id, qualificationPathId }: MaterialUpdateNotification['materialUpdate']) => {
    await selectPath(qualificationPathId)
    await navigate({
      to: '/aktualizacje/$materialUpdateId',
      params: { materialUpdateId: id },
    })
  }
}
