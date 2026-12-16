import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { workKindEditionReview } from '@inzpro/domain/modules/work-items/work-item'
import { Button, type ButtonVariantProps } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

type EditionReviewLinkProps = { buildId: EliBuildId; variant?: ButtonVariantProps['variant'] }

export const EditionReviewLink = ({ buildId, variant }: EditionReviewLinkProps) => {
  const { session } = staffRouteApi.useRouteContext()

  if (!hasPermission(session, workItemsHandlePermission)) {
    return null
  }

  return (
    <Button
      variant={variant}
      render={
        <Link
          to="/work"
          search={{ kind: workKindEditionReview, sourceId: buildId }}
        />
      }
    >
      {m['work.edition_review']()}
    </Button>
  )
}
