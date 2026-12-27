import { useMutation } from '@tanstack/react-query'

import { assignExamBlueprint } from '../actions'
import { useInvalidateBlueprints } from './useInvalidateBlueprints'

export const useAssignExamBlueprintMutation = () => {
  const invalidate = useInvalidateBlueprints()

  return useMutation({ mutationFn: assignExamBlueprint, onSuccess: invalidate })
}
