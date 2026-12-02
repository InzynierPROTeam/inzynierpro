import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import type React from 'react'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { recalledQuestionSetContextDefaults } from '../../utils'

type RecalledExamPathFieldProps = {
  form: RecalledQuestionSetFormApi
  paths: ReadonlyArray<UserQualificationPath>
  disabled: boolean
}

export const RecalledExamPathField: React.FC<RecalledExamPathFieldProps> = ({
  form,
  paths,
  disabled,
}) => {
  const changePath = (pathId: string | null) => {
    const path = paths.find(candidate => candidate.id === pathId)

    if (path === undefined) {
      return
    }

    const context = recalledQuestionSetContextDefaults(path, form.getFieldValue('examPart'))
    form.setFieldValue('qualificationPathId', context.qualificationPathId)
    form.setFieldValue('examSessionId', context.examSessionId)
    form.setFieldValue('districtChamberId', context.districtChamberId)
    form.setFieldValue('examDate', context.examDate)
  }

  return (
    <form.Field name="qualificationPathId">
      {field => (
        <Field>
          <FieldLabel htmlFor="recalled-set-path">Ścieżka</FieldLabel>
          <Select
            items={paths.map(path => ({ value: path.id, label: path.name }))}
            value={field.state.value}
            onValueChange={changePath}
            disabled={disabled}
          >
            <SelectTrigger
              id="recalled-set-path"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {paths.map(path => (
                <SelectItem
                  key={path.id}
                  value={path.id}
                >
                  {path.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    </form.Field>
  )
}
