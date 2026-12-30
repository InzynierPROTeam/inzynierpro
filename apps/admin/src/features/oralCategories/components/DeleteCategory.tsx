import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { useDeleteOralCategoryMutation } from '../hooks/useDeleteOralCategoryMutation'

type DeleteCategoryProps = { category: ManagedOralCategories['categories'][number] }

export const DeleteCategory = ({ category }: DeleteCategoryProps) => {
  const mutation = useDeleteOralCategoryMutation()

  if (category.questionCount > 0 || category.children.length > 0) {
    return <p className="text-muted-foreground text-sm">{m['oralCategories.cannotDelete']()}</p>
  }

  const remove = () =>
    void toast.promise(mutation.mutateAsync({ params: { categoryId: category.id } }), {
      loading: { title: m['oralCategories.saving']() },
      success: { title: m['oralCategories.deleted']() },
      error: { title: m['oralCategories.error']() },
    })

  return (
    <ActionDialog
      title={m['oralCategories.delete']()}
      description={m['oralCategories.deleteHint']({ name: category.name })}
    >
      {() => (
        <Button
          variant="destructive"
          disabled={mutation.isPending}
          onClick={remove}
        >
          {m['oralCategories.delete']()}
        </Button>
      )}
    </ActionDialog>
  )
}
