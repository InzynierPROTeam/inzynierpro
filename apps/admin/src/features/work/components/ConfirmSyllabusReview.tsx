import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useId } from 'react'
import { sharingToast } from '~admin/features/sources/utils'
import { m } from '~admin/paraglide/messages.js'

import { useConfirmSyllabusReviewMutation } from '../hooks/useConfirmSyllabusReviewMutation'

type ConfirmSyllabusReviewProps = { isBlocked: boolean }

export const ConfirmSyllabusReview = ({ isBlocked }: ConfirmSyllabusReviewProps) => {
  const description = useId()

  const confirmation = useConfirmSyllabusReviewMutation()

  const confirm = () => void toast.promise(confirmation.mutateAsync(), sharingToast())

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        disabled={isBlocked || confirmation.isPending}
        aria-describedby={isBlocked ? description : undefined}
        onClick={confirm}
      >
        {m['work.syllabusConfirm']()}
      </Button>
      {isBlocked && (
        <p
          id={description}
          className="text-muted-foreground text-sm"
        >
          {m['work.syllabusConfirmBlocked']()}
        </p>
      )}
    </div>
  )
}
