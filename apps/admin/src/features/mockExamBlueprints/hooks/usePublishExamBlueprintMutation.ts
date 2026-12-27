import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { publishExamBlueprint } from '../actions'
import { useInvalidateBlueprints } from './useInvalidateBlueprints'

export const usePublishExamBlueprintMutation = () => {
  const invalidate = useInvalidateBlueprints()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: publishExamBlueprint,
    onSuccess: async ({ id }) => {
      await invalidate()
      await navigate({
        to: '/mock-exam-blueprints/$blueprintId',
        params: { blueprintId: id },
        replace: true,
      })
    },
  })
}
