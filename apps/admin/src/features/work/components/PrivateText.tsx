import type { Uuid } from '@inzpro/domain/common/id'
import { redactedSubmissionText } from '@inzpro/domain/modules/submissions/submission'
import type { RedactionField } from '@inzpro/domain/modules/work-items/work-item'
import { Button } from '@inzpro/ui/components/button'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { EyeOff } from 'lucide-react'
import { useState } from 'react'
import { ActionMenu } from '~admin/components/ActionMenu'
import { m } from '~admin/paraglide/messages.js'

import { useRedactField } from '../hooks/useRedactField'
import { showWorkProgress, detailRoute } from '../utils'
import { ActionModal } from './ActionDialog'

type PrivateTextProps = {
  sourceId: Uuid
  field: RedactionField
  position?: number
  value: string | null
  locked: boolean
}

export const PrivateText = ({ sourceId, field, position = 0, value, locked }: PrivateTextProps) => {
  const params = detailRoute.useParams()
  const [open, setOpen] = useState(false)
  const mutation = useRedactField()

  if (!value) {
    return null
  }

  if (value === redactedSubmissionText) {
    return <p className="text-muted-foreground italic">{m['work.redacted']()}</p>
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <p className="min-w-0 flex-1 whitespace-pre-wrap">{value}</p>
      {!locked && (
        <>
          <ActionMenu label={m['work.textOptions']()}>
            <DropdownMenuItem onClick={() => setOpen(true)}>
              <EyeOff />
              {m['work.redact']()}
            </DropdownMenuItem>
          </ActionMenu>
          <ActionModal
            open={open}
            onClose={() => setOpen(false)}
            title={m['work.redact']()}
            description={value}
          >
            {close => (
              <Button
                variant="destructive"
                disabled={mutation.isPending}
                onClick={() =>
                  showWorkProgress(
                    mutation.mutateAsync(
                      { params, payload: { sourceId, field, position } },
                      { onSuccess: close },
                    ),
                  )
                }
              >
                {m['work.confirm']()}
              </Button>
            )}
          </ActionModal>
        </>
      )}
    </div>
  )
}
