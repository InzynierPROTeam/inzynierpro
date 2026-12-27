import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useMutation } from '@tanstack/react-query'
import { Schema } from 'effect'
import { PathTree } from '~admin/features/content/components/PathTree'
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
            <PathTree
              paths={paths}
              value={field.state.value}
              onValueChange={field.handleChange}
              disabled={mutation.isPending}
            />
          )}
        </form.Field>
      </fieldset>
      <Button
        type="submit"
        variant="secondary"
        className="self-start"
        disabled={mutation.isPending}
      >
        {m['oralCategories.savePaths']()}
      </Button>
    </form>
  )
}
