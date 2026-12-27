import { useMutation } from '@tanstack/react-query'

import { readSyllabusEdition } from '../actions'

export const useReadSyllabusEditionMutation = () => useMutation({ mutationFn: readSyllabusEdition })
