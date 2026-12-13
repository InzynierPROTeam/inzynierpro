import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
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

import { OralRevisionContent } from '../OralRevisionContent'
import { OralPublicationForm } from './OralPublicationForm'
import { OralRepublication } from './OralRepublication'

type PublishOralDraftProps = {
  revision: OralRevision
  publishedRevisionId: OralRevisionId | null
  disabled: boolean
}

export const PublishOralDraft: React.FC<PublishOralDraftProps> = ({
  revision,
  publishedRevisionId,
  disabled,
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
            variant="outline"
            disabled={disabled}
          />
        }
      >
        {m['content.publish']()}
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-4xl"
        closeLabel={m['common.close']()}
      >
        <DialogHeader>
          <DialogTitle>{m['content.publishTitle']()}</DialogTitle>
          <DialogDescription>
            {publishedRevisionId
              ? m['content.publishDescription']()
              : m['content.firstPublication']()}
          </DialogDescription>
        </DialogHeader>
        {publishedRevisionId ? (
          <OralRepublication
            draft={revision}
            publishedRevisionId={publishedRevisionId}
            onPublished={close}
          />
        ) : (
          <OralPublicationForm
            draft={revision}
            published={null}
            onPublished={close}
          >
            <OralRevisionContent revision={revision} />
          </OralPublicationForm>
        )}
      </DialogContent>
    </Dialog>
  )
}
