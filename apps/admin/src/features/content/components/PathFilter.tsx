import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { ComboboxItem } from '@inzpro/ui/components/combobox'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import {
  ChoiceCombobox,
  ChoiceComboboxContent,
  ChoiceComboboxTrigger,
} from '~admin/components/ChoiceCombobox'
import {
  ContentPathChoices,
  ContentPathLabel,
} from '~admin/features/content/components/ContentPathChoices'
import { m } from '~admin/paraglide/messages.js'

type PathFilterProps = {
  pathId: QualificationPathId | undefined
  onChange: (pathId: QualificationPathId | undefined) => void
}

export const PathFilter: React.FC<PathFilterProps> = ({ pathId, onChange }) => {
  const title = m['content.path']()
  const allLabel = joinWithDivider([title, m['content.filterAll']()], ' · ')

  const changePath = (value: string | null) =>
    onChange(value ? Schema.decodeSync(QualificationPathId)(value) : undefined)

  return (
    <ChoiceCombobox
      value={pathId ?? ''}
      onValueChange={changePath}
    >
      <ChoiceComboboxTrigger
        aria-label={title}
        className="max-w-full min-w-0"
      >
        {pathId ? (
          <ContentPathLabel pathId={pathId} />
        ) : (
          <span className="truncate">{allLabel}</span>
        )}
      </ChoiceComboboxTrigger>
      <ChoiceComboboxContent searchLabel={m['common.searchPath']()}>
        <ContentPathChoices>
          <ComboboxItem value="">{allLabel}</ComboboxItem>
        </ContentPathChoices>
      </ChoiceComboboxContent>
    </ChoiceCombobox>
  )
}
