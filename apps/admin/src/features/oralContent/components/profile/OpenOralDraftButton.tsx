import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { LoaderCircle, Pencil } from 'lucide-react'
import { useOpenOralDraftMutation } from '~admin/features/content/hooks/useOpenOralDraftMutation'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionRoute } from '../../utils/routes'

export const OpenOralDraftButton = () => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = useOpenOralDraftMutation()

  const openDraft = () =>
    void toast.promise(mutation.mutateAsync({ params: { questionId }, query: {} }), {
      loading: { title: m['content.creating']() },
      success: { title: m['content.created']() },
      error: { title: m['content.createFailed']() },
    })

  return (
    <Button
      onClick={openDraft}
      disabled={mutation.isPending}
    >
      {mutation.isPending ? <LoaderCircle className="animate-spin" /> : <Pencil />}
      {m['oralContent.openDraft']()}
    </Button>
  )
}
