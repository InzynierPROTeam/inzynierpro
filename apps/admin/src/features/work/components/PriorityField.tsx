import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { m } from '~admin/paraglide/messages.js'

import { usePrioritizeWorkMutation } from '../hooks/usePrioritizeWorkMutation'
import { showWorkProgress } from '../utils'
import { PrioritySelect } from './PrioritySelect'

type PriorityFieldProps = { item: WorkItem }

export const PriorityField = ({ item }: PriorityFieldProps) => {
  const mutation = usePrioritizeWorkMutation()

  const changePriority = (priority: WorkItem['priority']) =>
    showWorkProgress(mutation.mutateAsync({ params: { id: item.id }, payload: { priority } }))

  return (
    <Field className="w-auto min-w-0">
      <FieldLabel htmlFor="priority">{m['work.priority']()}</FieldLabel>
      <PrioritySelect
        id="priority"
        value={item.priority}
        disabled={mutation.isPending}
        onValueChange={changePriority}
      />
    </Field>
  )
}
