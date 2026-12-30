import type { BatchesPage } from '@inzpro/api-contracts/modules/candidates/responses'
import type { Uuid } from '@inzpro/domain/common/id'
import { listCandidateBatchesQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxResults,
  ChoiceComboboxTrigger,
  SelectedChoice,
} from '~admin/components/ChoiceCombobox'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { choicesRequest, selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

const batchChoices = ({ data, meta }: BatchesPage) => ({
  data: data.map(batch => ({
    value: batch.id,
    label: batch.label,
    description: m['candidates.total']({ count: batch.count }),
  })),
  meta,
})

const batchLabel = ({ data }: BatchesPage) => data[0]?.label

type BatchFilterProps = {
  batchId: Uuid | undefined
  all: string
  onValueChange: (value: string) => void
}

export const BatchFilter = ({ batchId, all, onValueChange }: BatchFilterProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const id = session.user.id

  return (
    <ChoiceCombobox
      value={batchId ?? ''}
      onValueChange={onValueChange}
    >
      <ChoiceComboboxTrigger
        aria-label={m['candidates.batch']()}
        className="max-w-full min-w-0"
      >
        {batchId ? (
          <SelectedChoice
            options={{
              ...listCandidateBatchesQueryOptions(
                apiHttpClient,
                id,
                selectedChoiceRequest(batchId),
              ),
              select: batchLabel,
            }}
          />
        ) : (
          <span className="truncate">{all}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['candidates.searchBatch']()}>
        <ChoiceComboboxResults
          options={request => ({
            ...listCandidateBatchesQueryOptions(apiHttpClient, id, choicesRequest(request)),
            select: batchChoices,
          })}
        >
          <ComboboxItem value="">{all}</ComboboxItem>
        </ChoiceComboboxResults>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}
