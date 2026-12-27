import type { SetOralQuestionPathsError } from '@inzpro/api-client/modules/oral-content'
import type { QuestionPathAssignment } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { Button } from '@inzpro/ui/components/button'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { PathTree, PathTreeSkeleton } from '~admin/features/content/components/PathTree'
import { pathIds } from '~admin/features/content/validation'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { useSetOralQuestionPathsMutation } from '../../hooks/useSetOralQuestionPathsMutation'
import { oralQuestionRoute } from '../../utils/routes'

type OralPathsFormProps = { paths: ReadonlyArray<QuestionPathAssignment> }

export const OralPathsForm: React.FC<OralPathsFormProps> = ({ paths }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = oralQuestionRoute.useParams()
  const canEdit = hasPermission(session, contentEditPermission)
  const mutation = useSetOralQuestionPathsMutation()

  const form = useForm({
    defaultValues: { pathIds: paths.flatMap(path => (path.assigned ? [path.id] : [])) },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(Schema.Struct({ pathIds: pathIds() }))),
    },
    onSubmit: ({ value }) => {
      void toast.promise(mutation.mutateAsync({ params: { questionId }, payload: value }), {
        loading: { title: m['content.saving']() },
        success: { title: m['content.pathsSaved']() },
        error: (error: SetOralQuestionPathsError) => ({
          title: Match.value(error).pipe(
            Match.tag('QuestionPathUnavailable', () => m['content.pathUnavailable']()),
            Match.orElse(() => m['content.pathsFailed']()),
          ),
        }),
      })
    },
  })

  const submitForm = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }

  return (
    <form
      className="flex w-full max-w-3xl min-w-0 flex-col gap-4"
      onSubmit={submitForm}
      noValidate
    >
      <form.Field name="pathIds">
        {field => (
          <PathTree
            paths={paths}
            value={field.state.value}
            onValueChange={field.handleChange}
            disabled={!canEdit || mutation.isPending}
          />
        )}
      </form.Field>
      {canEdit && paths.length > 0 && (
        <Button
          type="submit"
          variant="secondary"
          className="self-start"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <LoaderCircle className="animate-spin" />}
          {m['content.savePaths']()}
        </Button>
      )}
    </form>
  )
}

export const OralPathsSkeleton = () => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <div className="flex w-full max-w-3xl min-w-0 flex-col gap-4">
      <PathTreeSkeleton />
      {hasPermission(session, contentEditPermission) && (
        <Skeleton className="h-9 w-36 rounded-4xl" />
      )}
    </div>
  )
}
