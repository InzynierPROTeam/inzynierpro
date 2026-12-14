import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
  workStatusMerged,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { joinWithDivider } from '@inzpro/utils/string'
import { Match } from 'effect'
import { CircleCheck, Merge, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { ActionMenu } from '~admin/components/ActionMenu'
import { m } from '~admin/paraglide/messages.js'

import { useChangeWorkStatus } from '../hooks/useChangeWorkStatus'
import { detailRoute, label, showWorkProgress, shouldOfferClosure } from '../utils'
import { ActionModal } from './ActionDialog'
import { CloseForm } from './CloseForm'
import { MergeForm } from './TransferForm'

const closeDialog = 'close'
const mergeDialog = 'merge'

type WorkActionsProps = { item: WorkItem }

export const WorkActions: React.FC<WorkActionsProps> = ({ item }) => {
  const mutation = useChangeWorkStatus()
  const closeRevision = detailRoute.useSearch({ select: search => search.closeRevision })
  const navigate = detailRoute.useNavigate()
  const [dialog, setDialog] = useState<typeof closeDialog | typeof mergeDialog | null>(null)

  const dismiss = () => {
    setDialog(null)

    if (closeRevision) {
      void navigate({
        replace: true,
        search: previous => ({ ...previous, closeRevision: undefined }),
      })
    }
  }

  const start = () =>
    showWorkProgress(
      mutation.mutateAsync({
        params: { id: item.id },
        payload: { status: workStatusInProgress, reply: null, overrides: [] },
      }),
    )

  const activeActions = (
    <>
      <DropdownMenuItem onClick={() => setDialog(closeDialog)}>
        <CircleCheck />
        {m['work.close']()}
      </DropdownMenuItem>
      <DropdownMenuItem onClick={() => setDialog(mergeDialog)}>
        <Merge />
        {m['work.merge']()}
      </DropdownMenuItem>
    </>
  )

  const actions = Match.value(item.status).pipe(
    Match.when(workStatusMerged, () => null),
    Match.when(workStatusOpen, () => (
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
    Match.when(workStatusInProgress, () => activeActions),
    Match.whenOr(workStatusDone, workStatusDismissed, () => (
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
        open={dialog === closeDialog || shouldOfferClosure(item, closeRevision)}
        onClose={dismiss}
        title={m['work.close']()}
        description={
          item.resolvingRevisionId
            ? joinWithDivider(
                [m['work.resolvingRevision'](), item.resolvingRevisionId, m['work.common']()],
                ' · ',
              )
            : m['work.common']()
        }
      >
        {close => <CloseForm close={close} />}
      </ActionModal>
      <ActionModal
        open={dialog === mergeDialog}
        onClose={dismiss}
        title={m['work.merge']()}
        description={item.title ?? label(item.kind)}
      >
        {close => <MergeForm close={close} />}
      </ActionModal>
    </>
  )
}
