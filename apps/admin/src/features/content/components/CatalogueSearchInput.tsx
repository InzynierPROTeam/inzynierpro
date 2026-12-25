import { maximumQuestionSearchLength } from '@inzpro/domain/modules/learning-content/question-draft'
import { DataTableSearch } from '@inzpro/ui/components/data-table/search'
import { useForm } from '@tanstack/react-form'
import { useIsCurrentPage } from '~admin/hooks/useIsCurrentPage'

const searchDelayMilliseconds = 300

type CatalogueSearchInputProps = {
  search: string
  onSearch: (search: string | undefined) => void
}

export const CatalogueSearchInput: React.FC<CatalogueSearchInputProps> = ({ search, onSearch }) => {
  const isCurrentPage = useIsCurrentPage()

  const form = useForm({
    defaultValues: { search },
    listeners: {
      onChange: ({ formApi }) => {
        if (!isCurrentPage()) {
          return
        }

        const { search: value } = formApi.state.values

        formApi.reset({ search: value }, { keepDefaultValues: true })
        onSearch(value || undefined)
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
