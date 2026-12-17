import type { Uuid } from '@inzpro/domain/common/id'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { ArrowRightLeft, Unlink } from 'lucide-react'
import { useState } from 'react'
import { ActionMenu } from '~admin/components/ActionMenu'
import { ActionModal } from '~admin/components/ActionModal'
import { m } from '~admin/paraglide/messages.js'

import { DetachForm } from './DetachForm'
import { MoveForm } from './TransferForm'

const moveDialog = 'move'
const detachDialog = 'detach'

type SourceActionsProps = { sourceId: Uuid }

export const SourceActions: React.FC<SourceActionsProps> = ({ sourceId }) => {
  const [dialog, setDialog] = useState<typeof moveDialog | typeof detachDialog | null>(null)
  const dismiss = () => setDialog(null)

  return (
    <>
      <ActionMenu label={m['work.sourceOptions']()}>
        <DropdownMenuItem onClick={() => setDialog(moveDialog)}>
          <ArrowRightLeft />
          {m['work.move']()}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => setDialog(detachDialog)}
        >
          <Unlink />
          {m['work.detach']()}
        </DropdownMenuItem>
      </ActionMenu>
      <ActionModal
        open={dialog === moveDialog}
        onClose={dismiss}
        title={m['work.move']()}
        description={sourceId}
      >
        {close => (
          <MoveForm
            sourceId={sourceId}
            close={close}
          />
        )}
      </ActionModal>
      <ActionModal
        open={dialog === detachDialog}
        onClose={dismiss}
        title={m['work.detach']()}
        description={sourceId}
      >
        {close => (
          <DetachForm
            sourceId={sourceId}
            close={close}
          />
        )}
      </ActionModal>
    </>
  )
}
