import type { SetWrittenQuestionPathsError } from '@inzpro/api-client/modules/written-content'
import type { QuestionPathAssignment } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { WrittenQuestionDetails } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import { getWrittenQuestionQueryOptions } from '@inzpro/queries/modules/written-content/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Match, Schema } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { PathTree, PathTreeSkeleton } from '~admin/features/content/components/PathTree'
import { pathIds } from '~admin/features/content/validation'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useSetQuestionPathsMutation } from '../hooks/useSetQuestionPathsMutation'
import { questionRouteApi } from '../utils/routes'
import { QuestionBoundary } from './QuestionBoundary'

export const PathsSection = () => (
  <section
    aria-labelledby="question-paths"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="question-paths">{m['content.pathAssignment']()}</SectionHeaderTitle>
        <SectionHeaderDescription>{m['writtenContent.pathsHint']()}</SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <QuestionBoundary fallback={<PathsSkeleton />}>
      <PathsContent />
    </QuestionBoundary>
  </section>
)

const assignedPathIds = (paths: ReadonlyArray<QuestionPathAssignment>) =>
  paths.flatMap(path => (path.assigned ? [path.id] : []))

const pathsOf = ({ paths }: WrittenQuestionDetails) => paths

const PathsContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getWrittenQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: pathsOf,
      }}
      isDataEmpty={() => false}
    >
      {paths => (
        <PathsForm
          key={assignedPathIds(paths).join()}
          paths={paths}
        />
      )}
    </SuspenseQuery>
  )
}

type PathsFormProps = { paths: ReadonlyArray<QuestionPathAssignment> }

const PathsForm: React.FC<PathsFormProps> = ({ paths }) => {
  const { session } = staffRouteApi.useRouteContext()
  const canEdit = hasPermission(session, contentEditPermission)
  const { questionId } = questionRouteApi.useParams()
  const mutation = useSetQuestionPathsMutation()

  const form = useForm({
    defaultValues: { pathIds: assignedPathIds(paths) },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: Schema.toStandardSchemaV1(Schema.toType(Schema.Struct({ pathIds: pathIds() }))),
    },
    onSubmit: ({ value }) => {
      void toast.promise(mutation.mutateAsync({ params: { questionId }, payload: value }), {
        loading: { title: m['content.saving']() },
        success: { title: m['content.pathsSaved']() },
        error: (error: SetWrittenQuestionPathsError) => ({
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

const PathsSkeleton = () => {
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
