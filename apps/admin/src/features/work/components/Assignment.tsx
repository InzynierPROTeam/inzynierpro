import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Button } from '@inzpro/ui/components/button'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { joinWithDivider } from '@inzpro/utils/string'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { useAssignWorkMutation } from '../hooks/useAssignWorkMutation'
import { showWorkProgress } from '../utils'
import { AssigneeChoices } from './AssigneeChoices'

type AssignmentProps = { item: WorkItem }

export const Assignment = ({ item }: AssignmentProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const mutation = useAssignWorkMutation()

  const assign = (assigneeId: UserId | null) =>
    showWorkProgress(mutation.mutateAsync({ params: { id: item.id }, payload: { assigneeId } }))

  const assigneeName = item.assigneeName ?? m['work.deleted']()
  const lostAssignee = joinWithDivider([assigneeName, m['work.lost']()], ' · ')
  const eligibleAssignee = item.assigneeId ? assigneeName : m['work.unassigned']()

  return (
    <div className="flex min-w-0 flex-wrap items-end gap-2">
      <Field className="w-auto min-w-0">
        <FieldLabel htmlFor="assignee">{m['work.assignee']()}</FieldLabel>
        <ChoiceCombobox
          value={item.assigneeId ?? ''}
          onValueChange={value => assign(value ? UserId.make(value) : null)}
          disabled={mutation.isPending}
        >
          <ChoiceComboboxTrigger
            id="assignee"
            className="max-w-full min-w-0"
          >
            <span className="truncate">
              {item.needsReassignment ? lostAssignee : eligibleAssignee}
            </span>
          </ChoiceComboboxTrigger>
          <ChoiceComboboxContent searchLabel={m['common.searchPerson']()}>
            <AssigneeChoices>
              <ComboboxItem value="">{m['work.unassigned']()}</ComboboxItem>
              {item.needsReassignment && (
                <ComboboxItem
                  disabled
                  value={item.assigneeId ?? ''}
                >
                  {lostAssignee}
                </ComboboxItem>
              )}
            </AssigneeChoices>
          </ChoiceComboboxContent>
        </ChoiceCombobox>
      </Field>
      {item.assigneeId !== session.user.id && (
        <Button
          disabled={mutation.isPending}
          variant="outline"
          onClick={() => assign(session.user.id)}
        >
          {m['work.take']()}
        </Button>
      )}
    </div>
  )
}
