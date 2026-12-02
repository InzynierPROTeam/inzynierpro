import type {
  TickChecklistItemError,
  TickChecklistItemRequest,
} from '@inzpro/api-client/modules/qualification-process'
import type { QualificationChecklist } from '@inzpro/api-contracts/modules/qualification-process/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { qualificationProcessKeys } from '@inzpro/queries/modules/qualification-process/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'

import { tickQualificationChecklistItem, untickQualificationChecklistItem } from '../actions'

const markErrorMessage = (error: TickChecklistItemError | Error) =>
  Predicate.isTagged(error, 'ChecklistNotCurrent')
    ? 'Twoja sesja egzaminacyjna się zmieniła. Pokazujemy aktualną listę.'
    : 'Nie udało się zapisać zmiany. Spróbuj ponownie.'

export const useChecklistItemMarks = (userId: UserId) => {
  const client = useQueryClient()

  const handlers = {
    onSuccess: (checklist: QualificationChecklist, req: TickChecklistItemRequest) =>
      client.setQueryData(
        qualificationProcessKeys.openChecklist(userId, {
          params: { qualificationPathId: req.params.qualificationPathId },
        }),
        checklist,
      ),
    onError: (error: TickChecklistItemError | Error, req: TickChecklistItemRequest) => {
      toast.add({ type: 'error', title: markErrorMessage(error) })

      return client.invalidateQueries({
        queryKey: qualificationProcessKeys.checklists(userId, req.params.qualificationPathId),
      })
    },
  }

  return {
    tick: useMutation({ mutationFn: tickQualificationChecklistItem, ...handlers }),
    untick: useMutation({ mutationFn: untickQualificationChecklistItem, ...handlers }),
  }
}
