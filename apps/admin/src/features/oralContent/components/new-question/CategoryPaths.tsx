import type { ListOralCategoriesRes } from '@inzpro/api-client/modules/oral-content'
import type { ContentPath } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { listOralCategoriesQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { Field, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { PathTree, PathTreeSkeleton } from '~admin/features/content/components/PathTree'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

const categoryPaths = ({ data }: ListOralCategoriesRes) => data[0]?.paths ?? []

type CategoryPathsProps = {
  categoryId: OralQuestionCategoryId
  value: ReadonlyArray<QualificationPathId> | undefined
  children: (paths: ReadonlyArray<ContentPath>) => React.ReactNode
  disabled: boolean
  onChange: (pathIds: Array<QualificationPathId>) => void
}

export const CategoryPaths: React.FC<CategoryPathsProps> = ({
  categoryId,
  value,
  disabled,
  children,
  onChange,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <FieldSet>
      <FieldLegend variant="label">{m['content.pathAssignment']()}</FieldLegend>
      <SuspenseQueryWrapper fallback={<PathTreeSkeleton />}>
        <SuspenseQuery
          options={{
            ...listOralCategoriesQueryOptions(
              apiHttpClient,
              session.user.id,
              selectedChoiceRequest(categoryId),
            ),
            select: categoryPaths,
          }}
          isDataEmpty={() => false}
        >
          {paths => (
            <>
              <Field>
                <PathTree
                  paths={paths}
                  value={value ?? paths.map(path => path.id)}
                  onValueChange={onChange}
                  disabled={disabled}
                />
              </Field>
              {children(paths.filter(path => value === undefined || value.includes(path.id)))}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </FieldSet>
  )
}
