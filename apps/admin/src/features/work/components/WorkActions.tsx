import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { Match } from 'effect'
import { CircleCheck, Merge, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { ActionMenu } from '~admin/components/ActionMenu'
import { m } from '~admin/paraglide/messages.js'

import { useChangeWorkStatus } from '../hooks/useChangeWorkStatus'
import { label, showWorkProgress } from '../utils'
import { ActionModal } from './ActionDialog'
import { CloseForm } from './CloseForm'
import { MergeForm } from './TransferForm'

type WorkActionsProps = { item: WorkItem }

export const WorkActions: React.FC<WorkActionsProps> = ({ item }) => {
  const mutation = useChangeWorkStatus()
  const [dialog, setDialog] = useState<'close' | 'merge' | null>(null)
  const dismiss = () => setDialog(null)

  const start = () =>
    showWorkProgress(
      mutation.mutateAsync({
        params: { id: item.id },
        payload: { status: 'in_progress', reply: null, overrides: [] },
      }),
    )

  const activeActions = (
    <>
      <DropdownMenuItem onClick={() => setDialog('close')}>
        <CircleCheck />
        {m['work.close']()}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setDialog('merge')}>
        <Merge />
        {m['work.merge']()}
      </DropdownMenuItem>
    </>
  )

  const actions = Match.value(item.status).pipe(
    Match.when('merged', () => null),
    Match.when('open', () => (
      <>
        <DropdownMenuItem
          disabled={mutation.isPending}
          onClick={start}
        >
          <Play />
          {m['work.start']()}
        </DropdownMenuItem>
        {activeActions}
      </>
    )),
    Match.when('in_progress', () => activeActions),
    Match.whenOr('done', 'dismissed', () => (
      <DropdownMenuItem
        disabled={mutation.isPending}
        onClick={start}
      >
        <RotateCcw />
        {m['work.reopen']()}
      </DropdownMenuItem>
    )),
    Match.exhaustive,
  )

  if (!actions) {
    return null
  }

  return (
    <>
      <ActionMenu label={m['work.taskOptions']()}>{actions}</ActionMenu>
      <ActionModal
        open={dialog === 'close'}
        onClose={dismiss}
        title={m['work.close']()}
        description={m['work.common']()}
      >
        {close => <CloseForm close={close} />}
      </ActionModal>
      <ActionModal
        open={dialog === 'merge'}
        onClose={dismiss}
        title={m['work.merge']()}
        description={item.title ?? label(item.kind)}
      >
        {close => <MergeForm close={close} />}
      </ActionModal>
    </>
  )
}
