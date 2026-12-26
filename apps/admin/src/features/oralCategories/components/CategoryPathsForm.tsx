import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { setOralCategoryPaths } from '../actions'
import { useInvalidateOralCategories } from '../hooks/useInvalidateOralCategories'

type CategoryPathsFormProps = {
  category: ManagedOralCategories['categories'][number]
  paths: ManagedOralCategories['paths']
}

export const CategoryPathsForm = ({ category, paths }: CategoryPathsFormProps) => {
  const invalidate = useInvalidateOralCategories()
  const mutation = useMutation({ mutationFn: setOralCategoryPaths, onSuccess: invalidate })
  const [chosen, setChosen] = useState(() => category.paths.map(({ pathId }) => pathId))

  const toggle = (toggled: (typeof chosen)[number], checked: boolean) =>
    setChosen(checked ? [...chosen, toggled] : chosen.filter(pathId => pathId !== toggled))

  const save = () =>
    void toast.promise(
      mutation.mutateAsync({ params: { categoryId: category.id }, payload: { pathIds: chosen } }),
      {
        loading: { title: m['oralCategories.saving']() },
        success: { title: m['oralCategories.saved']() },
        error: { title: m['oralCategories.error']() },
      },
    )

  return (
    <fieldset className="flex w-full max-w-2xl min-w-0 flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">{m['oralCategories.paths']()}</legend>
      <p className="text-muted-foreground text-sm">{m['oralCategories.pathsHint']()}</p>
      <div className="flex max-h-96 min-w-0 flex-col gap-2 overflow-y-auto rounded-md border p-2">
        {paths.map(path => (
          <Label
            key={path.id}
            className="wrap-anywhere"
          >
            <Checkbox
              checked={chosen.includes(path.id)}
              onCheckedChange={checked => toggle(path.id, checked)}
            />
            {path.name}
          </Label>
        ))}
      </div>
      <Button
        type="button"
        variant="outline"
        className="self-start"
        disabled={mutation.isPending}
        onClick={save}
      >
        {m['oralCategories.savePaths']()}
      </Button>
    </fieldset>
  )
}
