import { runApi } from '@inzpro/api-client/lib/run-api'
import { confirmSyllabusReview } from '@inzpro/api-client/modules/work-items'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { useId } from 'react'
import { useInvalidateSources } from '~admin/features/sources/hooks/useInvalidateSources'
import { sharingToast } from '~admin/features/sources/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidateWork } from '../hooks/useInvalidateWork'
import { detailRoute } from '../utils'

type ConfirmSyllabusReviewProps = { isBlocked: boolean }

export const ConfirmSyllabusReview = ({ isBlocked }: ConfirmSyllabusReviewProps) => {
  const description = useId()
  const params = detailRoute.useParams()
  const invalidateSources = useInvalidateSources()
  const invalidateWork = useInvalidateWork()

  const confirmation = useMutation({
    mutationFn: () => runApi(confirmSyllabusReview({ params }), apiHttpClient),
    onSettled: () => Promise.all([invalidateSources(), invalidateWork()]),
  })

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
