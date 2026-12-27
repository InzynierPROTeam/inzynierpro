import type { WorkItem } from '@inzpro/api-contracts/modules/work-items/responses'
import {
  workStatusDismissed,
  workKindPersonalDataCheck,
  workKindReferenceCheck,
  workStatusDone,
  workStatusInProgress,
  workStatusMerged,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { joinWithDivider } from '@inzpro/utils/string'
import { Match } from 'effect'
import { CircleCheck, Merge } from 'lucide-react'
import { useState } from 'react'
import { ActionMenu } from '~admin/components/ActionMenu'
import { ActionModal } from '~admin/components/ActionModal'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute, label, shouldOfferClosure, workItemTitle } from '../utils'
import { CloseForm } from './CloseForm'
import { ConfirmPersonalDataCheck } from './ConfirmPersonalDataCheck'
import { ReopenWorkItem, StartWorkItem } from './StartWorkItem'
import { MergeForm } from './TransferForm'

const closeDialog = 'close'
const mergeDialog = 'merge'

type WorkActionsProps = { item: WorkItem }

export const WorkActions: React.FC<WorkActionsProps> = ({ item }) => {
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

  const referenceCheck = item.kind === workKindReferenceCheck
  const personalDataCheck = item.kind === workKindPersonalDataCheck

  const activeActions = (
    <>
      {(!referenceCheck || item.resolvingRevisionId) && (
        <DropdownMenuItem onClick={() => setDialog(closeDialog)}>
          <CircleCheck />
          {m['work.close']()}
        </DropdownMenuItem>
      )}
      {!referenceCheck && !personalDataCheck && (
        <DropdownMenuItem onClick={() => setDialog(mergeDialog)}>
          <Merge />
          {m['work.merge']()}
        </DropdownMenuItem>
      )}
    </>
  )

  const actions = Match.value(item.status).pipe(
    Match.when(workStatusMerged, () => null),
    Match.when(workStatusOpen, () => (
      <>
        <StartWorkItem id={item.id} />
        {activeActions}
      </>
    )),
    Match.when(workStatusInProgress, () =>
      referenceCheck && !item.resolvingRevisionId ? null : activeActions,
    ),
    Match.whenOr(workStatusDone, workStatusDismissed, () =>
      referenceCheck ? null : <ReopenWorkItem id={item.id} />,
    ),
    Match.exhaustive,
  )

  if (!actions) {
    return null
  }

  const closeDescription = () => {
    if (personalDataCheck) {
      return m['work.confirmNoPersonalData']()
    }

    const recipients = item.submissionCount ? m['work.common']() : m['work.reasonRecorded']()

    return item.resolvingRevisionId
      ? joinWithDivider(
          [m['work.resolvingRevision'](), item.resolvingRevisionId, recipients],
          ' · ',
        )
      : recipients
  }

  return (
    <>
      <ActionMenu label={m['work.taskOptions']()}>{actions}</ActionMenu>
      <ActionModal
        open={dialog === closeDialog || shouldOfferClosure(item, closeRevision)}
        onClose={dismiss}
        title={m['work.close']()}
        description={closeDescription()}
      >
        {close =>
          personalDataCheck ? (
            <ConfirmPersonalDataCheck close={close} />
          ) : (
            <CloseForm
              close={close}
              attachedCount={item.submissionCount}
              outcomes={referenceCheck ? [workStatusDone] : undefined}
              reasonRequiredFor={referenceCheck ? workStatusDone : undefined}
            />
          )
        }
      </ActionModal>
      <ActionModal
        open={dialog === mergeDialog}
        onClose={dismiss}
        title={m['work.merge']()}
        description={workItemTitle(item) ?? label(item.kind)}
      >
        {close => <MergeForm close={close} />}
      </ActionModal>
    </>
  )
}
