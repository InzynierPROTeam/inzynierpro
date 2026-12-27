import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Button } from '@inzpro/ui/components/button'
import { Checkbox } from '@inzpro/ui/components/checkbox'
import { Label } from '@inzpro/ui/components/label'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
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

  const toggled =
    (pathId: QualificationPathId, checked: boolean) => (chosen: Array<QualificationPathId>) =>
      checked ? [...chosen, pathId] : chosen.filter(chosenId => chosenId !== pathId)

  const form = useForm({
    defaultValues: { pathIds: category.paths.map(({ pathId }) => pathId) },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(
        Schema.Struct({
          pathIds: Schema.mutable(Schema.Array(Schema.toType(QualificationPathId))),
        }),
      ),
    },
    onSubmit: ({ value }) => {
      void toast.promise(
        mutation.mutateAsync({ params: { categoryId: category.id }, payload: value }),
        {
          loading: { title: m['oralCategories.saving']() },
          success: { title: m['oralCategories.saved']() },
          error: { title: m['oralCategories.error']() },
        },
      )
    },
  })

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void form.handleSubmit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex w-full max-w-2xl min-w-0 flex-col gap-3"
    >
      <fieldset className="flex min-w-0 flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">{m['oralCategories.paths']()}</legend>
        <p className="text-muted-foreground text-sm">{m['oralCategories.pathsHint']()}</p>
        <form.Field name="pathIds">
          {field => (
            <div className="flex max-h-96 min-w-0 flex-col gap-2 overflow-y-auto rounded-md border p-2">
              {paths.map(path => (
                <Label
                  key={path.id}
                  className="wrap-anywhere"
                >
                  <Checkbox
                    checked={field.state.value.includes(path.id)}
                    onCheckedChange={on => field.handleChange(toggled(path.id, on))}
                  />
                  {path.name}
                </Label>
              ))}
            </div>
          )}
        </form.Field>
      </fieldset>
      <Button
        type="submit"
        variant="outline"
        className="self-start"
        disabled={mutation.isPending}
      >
        {m['oralCategories.savePaths']()}
      </Button>
    </form>
  )
}
