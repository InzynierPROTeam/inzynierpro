import { runApi } from '@inzpro/api-client/lib/run-api'
import { publishReviewedEdition } from '@inzpro/api-client/modules/work-items'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { useInvalidateSources } from '~admin/features/sources/hooks/useInvalidateSources'
import { sharingToast } from '~admin/features/sources/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useInvalidateWork } from '../hooks/useInvalidateWork'
import { detailRoute } from '../utils'

export const PublishReviewedEdition = () => {
  const params = detailRoute.useParams()
  const invalidateSources = useInvalidateSources()
  const invalidateWork = useInvalidateWork()

  const publish = useMutation({
    mutationFn: () => runApi(publishReviewedEdition({ params }), apiHttpClient),
    onSettled: () => Promise.all([invalidateSources(), invalidateWork()]),
  })

  const publishReview = () => void toast.promise(publish.mutateAsync(), sharingToast())

  return (
    <Button
      disabled={publish.isPending}
      onClick={publishReview}
    >
      {m['sources.publish']()}
    </Button>
  )
}
