import type { ContentProposal } from '@inzpro/api-contracts/modules/content-proposals/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { Alert, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useClearCompatibilityFlagMutation } from '~admin/features/content/hooks/useClearCompatibilityFlagMutation'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

type CompatibilityCheckProps = { proposal: ContentProposal }

export const CompatibilityCheck: React.FC<CompatibilityCheckProps> = ({ proposal }) => {
  const { session } = staffRouteApi.useRouteContext()
  const mutation = useClearCompatibilityFlagMutation()

  const markChecked = () => {
    void toast.promise(mutation.mutateAsync({ params: { revisionId: proposal.revisionId } }), {
      loading: { title: m['contentProposals.marking']() },
      success: { title: m['contentProposals.marked']() },
      error: { title: m['contentProposals.markFailed']() },
    })
  }

  return (
    <Alert variant="destructive">
      <AlertTitle>{m['contentProposals.awaiting']()}</AlertTitle>
      <AlertDescription>
        <p>{m['contentProposals.awaitingDescription']()}</p>
        {hasPermission(session, contentEditPermission) && (
          <Button
            type="button"
            variant="outline"
            className="mt-2"
            disabled={mutation.isPending}
            onClick={markChecked}
          >
            {m['contentProposals.markChecked']()}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
