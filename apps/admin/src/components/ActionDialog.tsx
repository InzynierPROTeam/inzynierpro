import { Button } from '@inzpro/ui/components/button'
import { useState } from 'react'

import { ActionModal, type ActionDialogContentProps } from './ActionModal'

type ActionDialogProps = ActionDialogContentProps & { trigger?: React.ReactNode }

export const ActionDialog = ({ title, description, children, trigger }: ActionDialogProps) => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
      >
        {trigger ?? title}
      </Button>
      <ActionModal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
      >
        {children}
      </ActionModal>
    </>
  )
}
