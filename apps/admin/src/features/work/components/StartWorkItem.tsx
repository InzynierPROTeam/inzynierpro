import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { workStatusInProgress } from '@inzpro/domain/modules/work-items/work-item'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { Play, RotateCcw } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useChangeWorkStatusMutation } from '../hooks/useChangeWorkStatusMutation'
import { showWorkProgress } from '../utils'

type StartWorkItemProps = { id: WorkItemId }

export const StartWorkItem = ({ id }: StartWorkItemProps) => (
  <BeginWorkItem id={id}>
    <Play />
    {m['work.start']()}
  </BeginWorkItem>
)

export const ReopenWorkItem = ({ id }: StartWorkItemProps) => (
  <BeginWorkItem id={id}>
    <RotateCcw />
    {m['work.reopen']()}
  </BeginWorkItem>
)

type BeginWorkItemProps = StartWorkItemProps & { children: React.ReactNode }

const BeginWorkItem = ({ id, children }: BeginWorkItemProps) => {
  const changeStatus = useChangeWorkStatusMutation()

  const start = () =>
    showWorkProgress(
      changeStatus.mutateAsync({
        params: { id },
        payload: { status: workStatusInProgress, reply: null, overrides: [] },
      }),
    )

  return (
    <DropdownMenuItem
      disabled={changeStatus.isPending}
      onClick={start}
    >
      {children}
    </DropdownMenuItem>
  )
}
