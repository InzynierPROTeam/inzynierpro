import type { ListOralCategoriesRes } from '@inzpro/api-client/modules/oral-content'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { listOralCategoriesQueryOptions } from '@inzpro/queries/modules/oral-content/queries'
import { SelectedChoice } from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'

const toLabel = ({ data }: ListOralCategoriesRes) => data[0]?.name

type CategoryLabelProps = { categoryId: OralQuestionCategoryId }

export const CategoryLabel: React.FC<CategoryLabelProps> = ({ categoryId }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SelectedChoice
      options={{
        ...listOralCategoriesQueryOptions(
          apiHttpClient,
          session.user.id,
          selectedChoiceRequest(categoryId),
        ),
        select: toLabel,
      }}
    />
  )
}
