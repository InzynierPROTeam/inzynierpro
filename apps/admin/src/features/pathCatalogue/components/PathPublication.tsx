import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { setPathPublication } from '../actions'
import { useInvalidatePathCatalogue } from '../hooks/useInvalidatePathCatalogue'

type PathPublicationProps = { path: PathCatalogue['paths'][number] }

export const PathPublication = ({ path }: PathPublicationProps) => {
  const invalidate = useInvalidatePathCatalogue()
  const mutation = useMutation({ mutationFn: setPathPublication, onSuccess: invalidate })
  const title = path.published ? m['pathCatalogue.unpublish']() : m['pathCatalogue.publish']()

  const change = (close: VoidFunction) => {
    void toast.promise(
      mutation
        .mutateAsync({ params: { pathId: path.id }, payload: { published: !path.published } })
        .then(close),
      {
        loading: { title: m['pathCatalogue.saving']() },
        success: { title: m['pathCatalogue.saved']() },
        error: { title: m['pathCatalogue.error']() },
      },
    )
  }

  return (
    <ActionDialog
      title={title}
      description={
        path.published
          ? m['pathCatalogue.unpublishHint']({ count: path.assignmentCount })
          : m['pathCatalogue.publishHint']()
      }
    >
      {close => (
        <Button
          disabled={mutation.isPending}
          onClick={() => change(close)}
        >
          {title}
        </Button>
      )}
    </ActionDialog>
  )
}
