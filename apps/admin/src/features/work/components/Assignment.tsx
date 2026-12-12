import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { useAssignWork } from '../hooks/useAssignWork'
import { showWorkProgress } from '../utils'
import { AssigneeOptions } from './AssigneeOptions'

type AssignmentProps = { item: WorkItem }

export const Assignment = ({ item }: AssignmentProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const mutation = useAssignWork()

  const assign = (assigneeId: UserId | null) =>
    showWorkProgress(mutation.mutateAsync({ params: { id: item.id }, payload: { assigneeId } }))

  return (
    <div className="flex min-w-0 flex-wrap items-end gap-2">
      <Field className="w-auto min-w-0">
        <FieldLabel htmlFor="assignee">{m['work.assignee']()}</FieldLabel>
        <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-48" />}>
          <Select
            value={item.assigneeId ?? ''}
            onValueChange={value => assign(value ? UserId.make(value) : null)}
            disabled={mutation.isPending}
          >
            <SelectTrigger
              id="assignee"
              className="max-w-full min-w-0"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">{m['work.unassigned']()}</SelectItem>
              {item.needsReassignment && (
                <SelectItem
                  disabled
                  value={item.assigneeId ?? ''}
                >
                  {(item.assigneeName ?? m['work.deleted']()) + ' · ' + m['work.lost']()}
                </SelectItem>
              )}
              <AssigneeOptions />
            </SelectContent>
          </Select>
        </SuspenseQueryWrapper>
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
