import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { sharingToast } from '~admin/features/sources/utils'
import { m } from '~admin/paraglide/messages.js'

import { usePublishReviewedEditionMutation } from '../hooks/usePublishReviewedEditionMutation'

export const PublishReviewedEdition = () => {
  const publish = usePublishReviewedEditionMutation()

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
