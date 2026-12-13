import { maximumQuestionSearchLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { DataTableSearch } from '@inzpro/ui/components/data-table/search'
import { useForm } from '@tanstack/react-form'

import { oralQuestionsRoute } from '../../utils/routes'

const searchDelayMilliseconds = 300

export const OralQuestionsSearchInput = () => {
  const { search = '' } = oralQuestionsRoute.useSearch()
  const navigate = oralQuestionsRoute.useNavigate()

  const form = useForm({
    defaultValues: { search },
    listeners: {
      onChange: ({ formApi }) => {
        const { search: value } = formApi.state.values

        formApi.reset({ search: value }, { keepDefaultValues: true })
        void navigate({
          search: previous => ({ ...previous, search: value || undefined, page: undefined }),
          replace: true,
        })
      },
      onChangeDebounceMs: searchDelayMilliseconds,
    },
  })

  return (
    <form.Field name="search">
      {field => (
        <DataTableSearch
          value={field.state.value}
          onValueChange={field.handleChange}
          maxLength={maximumQuestionSearchLength}
        />
      )}
    </form.Field>
  )
}
