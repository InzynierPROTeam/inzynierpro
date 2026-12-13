import { Alert, AlertAction, AlertDescription } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { m } from '~admin/paraglide/messages.js'

type OutdatedOralDraftAlertProps = { onLoadLatest: VoidFunction }

export const OutdatedOralDraftAlert: React.FC<OutdatedOralDraftAlertProps> = ({ onLoadLatest }) => (
  <Alert>
    <AlertDescription>{m['content.outdated']()}</AlertDescription>
    <AlertAction>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onLoadLatest}
      >
        {m['content.loadLatest']()}
      </Button>
    </AlertAction>
  </Alert>
)
