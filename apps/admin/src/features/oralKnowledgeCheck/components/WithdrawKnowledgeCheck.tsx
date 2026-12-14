import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { WithdrawKnowledgeCheckForm } from './WithdrawKnowledgeCheckForm'

type WithdrawKnowledgeCheckProps = {
  checkId: OralKnowledgeCheckId
  revisionId: OralKnowledgeCheckRevisionId
}

export const WithdrawKnowledgeCheck: React.FC<WithdrawKnowledgeCheckProps> = ({
  checkId,
  revisionId,
}) => {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
          />
        }
      >
        {m['content.withdraw']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['knowledgeCheckContent.withdrawTitle']()}</DialogTitle>
          <DialogDescription>{m['knowledgeCheckContent.withdrawDescription']()}</DialogDescription>
        </DialogHeader>
        <WithdrawKnowledgeCheckForm
          checkId={checkId}
          revisionId={revisionId}
          onWithdrawn={close}
        />
      </DialogContent>
    </Dialog>
  )
}
