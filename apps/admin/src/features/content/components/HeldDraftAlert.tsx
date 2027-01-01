import { maximumVerificationReasoningLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { Alert, AlertDescription, AlertTitle } from '@inzpro/ui/components/alert'
import { Button } from '@inzpro/ui/components/button'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import { Textarea } from '@inzpro/ui/components/textarea'
import { LoaderCircle } from 'lucide-react'
import { useId, useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

type HeldDraftAlertProps = {
  reason: string
  releasable: boolean
  pending: boolean
  disabled: boolean
  onRelease: (resolution: string) => void
}

export const HeldDraftAlert: React.FC<HeldDraftAlertProps> = ({
  reason,
  releasable,
  pending,
  disabled,
  onRelease,
}) => {
  const id = useId()
  const [resolution, setResolution] = useState('')

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    onRelease(resolution.trim())
  }

  return (
    <Alert>
      <AlertTitle>{m['content.heldForReview']()}</AlertTitle>
      <AlertDescription className="wrap-anywhere">{reason}</AlertDescription>
      {releasable && (
        <form
          onSubmit={submit}
          className="mt-3 flex flex-col items-start gap-2"
        >
          <Field>
            <FieldLabel htmlFor={id}>{m['content.releaseResolution']()}</FieldLabel>
            <Textarea
              id={id}
              value={resolution}
              onChange={event => setResolution(event.target.value)}
              maxLength={maximumVerificationReasoningLength}
              disabled={pending}
            />
          </Field>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={disabled || pending || !resolution.trim()}
          >
            {pending && <LoaderCircle className="animate-spin" />}
            {m['content.release']()}
          </Button>
        </form>
      )}
    </Alert>
  )
}
